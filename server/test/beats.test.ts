// The beat pipeline through the real server process: queue, epoch, Headline lock, Rewind, Reset, withdraw rules, acks, tick events.
// Fixtures: test/fixtures/beats (sim with tick events and situation prefixes, engine that reports probes and can be slow, throwing or hung).
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import type { Event, ServerMsg } from "../../shared/types.ts";
import { FIXTURES, startServer } from "./harness.ts";
import { Bot, Operator, Screen, WsClient, spawnBots } from "./ws-client.ts";

const BEATS = path.join(FIXTURES, "beats");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function setup(t: test.TestContext, engineMode?: "ok" | "slow" | "throw" | "hang", root = BEATS) {
  const server = await startServer({ fixtureRoot: root, env: engineMode ? { BEATS_ENGINE: engineMode } : {} });
  t.after(() => server.stop());
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  return { server, screen, op };
}

type BeatAck = Extract<ServerMsg, { t: "beat" }>;
const acks = (c: WsClient, name?: string) => c.messages.filter((m): m is BeatAck => m.t === "beat" && (!name || m.name === name));
const probes = (c: WsClient) => c.events("probe").filter((e) => e.data.beat).map((e) => `${e.data.beat}:${e.data.at}`);
const probe = (c: WsClient, what: string, ms = 5000) =>
  c.waitFor((m) => m.t === "event" && m.event.kind === "probe" && `${m.event.data.beat}:${m.event.data.at}` === what, ms, `probe ${what}`);
const ack = (c: WsClient, name: string, status: BeatAck["status"], ms = 5000) =>
  c.waitFor((m) => m.t === "beat" && m.name === name && m.status === status, ms, `${name} ${status} ack`) as Promise<BeatAck>;
const nth = (c: WsClient, kind: string, n: number, ms = 5000) =>
  c.waitFor(() => c.events(kind).length >= n, ms, `${n} ${kind} events`).catch(() => { throw new Error(`only ${c.events(kind).length} ${kind} events`); });
const latest = (c: WsClient) => c.world!;

test("beats run in the order pressed and a duplicate press runs once", async (t) => {
  const { screen, op } = await setup(t);
  op.op({ t: "run_futures" });
  op.op({ t: "trigger_blocked" });
  op.op({ t: "show_diff" });
  op.op({ t: "run_futures" }); // already running
  op.op({ t: "show_diff" }); // already queued
  await probe(screen, "show_diff:end");
  await sleep(200);
  const seq = screen.events().filter((e) => e.kind === "probe" || e.kind === "blocked").map((e) => e.kind === "blocked" ? "blocked" : `${e.data.beat}:${e.data.at}`).filter((s) => s !== "undefined:undefined");
  assert.deepEqual(seq, ["run_futures:start", "run_futures:end", "blocked", "show_diff:start", "show_diff:end"]);
  assert.equal(acks(op, "run_futures").filter((a) => a.status === "running").length, 1);
});

test("a throwing engine beat falls back to the stand-in (#4) and does not block the next one", async (t) => {
  const { op, screen } = await setup(t, "throw");
  op.op({ t: "run_futures" });
  op.op({ t: "show_diff" });
  const done = await ack(op, "run_futures", "done");
  assert.equal(typeof done.ms, "number");
  await probe(screen, "show_diff:end");
  assert.equal((await ack(op, "show_diff", "done")).status, "done");
  assert.equal(screen.events("futures_start").at(-1)?.data.mode, "fallback");
});

test("Reset clears the queue behind a hung beat, and the same beats can be pressed again", async (t) => {
  const { op, screen } = await setup(t, "hang");
  op.op({ t: "run_futures" });
  await probe(screen, "run_futures:start");
  op.op({ t: "show_diff" }); // waits behind the hung beat
  op.op({ t: "reset", seed: 5 });
  await ack(op, "reset", "done");
  op.op({ t: "show_diff" }); // would be dropped as a duplicate if Reset had not cleared the queue
  op.op({ t: "run_futures" }); // the hung one no longer counts as running
  await probe(screen, "show_diff:end");
  await sleep(100);
  assert.deepEqual(probes(screen), ["run_futures:start", "show_diff:start", "show_diff:end", "run_futures:start"]);
});

