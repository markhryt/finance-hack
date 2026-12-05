// In-process tests for players.ts: fake sockets, the fixture sim, and an injected clock for "seen a couple of minutes ago".
// RUN_FIXTURE_ROOT is set before the modules load, so neither the real sim/ nor archil/ is ever imported.
import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { FIXTURES } from "./harness.ts";
import type { ServerMsg, World } from "../../shared/types.ts";

process.env.RUN_FIXTURE_ROOT = FIXTURES;
const { state, clients, freshWorld } = await import("../src/state.ts");
const P = await import("../src/players.ts");
type Client = import("../src/state.ts").Client;
const { MAX_PLAYERS, HEADLINE_COOLDOWN_MS } = await import("../src/config.ts");

class FakeWs extends EventEmitter {
  readyState = 1; bufferedAmount = 0; sent: ServerMsg[] = [];
  send(s: string) { this.sent.push(JSON.parse(s)); }
}
const fake = (c: Client) => c.ws as unknown as FakeWs;

/** A phone that has connected and sent `join`, the way phone.ts does it. */
function phone(name: string, token?: string, hasPass = false): Client {
  const c: Client = { ws: new FakeWs() as never, role: "phone", alive: true, lastHeadlineAt: 0 };
  clients.add(c);
  join(c, name, token, hasPass);
  return c;
}
function join(c: Client, name: string, token?: string, hasPass = false) {
  c.name = name; c.hasPass = hasPass;
  if (token) c.token = token;
  P.addPlayer(c);
}
const drop = (c: Client) => { fake(c).emit("close"); clients.delete(c); };
const lastYou = (c: Client) => fake(c).sent.filter((m) => m.t === "you").at(-1) as { t: "you"; id: string; token?: string } | undefined;
const customers = (w: World = state.world) => w.depositors.filter((d) => d.isJudge) as (World["depositors"][number] & { queuedAtTick?: number | null })[];
const reset = (now?: number) => { state.world = freshWorld(state.seed + 1, state.world.archil); P.onWorldReplaced("reset", now); };

test.beforeEach(() => {
  clients.clear(); P.registry.clear();
  state.world = freshWorld(1);
  state.preHeadline = null;
});

test("a join creates exactly one Depositor and returns a minted token when the phone sent none", () => {
  const c = phone("Mara");
  assert.equal(customers().length, 1);
  const you = lastYou(c)!;
  assert.match(you.token ?? "", /^[0-9a-f-]{36}$/);
  assert.equal(you.id, customers()[0]!.id);
  assert.equal(c.token, you.token);
  const d = customers()[0]!;
  assert.deepEqual([d.name, d.balance, d.status, d.queuedAtTick], ["Mara", P.startingBalance(state.world), "calm", null]);
});

test("a phone's own token is echoed, and a rejoin with it reclaims the same Depositor", () => {
  const a = phone("Tess", "tok-fixed-123");
  assert.equal(lastYou(a)!.token, "tok-fixed-123");
  const id = lastYou(a)!.id;
  drop(a);
  const b = phone("Tess", "tok-fixed-123");
  assert.equal(lastYou(b)!.id, id);
  assert.equal(customers().length, 1);
});

test("a rejoin updates only the name, not the pass", () => {
  const a = phone("Tess", "t1", true);
  drop(a);
  const b = phone("Tessa", "t1", false);
  const d = customers()[0]!;
  assert.equal(customers().length, 1);
  assert.equal(d.name, "Tessa");
  assert.equal(d.hasPass, true);
  assert.equal(b.name, "Tessa");
});

test("two sockets with one token share one Depositor", () => {
  const a = phone("Two", "same");
  const b = phone("Two", "same");
  assert.equal(customers().length, 1);
  assert.equal(a.depId, b.depId);
  assert.equal(lastYou(a)!.id, lastYou(b)!.id);
});

test("a blank or missing token is replaced by a minted one; different tokens get different Depositors", () => {
  const a = phone("A");
  const b = phone("B", "");
  assert.ok(a.token && b.token && a.token !== b.token);
  assert.equal(customers().length, 2);
  const c = phone("C", "x");
  const d = phone("D", "y");
  assert.notEqual(c.depId, d.depId);
});

