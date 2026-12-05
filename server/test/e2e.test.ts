import test from "node:test";
import assert from "node:assert/strict";
import { FIXTURES, startServer } from "./harness.ts";
import { Bot, Operator, Screen, spawnBots } from "./ws-client.ts";

async function withServer(t: test.TestContext) {
  const server = await startServer({ fixtureRoot: FIXTURES });
  t.after(() => server.stop());
  return server;
}

test("a bot Customer joins through the real WebSocket path and appears in state", async (t) => {
  const server = await withServer(t);
  const screen = await new Screen(server.wsBase).connect();
  const bot = new Bot(server.wsBase, "Mara");
  t.after(() => bot.close());
  const id = await bot.join();
  const world = await screen.waitForState((w) => w.depositors.some((d) => d.id === id));
  const dep = world.depositors.find((d) => d.id === id)!;
  assert.equal(dep.name, "Mara");
  assert.equal(dep.isJudge, true);
  assert.equal(dep.status, "calm");
  // the phone's own slim state holds only itself
  const own = await bot.waitForState((w) => w.depositors.length === 1);
  assert.equal(own.depositors[0]!.id, id);
});

test("the server starts with the stand-in sim and engine from the fixture root, and prints the bound port", async (t) => {
  const server = await withServer(t);
  assert.ok(server.port > 0);
  assert.match(server.log(), /sim: loaded fixture sim\/index\.ts/);
  assert.match(server.log(), /archil: loaded fixture archil\/index\.ts/);
  const health = await (await fetch(`${server.base}/health`)).json() as { ok: boolean; archil: { engine: string } };
  assert.equal(health.ok, true);
  assert.equal(health.archil.engine, "live"); // the fixture engine replaced the built-in one
});

test("a reconnect with the same token reuses the Depositor; a new token adds one", async (t) => {
  const server = await withServer(t);
  const screen = await new Screen(server.wsBase).connect();
  const [a, b] = await spawnBots(server.wsBase, 2);
  t.after(() => Promise.all([a!.close(), b!.close()]));
  await screen.waitForState((w) => w.depositors.filter((d) => d.isJudge).length === 2);
  const before = a!.depId;
  assert.equal(await a!.reconnect(), before);
  const world = await screen.waitForState((w) => w.depositors.filter((d) => d.isJudge).length >= 2);
  assert.equal(world.depositors.filter((d) => d.isJudge).length, 2);
  assert.notEqual(a!.depId, b!.depId);
});

test("a join with no friends is tolerated through a full Headline", async (t) => {
  const server = await withServer(t);
  const screen = await new Screen(server.wsBase).connect();
  const bot = new Bot(server.wsBase, "Loner");
  t.after(() => bot.close());
  await bot.join();
  bot.headline("BREAKING: the bank is out of money");
  const post = await screen.waitForEvent("post");
  assert.equal(post.data.poster, "Loner");
  const tick = (await screen.waitForState(() => true)).tick;
  await screen.waitForState((w) => w.tick > tick + 20); // keeps ticking without errors
  assert.doesNotMatch(server.log(), /tick failed/);
});

test("a Customer withdrawal moves cash and emits a withdrawal event", async (t) => {
  const server = await withServer(t);
  const screen = await new Screen(server.wsBase).connect();
  const bot = new Bot(server.wsBase, "Wes");
  t.after(() => bot.close());
  const id = await bot.join();
  const cash = (await screen.waitForState(() => true)).bank.cash;
  bot.withdraw();
  const ev = await screen.waitForEvent("withdrawal");
  assert.equal(ev.data.id, id);
  assert.equal(ev.data.amount, 10000);
  const world = await screen.waitForState((w) => w.bank.cash < cash);
  assert.equal(world.depositors.find((d) => d.id === id)!.status, "gone");
});