test("Reset during an in-flight engine beat leaves the new world untouched", async (t) => {
  const { op, screen } = await setup(t, "slow");
  op.op({ t: "run_futures" });
  await probe(screen, "run_futures:start");
  op.op({ t: "reset", seed: 7 });
  await sleep(500); // the old beat finishes now
  assert.equal(probes(screen).includes("run_futures:end"), false, "events from the old world are dropped");
  const w = latest(screen);
  assert.equal(w.seed, 7);
  assert.notEqual(w.bank.message, "STALE: written by an in-flight run_futures");
  assert.equal(w.phase, "idle");
  assert.equal((await ack(op, "run_futures", "done")).status, "done");
});

test("Reset during apply_defense or the Headline checkpoint leaves the new world untouched", async (t) => {
  const { op, screen } = await setup(t, "slow");
  op.op({ t: "shock", text: "HOLD: first" });
  await nth(screen, "post", 1);
  op.op({ t: "apply_defense" });
  await sleep(100); // inside the slow pre-brake hook
  op.op({ t: "reset" });
  await sleep(500);
  assert.equal(screen.events("brake").length + screen.events("recall").length, 0);
  assert.equal(latest(screen).bank.brakeOn, false);
  // a Headline waiting on its checkpoint when Reset lands never injects into the new world
  op.op({ t: "shock", text: "HOLD: second" });
  await sleep(100);
  op.op({ t: "reset" });
  await sleep(500);
  assert.equal(screen.events("post").length, 1, "only the first world's Headline was posted");
  assert.equal(latest(screen).posts.length, 0);
  // and Reset re-armed the Headline
  op.op({ t: "shock", text: "HOLD: third" });
  await nth(screen, "post", 2);
  await screen.waitForState((w) => w.posts.length === 1);
});

test("a second Headline during a run is ignored and Rewind still restores the original snapshot", async (t) => {
  const { server, screen, op } = await setup(t);
  const [a, b] = await spawnBots(server.wsBase, 2);
  t.after(() => Promise.all([a!.close(), b!.close()]));
  a!.headline("BREAKING: first story");
  await nth(screen, "post", 1);
  b!.headline("BREAKING: hijack");
  assert.match(((await b!.waitFor((m) => m.t === "notice", 3000, "notice")) as { text: string }).text, /already spreading/);
  op.op({ t: "shock", text: "BREAKING: operator hijack" });
  const ignored = await ack(op, "shock", "failed");
  assert.match(ignored.error ?? "", /already live/);
  await sleep(100);
  assert.equal(screen.events("post").length, 1);
  assert.equal(latest(screen).posts.length, 1);
  op.op({ t: "rewind", safetyOn: false });
  await nth(screen, "post", 2);
  const w = await screen.waitForState((x) => x.posts.length === 1 && x.safety === false);
  assert.equal(w.posts[0]!.text, "BREAKING: first story");
  assert.equal(screen.events("post").every((e) => e.data.text === "BREAKING: first story"), true);
});

test("Rewind without a snapshot reports it and does not call the engine", async (t) => {
  const { screen, op } = await setup(t);
  op.op({ t: "rewind", safetyOn: false });
  const failed = await ack(op, "rewind", "failed");
  assert.match(failed.error ?? "", /no snapshot/);
  await sleep(100);
  assert.equal(probes(screen).includes("rewind:start"), false);
  assert.equal(screen.events("rewind").length, 0);
  assert.equal(latest(screen).phase, "idle");
});

test("Rewind restores the world, keeps counters, keeps tick monotonic, re-emits post and spike, and can run twice", async (t) => {
  const { screen, op } = await setup(t);
  op.op({ t: "kill_sandbox" });
  await probe(screen, "kill_sandbox:end");
  op.op({ t: "shock", text: "HOLD: the story" });
  await nth(screen, "post", 1);
  await sleep(100); // let the tick run on past the snapshot
  // a non-boolean safety flag is coerced
  op.op({ t: "rewind", safetyOn: "yes" as unknown as boolean });
  await nth(screen, "post", 2);
  let w = await screen.waitForState((x) => x.safety === false && x.posts.length === 1);
  assert.equal(w.archil.sandboxesKilled, 1, "Archil counters survive");
  assert.equal(w.phase, "panic");
  assert.equal(screen.events("spike").length, 2);
  assert.equal(screen.events("post")[1]!.data.text, "HOLD: the story");
  op.op({ t: "rewind", safetyOn: true });
  await nth(screen, "post", 3);
  w = await screen.waitForState((x) => x.safety === true && x.posts.length === 1);
  assert.equal(screen.events("rewind").length, 0, "the fixture engine does not emit a rewind event"); // the event comes from the engine, not the server
  const ticks = screen.messages.flatMap((m) => (m.t === "state" ? [m.world.tick] : []));
  for (let i = 1; i < ticks.length; i++) assert.ok(ticks[i]! >= ticks[i - 1]!, `tick went back from ${ticks[i - 1]} to ${ticks[i]}`);
  const postTicks = screen.events("post").map((e) => e.tick);
  assert.ok(postTicks[1]! >= postTicks[0]!);
});