test("blank, rejected or missing names become guest names and mutate the client's name", () => {
  for (const [i, bad] of ["", "   ", "fuck you", "visit www.spam.com", undefined as unknown as string].entries()) {
    const c = phone(bad, `bad-${i}`);
    assert.match(c.name!, /^Guest( \d+)?/, `name ${JSON.stringify(bad)}`);
    assert.equal(customers().find((d) => d.id === c.depId)!.name, c.name);
  }
  assert.equal(customers().length, 5);
});

test("a rejoin with a rejected name keeps the Customer's old name", () => {
  const a = phone("Nadia", "n1");
  drop(a);
  const b = phone("shit", "n1");
  assert.equal(b.name, "Nadia");
  assert.equal(customers()[0]!.name, "Nadia");
});

test("two Customers with the same name get distinct display names, also against the street", () => {
  const a = phone("Ava 1", "d1"); // the stand-in street already has an "Ava 1"
  const b = phone("Mara", "m1");
  const c = phone("mara", "m2");
  const d = phone("Mara", "m3");
  const names = [a, b, c, d].map((x) => x.name!);
  assert.equal(new Set(names.map((n) => n.toLowerCase())).size, 4, names.join(", "));
  assert.equal(b.name, "Mara");
  assert.equal(a.name, "Ava 1 2");
  // a rejoin does not collide with itself
  drop(b);
  assert.equal(phone("Mara", "m1").name, "Mara");
  // a long name stays within 24 characters
  const long = "x".repeat(24);
  phone(long, "l1");
  assert.ok(phone(long, "l2").name!.length <= 24);
});

test("a late joiner gets its own state straight after `you`", () => {
  state.world.tick = 17;
  const c = phone("Late");
  const msgs = fake(c).sent;
  const youAt = msgs.findIndex((m) => m.t === "you");
  const next = msgs[youAt + 1] as { t: "state"; world: World };
  assert.equal(next.t, "state");
  assert.equal(next.world.tick, 17);
  assert.deepEqual(next.world.depositors.map((d) => d.id), [c.depId]);
});

test("the bank is full at MAX_PLAYERS: the phone is told and no Depositor is added", () => {
  for (let i = 0; i < MAX_PLAYERS; i++) phone(`P${i}`, `cap-${i}`);
  assert.equal(customers().length, MAX_PLAYERS);
  const extra = phone("Extra", "cap-extra");
  assert.equal(customers().length, MAX_PLAYERS);
  assert.equal(extra.depId, undefined);
  assert.ok(fake(extra).sent.some((m) => m.t === "notice" && /full/.test(m.text)));
  // a Customer who already has a seat can still come back
  const back = phone("P3", "cap-3");
  assert.equal(back.depId, customers().find((d) => d.name === "P3")!.id);
});

test("Reset keeps connected Customers seated and tells them their new Depositor", () => {
  const a = phone("Rena", "r1");
  const before = a.depId!;
  reset();
  assert.equal(customers().length, 1);
  assert.equal(a.depId, customers()[0]!.id);
  assert.notEqual(a.depId, before);
  assert.equal(lastYou(a)!.id, a.depId);
  assert.equal(lastYou(a)!.token, "r1");
  const last = fake(a).sent.at(-1) as { t: "state"; world: World };
  assert.deepEqual([last.t, last.world.depositors.map((d) => d.id)], ["state", [a.depId]]);
});

test("Reset re-seats a Customer who dropped a minute ago but forgets one gone for three", () => {
  const t0 = Date.now();
  const gone1 = phone("One", "g1"); drop(gone1);
  const gone3 = phone("Three", "g3"); drop(gone3);
  // seen times: both ~now; pretend g3 left long ago
  P.registry.get("g3")!.lastSeen = t0 - 3 * 60_000;
  reset(t0 + 60_000);
  assert.deepEqual(customers().map((d) => d.name), ["One"]);
  assert.equal(P.registry.has("g3"), false);
  // the recent one reclaims its seat when it comes back
  const back = phone("One", "g1");
  assert.equal(customers().length, 1);
  assert.equal(back.depId, customers()[0]!.id);
  // the forgotten one joins as new, keeping its own token
  const late = phone("Three", "g3");
  assert.equal(customers().length, 2);
  assert.equal(lastYou(late)!.token, "g3");
});

test("a socket close stamps the seat, so a long-connected Customer who then drops is still recent", () => {
  const c = phone("Long", "lc");
  P.registry.get("lc")!.lastSeen = Date.now() - 10 * 60_000; // joined ten minutes ago
  drop(c); // stamps lastSeen = now
  reset();
  assert.equal(customers().length, 1);
});

