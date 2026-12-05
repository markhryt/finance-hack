// Customers through the real server process and WebSocket path (fixture sim and engine only).
import test from "node:test";
import assert from "node:assert/strict";
import { FIXTURES, startServer } from "./harness.ts";
import { Bot, Operator, Screen, WsClient } from "./ws-client.ts";

const SLOW = 3_600_000; // no tick ever fires, so only messages the server sends on purpose arrive
async function withServer(t: test.TestContext, tickMs?: number) {
  const server = await startServer({ fixtureRoot: FIXTURES, tickMs });
  t.after(() => server.stop());
  return server;
}

test("a phone with no token gets one in `you`, and rejoining with it reclaims the same Depositor", async (t) => {
  const server = await withServer(t);
  const raw = new WsClient(`${server.wsBase}/ws?role=phone`);
  t.after(() => raw.close());
  await raw.connect();
  raw.sendRaw({ t: "join", name: "Mint", hasPass: false });
  const you = await raw.waitFor((m) => m.t === "you") as { t: "you"; id: string; token?: string };
  assert.ok(you.token && you.token.length >= 16);
  await raw.close();
  const bot = new Bot(server.wsBase, "Mint", { token: you.token });
  t.after(() => bot.close());
  assert.equal(await bot.join(), you.id);
  const screen = await new Screen(server.wsBase).connect();
  t.after(() => screen.close());
  const world = await screen.waitForState(() => true);
  assert.equal(world.depositors.filter((d) => d.isJudge).length, 1);
});

test("a late joiner is shown its Depositor immediately, without waiting for a tick", async (t) => {
  const server = await withServer(t, SLOW);
  const bot = new Bot(server.wsBase, "Early bird");
  t.after(() => bot.close());
  const id = await bot.join();
  const world = await bot.waitForState((w) => w.depositors.some((d) => d.id === id), 2000, "own Depositor in state");
  assert.equal(world.depositors.length, 1);
  assert.equal(world.depositors[0]!.name, "Early bird");
});

test("two sockets with one token share one Depositor", async (t) => {
  const server = await withServer(t);
  const a = new Bot(server.wsBase, "Pair", { token: "shared-token" });
  const b = new Bot(server.wsBase, "Pair", { token: "shared-token" });
  t.after(() => Promise.all([a.close(), b.close()]));
  assert.equal(await a.join(), await b.join());
  const screen = await new Screen(server.wsBase).connect();
  t.after(() => screen.close());
  assert.equal((await screen.waitForState(() => true)).depositors.filter((d) => d.isJudge).length, 1);
});

test("a rejected name becomes a guest name and same names are told apart", async (t) => {
  const server = await withServer(t);
  const screen = await new Screen(server.wsBase).connect();
  const [a, b, c] = [new Bot(server.wsBase, "Sam"), new Bot(server.wsBase, "Sam"), new Bot(server.wsBase, "asshole")];
  t.after(() => Promise.all([screen.close(), a.close(), b.close(), c.close()]));
  const ids: string[] = [];
  for (const bot of [a, b, c]) ids.push(await bot.join()); // one at a time: who is "Sam" and who is "Sam 2" is join order
  const world = await screen.waitForState((w) => ids.every((id) => w.depositors.some((d) => d.id === id)));
  const names = ids.map((id) => world.depositors.find((d) => d.id === id)!.name);
  assert.equal(names[0], "Sam");
  assert.equal(names[1], "Sam 2");
  assert.match(names[2]!, /^Guest \d+$/);
});

test("Reset keeps every connected Customer and a recently dropped one; each is told its new Depositor", async (t) => {
  const server = await withServer(t);
  const op = await new Operator(server.wsBase).connect();
  const a = new Bot(server.wsBase, "Anna");
  const b = new Bot(server.wsBase, "Ben");
  t.after(() => Promise.all([op.close(), a.close(), b.close()]));
  await a.join(); await b.join();
  await b.close(); // dropped, but seen a moment ago
  const oldA = a.depId;
  const again = a.next((m) => m.t === "you");
  op.op({ t: "reset", seed: 7 });
  const you = await again as { t: "you"; id: string; token?: string };
  assert.notEqual(you.id, oldA);
  assert.equal(you.token, a.token);
  const world = await op.waitForState((w) => w.seed === 7 && w.depositors.filter((d) => d.isJudge).length === 2);
  assert.deepEqual(world.depositors.filter((d) => d.isJudge).map((d) => d.name).sort(), ["Anna", "Ben"]);
  // Ben comes back and finds his seat
  const benNow = world.depositors.find((d) => d.name === "Ben")!.id;
  assert.equal(await b.join(), benNow);
});

test("Rewind keeps connected Customers, including one who joined after the snapshot", async (t) => {
  const server = await withServer(t);
  const op = await new Operator(server.wsBase).connect();
  const early = new Bot(server.wsBase, "Early");
  t.after(() => Promise.all([op.close(), early.close()]));
  await early.join();
  op.op({ t: "shock", text: "BREAKING: test headline" });
  await op.waitForEvent("post");
  const late = new Bot(server.wsBase, "Late");
  t.after(() => late.close());
  await late.join();
  op.op({ t: "rewind", safetyOn: true });
  await op.waitForEvent("rewind");
  const world = await op.waitForState((w) => ["Early", "Late"].every((n) => w.depositors.some((d) => d.name === n && d.isJudge)));
  assert.equal(world.depositors.filter((d) => d.isJudge).length, 2);
  assert.equal(world.depositors.find((d) => d.name === "Early")!.id, early.depId);
});

test("the Headline cooldown follows the token across a reconnect", async (t) => {
  const server = await withServer(t);
  const bot = new Bot(server.wsBase, "Quick");
  t.after(() => bot.close());
  await bot.join();
  bot.headline("BREAKING: first"); // the server reads this before the close frame that follows on the same socket
  await bot.reconnect();
  bot.headline("BREAKING: second");
  const n = await bot.waitFor((m) => m.t === "notice", 3000, "cooldown notice");
  assert.match((n as { text: string }).text, /Slow down/);
});

test("operator add_test_customers seats named bots that survive Reset", async (t) => {
  const server = await withServer(t);
  const op = await new Operator(server.wsBase).connect();
  t.after(() => op.close());
  op.op({ t: "add_test_customers", n: 3 });
  const seated = await op.waitForState((w) => w.depositors.filter((d) => d.isJudge).length === 3);
  assert.ok(seated.depositors.filter((d) => d.isJudge).every((d) => d.name.length > 0));
  op.op({ t: "reset", seed: 5 });
  const world = await op.waitForState((w) => w.seed === 5 && w.depositors.filter((d) => d.isJudge).length === 3);
  assert.equal(world.depositors.filter((d) => d.isJudge).length, 3);
});