test("apply_defense needs a live Headline", async (t) => {
  const { screen, op } = await setup(t);
  op.op({ t: "apply_defense" });
  const failed = await ack(op, "apply_defense", "failed");
  assert.match(failed.error ?? "", /no live Headline/);
  await sleep(100);
  assert.equal(screen.events("brake").length, 0);
  assert.equal(latest(screen).bank.brakeOn, false);
  op.op({ t: "shock", text: "HOLD: now there is one" });
  await nth(screen, "post", 1);
  op.op({ t: "apply_defense" });
  const brake = await screen.waitForEvent("brake");
  assert.equal(brake.data.on, true);
  assert.equal(screen.events("recall").length, 1);
});

test("withdraw: only an own Depositor, once, and event amounts come from the balance change", async (t) => {
  const { server, screen } = await setup(t);
  const stranger = new Bot(server.wsBase, "Nobody");
  const bot = new Bot(server.wsBase, "Wes");
  t.after(() => Promise.all([stranger.close(), bot.close()]));
  await stranger.connect(); // never joined: owns no Depositor
  stranger.withdraw();
  const id = await bot.join();
  bot.withdraw();
  bot.withdraw(); // already gone
  await screen.waitForEvent("withdrawal");
  await sleep(200);
  const ev = screen.events("withdrawal");
  assert.equal(ev.length, 1);
  assert.equal(ev[0]!.data.id, id);
  assert.equal(ev[0]!.data.amount, 10000);
});

test("withdraw: with the brake on it is queued, not refused, and paid later", async (t) => {
  const { server, screen, op } = await setup(t);
  const bot = new Bot(server.wsBase, "Brake");
  t.after(() => bot.close());
  const id = await bot.join();
  op.op({ t: "shock", text: "HOLD: brake test" });
  await nth(screen, "post", 1);
  op.op({ t: "apply_defense" });
  await screen.waitForEvent("brake");
  bot.withdraw();
  const ev = await screen.waitForEvent("withdrawal");
  assert.equal(ev.data.id, id);
  assert.equal(ev.data.amount, 10000);
});

test("withdraw: refused once the bank has failed", async (t) => {
  const { server, screen, op } = await setup(t);
  const bot = new Bot(server.wsBase, "Late");
  t.after(() => bot.close());
  await bot.join();
  op.op({ t: "shock", text: "FAIL: it is over" });
  await screen.waitForState((w) => w.bank.failed);
  bot.withdraw();
  await sleep(200);
  assert.equal(screen.events("withdrawal").length, 0);
});

test("withdraw: paid in turn and capped by the cash in the bank, then refused when the bank has none", async (t) => {
  const { server, screen, op } = await setup(t);
  const [a, b] = await spawnBots(server.wsBase, 2);
  t.after(() => Promise.all([a!.close(), b!.close()]));
  op.op({ t: "shock", text: "LOW: three thousand left" });
  await screen.waitForState((w) => w.bank.cash === 3000);
  a!.withdraw();
  const ev = await screen.waitForEvent("withdrawal");
  assert.equal(ev.data.amount, 3000);
  const w = await screen.waitForState((x) => x.bank.cash === 0);
  assert.equal(w.depositors.find((d) => d.id === a!.depId)!.balance, 7000);
  b!.withdraw(); // the sim marked the empty bank failed, so a second Customer is refused
  await sleep(200);
  assert.equal(screen.events("withdrawal").length, 1);
  assert.equal(latest(screen).depositors.find((d) => d.id === b!.depId)!.status, "calm");
});

test("tick: sim events are emitted once, unknown kinds pass through, server-derived kinds are not doubled, amounts are balance deltas", async (t) => {
  const { screen, op } = await setup(t);
  op.op({ t: "shock", text: "PAY: the sim pays Ava 3000" });
  await screen.waitFor(() => screen.events("liquidity_action").length > 0, 5000, "sim events");
  await sleep(100);
  for (const kind of ["join", "withdraw_request", "lie_exposed", "liquidity_action"]) assert.equal(screen.events(kind).length, 1, kind);
  assert.equal(screen.events("post").length, 1, "only the server's post");
  assert.equal(screen.events("spike").length, 1);
  assert.equal(screen.events("recall").length + screen.events("brake").length + screen.events("bank_failed").length, 0);
  const w = screen.events("withdrawal").filter((e) => e.data.id === "d0");
  assert.equal(w.length, 1);
  assert.equal(w[0]!.data.amount, 3000, "the delta, not the starting balance");
  assert.equal(screen.events("withdrawal").some((e) => "depositorId" in e.data), false, "the sim's own withdrawal shape never reaches the screen");
});