test("Rewind keeps Depositors the snapshot holds and re-seats recent Customers it does not", () => {
  const early = phone("Early", "e1");
  const snapshot = structuredClone(state.world);
  const late = phone("Late", "l1");
  const gone = phone("Gone", "g1"); drop(gone);
  P.registry.get("g1")!.lastSeen = Date.now() - 5 * 60_000;
  const earlyId = early.depId!;
  state.world = structuredClone(snapshot);
  P.onWorldReplaced("rewind");
  assert.equal(early.depId, earlyId);
  assert.ok(state.world.depositors.some((d) => d.id === earlyId));
  assert.ok(state.world.depositors.some((d) => d.id === late.depId));
  assert.equal(customers().length, 2);
  assert.equal(P.registry.has("g1"), false, "a stale Customer outside the snapshot is forgotten");
});

test("the Headline cooldown is per token: a reconnect does not clear it", () => {
  const a = phone("Hana", "h1");
  const t = 1_000_000;
  assert.equal(P.headlineAllowed(a, t), true);
  P.noteHeadline(a, t);
  assert.equal(P.headlineAllowed(a, t + 1), false);
  assert.match((fake(a).sent.at(-1) as { text: string }).text, /Slow down/);
  drop(a);
  const again = phone("Hana", "h1"); // fresh socket: lastHeadlineAt is 0 on it
  assert.equal(again.lastHeadlineAt, 0);
  assert.equal(P.headlineAllowed(again, t + 100), false);
  assert.equal(P.headlineAllowed(again, t + HEADLINE_COOLDOWN_MS), true);
  // another Customer is not affected
  assert.equal(P.headlineAllowed(phone("Ivo", "i1"), t + 100), true);
  // and the cooldown survives a Reset
  P.noteHeadline(again, t + HEADLINE_COOLDOWN_MS);
  reset();
  assert.equal(P.headlineAllowed(again, t + HEADLINE_COOLDOWN_MS + 1), false);
});

test("a phone that never joined still gets the per-socket cooldown", () => {
  const c: Client = { ws: new FakeWs() as never, role: "phone", alive: true, lastHeadlineAt: 0 };
  P.noteHeadline(c, 5_000);
  assert.equal(P.headlineAllowed(c, 5_001), false);
});

test("add_test_customers seats named bots with no socket; they survive Reset and Rewind", () => {
  P.addTestCustomers({ t: "add_test_customers", n: 4 });
  const bots = customers();
  assert.equal(bots.length, 4);
  assert.equal(new Set(bots.map((d) => d.name.toLowerCase())).size, 4);
  assert.ok(bots.every((d) => d.name && d.queuedAtTick === null && d.balance === P.startingBalance()));
  reset(Date.now() + 60 * 60_000); // an hour later: bots never expire
  assert.equal(customers().length, 4);
  const snapshot = structuredClone(state.world);
  P.addTestCustomers({ t: "add_test_customers" }); // default count
  assert.equal(customers().length, 4 + 5);
  state.world = snapshot;
  P.onWorldReplaced("rewind");
  assert.equal(customers().length, 9);
});

test("test Customers count against MAX_PLAYERS, and a bad n falls back or is clamped", () => {
  P.addTestCustomers({ t: "add_test_customers", n: 10_000 });
  assert.equal(customers().length, 50);
  P.addTestCustomers({ t: "add_test_customers", n: -3 });
  P.addTestCustomers({ t: "add_test_customers", n: "x" as unknown as number });
  assert.equal(customers().length, 60);
  for (let i = 0; i < 3; i++) P.addTestCustomers({ t: "add_test_customers", n: 50 });
  assert.equal(customers().length, MAX_PLAYERS);
  P.addTestCustomers({ t: "add_test_customers", n: 5 });
  assert.equal(customers().length, MAX_PLAYERS);
  assert.ok(phone("Nope", "nope").depId === undefined);
});

test("a phone token cannot claim a bot's seat", () => {
  P.addTestCustomers({ t: "add_test_customers", n: 1 });
  const botKey = [...P.registry.keys()][0]!;
  assert.match(botKey, /^bot-/);
  const c = phone("Sneak", "bot-1");
  assert.notEqual(c.depId, customers()[0]!.id);
  assert.equal(customers().length, 2);
});

test("startingBalance comes from one place and STARTING_BALANCE is its alias", () => {
  assert.equal(P.STARTING_BALANCE, P.startingBalance());
  assert.equal(P.startingBalance(state.world), 10_000);
});