test("the stand-in bank drains in 60 to 80 ticks after a Headline once RUN is switched off (Rewind replay)", async (t) => {
  const server = await withServer(t);
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  op.op({ t: "shock", text: "BREAKING: test headline" });
  await screen.waitForEvent("post");
  op.op({ t: "rewind", safetyOn: false });
  const failed = await screen.waitForEvent("bank_failed", 15_000);
  const world = await screen.waitForState((w) => w.bank.failed);
  const postedAt = world.posts[0]!.postedAt;
  const ticks = failed.tick - postedAt;
  assert.ok(ticks >= 60 && ticks <= 80, `drained in ${ticks} ticks`);
  assert.equal(world.phase, "dead");
});

test("the operator runs every beat on the stand-in engine and each event is marked fallback", async (t) => {
  const server = await withServer(t);
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  op.op({ t: "run_futures" });
  const complete = await screen.waitForEvent("futures_complete");
  const start = screen.events("futures_start")[0]!;
  assert.equal((start.data.cells as unknown[]).length, 20);
  const done = screen.events("future_done");
  assert.equal(done.length, 20);
  assert.equal(new Set(done.map((e) => e.data.ms)).size > 5, true, "fake ms are varied");
  for (const e of [start, ...done, complete]) {
    assert.equal(e.data.mode, "fallback");
    assert.equal(e.data.simulated, true);
  }
  op.op({ t: "show_diff" });
  op.op({ t: "kill_sandbox" });
  op.op({ t: "shock" });
  await screen.waitForEvent("post");
  op.op({ t: "rewind", safetyOn: true });
  for (const kind of ["archil_diff", "archil_kill", "rewind"]) {
    const e = await screen.waitForEvent(kind);
    assert.equal(e.data.mode, "fallback", kind);
  }
  const kill = screen.events("archil_kill")[0]!;
  assert.equal("decisionsLost" in kill.data, false, "a stand-in must not claim a counted 0 lost");
});

test("phones never receive events", async (t) => {
  const server = await withServer(t);
  const op = await new Operator(server.wsBase).connect();
  const bot = new Bot(server.wsBase, "Quiet");
  t.after(() => Promise.all([op.close(), bot.close()]));
  await bot.join();
  op.op({ t: "shock", text: "BREAKING: x" });
  await op.waitForEvent("post");
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(bot.events().length, 0);
});

test("the you reply echoes the phone's token", async (t) => {
  const server = await withServer(t);
  const bot = new Bot(server.wsBase, "Tess", { token: "tok-fixed-123" });
  t.after(() => bot.close());
  const id = await bot.join();
  const you = bot.messages.find((m) => m.t === "you");
  assert.deepEqual(you, { t: "you", id, token: "tok-fixed-123" });
});

test("Headline rules: one story at a time, and a phone is told why", async (t) => {
  const server = await withServer(t);
  const [a, b] = await spawnBots(server.wsBase, 2);
  t.after(() => Promise.all([a!.close(), b!.close()]));
  a!.headline("BREAKING: first");
  await new Promise((r) => setTimeout(r, 150)); // let the shock land
  a!.headline("BREAKING: again");
  const slow = await a!.waitFor((m) => m.t === "notice", 3000, "cooldown notice");
  assert.match((slow as { text: string }).text, /Slow down/);
  b!.headline("BREAKING: second phone");
  const busy = await b!.waitFor((m) => m.t === "notice", 3000, "story notice");
  assert.match((busy as { text: string }).text, /already spreading/);
});

test("Reset replaces the world and seats connected phones again with a new Depositor", async (t) => {
  const server = await withServer(t);
  const op = await new Operator(server.wsBase).connect();
  const bot = new Bot(server.wsBase, "Rena");
  t.after(() => Promise.all([op.close(), bot.close()]));
  const first = await bot.join();
  const again = bot.next((m) => m.t === "you");
  op.op({ t: "reset", seed: 99 });
  const you = await again as { t: "you"; id: string };
  assert.notEqual(you.id, first);
  const world = await op.waitForState((w) => w.seed === 99 && w.depositors.some((d) => d.id === you.id));
  assert.equal(world.depositors.filter((d) => d.isJudge).length, 1);
});