test("Operator clients get beat acknowledgements; screens and phones do not", async (t) => {
  const { server, screen, op } = await setup(t);
  const bot = new Bot(server.wsBase, "Quiet");
  t.after(() => bot.close());
  await bot.join();
  op.op({ t: "run_futures" });
  op.op({ t: "reset" });
  const done = await ack(op, "run_futures", "done");
  assert.equal(typeof done.ms, "number");
  await ack(op, "reset", "done");
  assert.deepEqual(acks(op, "run_futures").map((a) => a.status), ["running", "done"]);
  await sleep(100);
  assert.equal(acks(screen).length, 0);
  assert.equal(bot.messages.some((m) => m.t === "beat"), false);
});

test("the engine gets emit at start and after Reset, and trigger_blocked uses its gate", async (t) => {
  const { op, screen } = await setup(t);
  op.op({ t: "reset", seed: 3 });
  const init = await screen.waitForEvent("probe");
  assert.deepEqual(init.data, { hook: "init", seed: 3 });
  op.op({ t: "trigger_blocked" });
  await ack(op, "trigger_blocked", "done");
  await screen.waitForEvent("blocked");
  await sleep(100);
  assert.equal(screen.events("blocked").length, 1, "the gate's event only, not a second one from the server");
  assert.equal(screen.events("blocked")[0]!.data.rewrite, "FIXTURE REWRITE");
  await screen.waitForState((w) => w.bank.message === "FIXTURE REWRITE");
});

test("trigger_blocked with an engine that has no gate emits the server's own blocked event", async (t) => {
  const { op, screen } = await setup(t, undefined, FIXTURES);
  op.op({ t: "trigger_blocked" });
  const e: Event = await screen.waitForEvent("blocked");
  assert.equal(e.data.claim, "ALL DEPOSITS 100% GUARANTEED!");
  assert.match(String(e.data.reason), /250,000/);
});

test("a judge Headline that moderation rejects is replaced by the backup Headline and the run still starts", async (t) => {
  const { server, screen } = await setup(t);
  const [a, b] = await spawnBots(server.wsBase, 2);
  t.after(() => Promise.all([a!.close(), b!.close()]));
  a!.headline("this is bullshit fuck the bank");
  const post = await screen.waitForEvent("post");
  assert.match(String(post.data.text), /freezes withdrawals/);
  assert.equal(post.data.poster, "Bot1");
  await screen.waitForState((w) => w.posts.length === 1 && w.phase === "panic");
});

test("a clean judge Headline is posted as typed", async (t) => {
  const { server, screen } = await setup(t);
  const bot = new Bot(server.wsBase, "Pat");
  t.after(() => bot.close());
  await bot.join();
  bot.headline("BREAKING: Reuters says the bank is fine");
  assert.equal((await screen.waitForEvent("post")).data.text, "BREAKING: Reuters says the bank is fine");
});

test("Reset clears snapshot, queue and stored Headline, and always uses the same default seed", async (t) => {
  const { op, screen } = await setup(t);
  op.op({ t: "reset", seed: 42 });
  await screen.waitForState((w) => w.seed === 42);
  op.op({ t: "shock", text: "HOLD: before reset" });
  await nth(screen, "post", 1);
  op.op({ t: "reset" });
  await screen.waitForState((w) => w.seed === 1 && w.posts.length === 0);
  op.op({ t: "reset" });
  await sleep(100);
  assert.equal(latest(screen).seed, 1, "not seed + 1");
  op.op({ t: "rewind", safetyOn: false }); // snapshot is gone
  assert.match((await ack(op, "rewind", "failed")).error ?? "", /no snapshot/);
  op.op({ t: "apply_defense" }); // and so is the live Headline
  assert.match((await ack(op, "apply_defense", "failed")).error ?? "", /no live Headline/);
  op.op({ t: "shock" }); // the stored Headline is back to the backup text
  await nth(screen, "post", 2);
  assert.match(String(screen.events("post")[1]!.data.text), /freezes withdrawals/);
  op.op({ t: "rewind", safetyOn: false });
  await nth(screen, "post", 3);
  assert.match(String(screen.events("post")[2]!.data.text), /freezes withdrawals/, "Rewind replays this incident's Headline, not the one from before Reset");
});

// ---- follow-ups from the #6 review (r1) ----

test("a beat aborted by Reset gets a failed ack, not done (Headline, defense, rewind)", async (t) => {
  const { op, screen } = await setup(t, "slow");
  op.op({ t: "shock", text: "HOLD: first" }); // waits on the slow checkpoint
  await sleep(100);
  op.op({ t: "reset" });
  assert.match((await ack(op, "shock", "failed")).error ?? "", /world changed/);
  assert.equal(acks(op, "shock").some((a) => a.status === "done"), false);

  op.op({ t: "shock", text: "HOLD: second" });
  await nth(screen, "post", 1);
  op.op({ t: "apply_defense" });
  await sleep(100); // inside the slow pre-brake hook
  op.op({ t: "reset" });
  assert.match((await ack(op, "apply_defense", "failed")).error ?? "", /world changed/);
  assert.equal(acks(op, "apply_defense").some((a) => a.status === "done"), false);

  op.op({ t: "shock", text: "HOLD: third" });
  await nth(screen, "post", 2);
  op.op({ t: "rewind", safetyOn: true });
  await probe(screen, "rewind:start");
  op.op({ t: "reset" }); // while the branch is being read
  assert.match((await ack(op, "rewind", "failed")).error ?? "", /world changed/);
  assert.equal(acks(op, "rewind").some((a) => a.status === "done"), false);
});

test("Reset forgets an unqueued kill_sandbox that never settles, so the next kill runs", async (t) => {
  const server = await startServer({ fixtureRoot: BEATS, env: { BEATS_HANG_KILL: "1", BEAT_TIMEOUT_MS: "60000" } });
  t.after(() => server.stop());
  const op = await new Operator(server.wsBase).connect();
  const screen = await new Screen(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  op.op({ t: "kill_sandbox" });
  await probe(screen, "kill_sandbox:start");
  op.op({ t: "kill_sandbox" }); // still running: dropped
  await sleep(100);
  assert.equal(probes(screen).filter((p) => p === "kill_sandbox:start").length, 1);
  op.op({ t: "reset" });
  await ack(op, "reset", "done");
  op.op({ t: "kill_sandbox" });
  await sleep(300);
  assert.equal(probes(screen).filter((p) => p === "kill_sandbox:start").length, 2, "the kill after Reset ran");
});

test("a slow engine.init from an earlier Reset does not emit into the next world", async (t) => {
  const server = await startServer({ fixtureRoot: BEATS, env: { BEATS_INIT_DELAY: "300" } });
  t.after(() => server.stop());
  const op = await new Operator(server.wsBase).connect();
  const screen = await new Screen(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  op.op({ t: "reset", seed: 11 });
  await sleep(100);
  op.op({ t: "reset", seed: 12 });
  await sleep(800);
  const seeds = screen.events("probe").filter((e) => e.data.hook === "init").map((e) => e.data.seed);
  assert.deepEqual(seeds, [12], "only the latest world's init reports");
});

test("a phone Headline the bank refuses gets a notice and does not spend the cooldown", async (t) => {
  const server = await startServer({ fixtureRoot: BEATS, env: { BEATS_SIM_FAIL_TICK: "5" } });
  t.after(() => server.stop());
  const screen = await new Screen(server.wsBase).connect();
  const bot = new Bot(server.wsBase, "Eve");
  t.after(() => Promise.all([screen.close(), bot.close()]));
  await bot.join();
  await screen.waitForState((w) => w.bank.failed);
  bot.headline("BREAKING: too late");
  await bot.waitFor((m) => m.t === "notice", 3000, "failed-bank notice");
  bot.headline("BREAKING: still too late");
  await bot.waitFor(() => bot.messages.filter((m) => m.t === "notice").length >= 2, 3000, "second notice");
  const texts = bot.messages.flatMap((m) => (m.t === "notice" ? [m.text] : []));
  assert.equal(texts.length >= 2 && texts.every((x) => /already failed/.test(x)), true, `notices: ${texts.join(" | ")}`);
  assert.equal(screen.events("post").length, 0);
});

test("trigger_blocked: a gate that emits blocked and then throws does not produce a second blocked event", async (t) => {
  const server = await startServer({ fixtureRoot: BEATS, env: { BEATS_GATE: "throw" } });
  t.after(() => server.stop());
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  op.op({ t: "trigger_blocked" });
  await ack(op, "trigger_blocked", "done");
  await sleep(200);
  assert.equal(screen.events("blocked").length, 1);
});
