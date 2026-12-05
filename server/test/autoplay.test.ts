// Server-side auto-play (#12) through the real server process, with the stand-in engine fixtures and scaled-down pacing.
// Pacing overrides: AUTOPLAY_PAUSE_<NAME>_MS per pause, AUTOPLAY_SPEED for the whole table.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import type { ServerMsg } from "../../shared/types.ts";
import { readFileSync } from "node:fs";
import { LADDER_PACING, PACING, pauseMs, type PauseName } from "../src/autoplay.ts";
import { FIXTURES, startServer } from "./harness.ts";
import { Operator, Screen, WsClient } from "./ws-client.ts";

const BEATS = path.join(FIXTURES, "beats");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ORDER = ["reset", "shock", "run_futures", "trigger_blocked", "apply_defense", "show_diff", "kill_sandbox", "rewind"];
const PAUSES = ["AFTER_RESET", "AFTER_SHOCK", "AFTER_FUTURES", "AFTER_BLOCKED", "AFTER_DEFENSE", "AFTER_DIFF", "AFTER_KILL", "AFTER_REWIND"];
const pausesOf = (ms: number | Record<string, number>) =>
  Object.fromEntries(PAUSES.map((p) => [`AUTOPLAY_PAUSE_${p}_MS`, String(typeof ms === "number" ? ms : ms[p] ?? 30)]));

async function setup(t: test.TestContext, env: Record<string, string> = {}) {
  const server = await startServer({ fixtureRoot: BEATS, env });
  t.after(() => server.stop());
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  return { server, screen, op };
}

type BeatAck = Extract<ServerMsg, { t: "beat" }>;
const acks = (c: WsClient) => c.messages.filter((m): m is BeatAck => m.t === "beat");
const started = (c: WsClient) => acks(c).filter((a) => a.status === "running" && a.name !== "autoplay").map((a) => a.name);
// The autoplay acks, in order, as "running" / "done" / "failed".
const autoplayAcks = (c: WsClient) => acks(c).filter((a) => a.name === "autoplay");
const autoplayStatuses = (c: WsClient) => autoplayAcks(c).map((a) => a.status);
const ack = (c: WsClient, name: string, status: BeatAck["status"], ms = 5000) =>
  c.waitFor((m) => m.t === "beat" && m.name === name && m.status === status, ms, `${name} ${status} ack`) as Promise<BeatAck>;
const finished = (c: WsClient, name: string, ms = 5000) =>
  c.waitFor((m) => m.t === "beat" && m.name === name && (m.status === "done" || m.status === "failed"), ms, `${name} acknowledged`) as Promise<BeatAck>;

test("start runs the full beat sequence in order and finishes", async (t) => {
  const { server, op } = await setup(t, pausesOf(30));
  op.op({ t: "autoplay", on: true });
  await finished(op, "rewind");
  await sleep(150); // the last pause, then the run ends
  assert.deepEqual(started(op), ORDER);
  for (const name of ORDER) assert.ok(acks(op).some((a) => a.name === name && a.status === "done"), `${name} done`);
  assert.match(server.log(), /autoplay finished/);
});

test("start resets the world first", async (t) => {
  const { op, screen } = await setup(t, pausesOf({ AFTER_RESET: 400 }));
  op.op({ t: "shock", text: "HOLD: before auto-play" }); // freezes the old world
  await finished(op, "shock");
  await screen.waitForState((w) => w.posts.length === 1);
  const before = op.messages.length;
  op.op({ t: "autoplay", on: true });
  await ack(op, "reset", "done");
  const afterReset = await screen.waitForState((w) => w.posts.length === 0, 2000, "fresh world");
  assert.equal(afterReset.phase, "idle");
  const first = op.messages.slice(before).filter((m): m is BeatAck => m.t === "beat" && m.status === "running" && m.name !== "autoplay")[0];
  assert.equal(first?.name, "reset", "reset is the first beat auto-play fires");
  await ack(op, "shock", "done"); // and the Headline works again because the reset re-armed it
  await screen.waitForState((w) => w.posts.length === 1);
});

test("each step waits for its beat's acknowledgement before the pause for the next", async (t) => {
  const PAUSE = 300;
  const { op } = await setup(t, { ...pausesOf(PAUSE), BEATS_ENGINE: "slow", BEATS_DELAY: "500" });
  op.op({ t: "autoplay", on: true });
  const futuresDone = await ack(op, "run_futures", "done", 10_000);
  const doneAt = Date.now();
  assert.ok((futuresDone.ms ?? 0) >= 450, `futures took ${futuresDone.ms} ms`);
  assert.equal(started(op).includes("trigger_blocked"), false, "the next beat does not start before the futures are acknowledged");
  await ack(op, "trigger_blocked", "running", 5000);
  const gap = Date.now() - doneAt;
  assert.ok(gap >= PAUSE - 60, `pause after the ack was ${gap} ms`);
  const idx = (name: string, status: string) => op.messages.findIndex((m) => m.t === "beat" && m.name === name && m.status === status);
  assert.ok(idx("run_futures", "done") < idx("trigger_blocked", "running"));
});

test("auto-play carries on after a beat fails", async (t) => {
  const { op } = await setup(t, pausesOf(30));
  op.op({ t: "apply_defense" }); // no live Headline: refused, acknowledged as failed
  await ack(op, "apply_defense", "failed");
  op.op({ t: "autoplay", on: true });
  await finished(op, "rewind", 8000);
  assert.deepEqual(started(op).slice(-8), ORDER);
});

test("stop at any time ends the run: no more beats and the process stays quiet", async (t) => {
  const { server, op } = await setup(t, pausesOf({ AFTER_RESET: 30, AFTER_SHOCK: 5000 }));
  op.op({ t: "autoplay", on: true });
  await finished(op, "shock");
  op.op({ t: "autoplay", on: false });
  await sleep(500);
  assert.deepEqual(started(op), ["reset", "shock"]);
  assert.match(server.log(), /autoplay stopped: stop requested/);
  op.op({ t: "autoplay", on: false }); // stopping when stopped is a no-op
  await sleep(50);
  // and it can start again afterwards
  const again = op.next((m) => m.t === "beat" && m.name === "reset" && m.status === "done", 3000, "second reset");
  op.op({ t: "autoplay", on: true });
  await again;
  assert.equal(started(op).filter((n) => n === "reset").length, 2);
});

test("stop while a beat is still running ends the run after that beat", async (t) => {
  const { op } = await setup(t, { ...pausesOf(30), BEATS_ENGINE: "slow", BEATS_DELAY: "400" });
  op.op({ t: "autoplay", on: true });
  await ack(op, "run_futures", "running", 5000);
  op.op({ t: "autoplay", on: false });
  await finished(op, "run_futures");
  await sleep(300);
  assert.equal(started(op).includes("trigger_blocked"), false);
});

test("a Reset from the operator stops auto-play", async (t) => {
  const { server, op } = await setup(t, pausesOf({ AFTER_RESET: 30, AFTER_SHOCK: 5000 }));
  op.op({ t: "autoplay", on: true });
  await finished(op, "shock");
  op.op({ t: "reset" });
  await sleep(500);
  assert.deepEqual(started(op), ["reset", "shock", "reset"]);
  assert.match(server.log(), /autoplay stopped: the world was reset/);
});

test("start while running is a no-op", async (t) => {
  const { server, op } = await setup(t, pausesOf({ AFTER_RESET: 300 }));
  op.op({ t: "autoplay", on: true });
  op.op({ t: "autoplay", on: true });
  await ack(op, "reset", "done");
  op.op({ t: "autoplay", on: true });
  await finished(op, "rewind", 8000);
  await sleep(150);
  assert.deepEqual(started(op), ORDER);
  assert.match(server.log(), /autoplay already running/);
});

test("AUTOPLAY_SPEED scales the whole pacing table", async (t) => {
  // defaults add up to 155 s of pauses; at 2000x that is under a second
  const { server, op } = await setup(t, { AUTOPLAY_SPEED: "2000" });
  op.op({ t: "autoplay", on: true });
  await finished(op, "rewind", 8000);
  await sleep(200);
  assert.deepEqual(started(op), ORDER);
  assert.match(server.log(), /autoplay finished/);
});

test("a beat that never acknowledges is given up on after the ack timeout", async (t) => {
  const { server, op } = await setup(t, { ...pausesOf(30), BEATS_ENGINE: "hang", AUTOPLAY_ACK_TIMEOUT_MS: "300" });
  op.op({ t: "autoplay", on: true });
  // run_futures hangs and holds the beat queue; auto-play gives up on each queued beat after 300 ms and still reaches the unqueued Kill
  await ack(op, "kill_sandbox", "done", 6000);
  assert.equal(acks(op).some((a) => a.name === "run_futures" && a.status !== "running"), false);
  assert.match(server.log(), /run_futures: timeout, carrying on/);
});

test("acks: start sends autoplay running, a natural end sends done, to operators only", async (t) => {
  const { op, screen } = await setup(t, pausesOf(30));
  op.op({ t: "autoplay", on: true });
  await ack(op, "autoplay", "running");
  assert.deepEqual(autoplayStatuses(op), ["running"]);
  const i = (name: string, status: string) => op.messages.findIndex((m) => m.t === "beat" && m.name === name && m.status === status);
  const done = await ack(op, "autoplay", "done", 8000);
  assert.deepEqual(autoplayStatuses(op), ["running", "done"]);
  assert.equal(done.error, undefined);
  assert.ok(i("autoplay", "running") < i("reset", "running"), "autoplay running comes before the first beat");
  assert.ok(i("rewind", "done") < i("autoplay", "done"), "autoplay done comes after the last beat");
  await sleep(100);
  assert.deepEqual(autoplayStatuses(op), ["running", "done"], "nothing after done");
  assert.equal(screen.messages.some((m) => m.t === "beat"), false, "screens never get beat acks");
  // a second run is announced again
  op.op({ t: "autoplay", on: true });
  await op.waitFor(() => autoplayStatuses(op).length === 3, 3000, "second running");
  assert.deepEqual(autoplayStatuses(op), ["running", "done", "running"]);
});

test("acks: autoplay off sends done once, and off when stopped sends nothing", async (t) => {
  const { op } = await setup(t, pausesOf({ AFTER_RESET: 30, AFTER_SHOCK: 5000 }));
  op.op({ t: "autoplay", on: true });
  await finished(op, "shock");
  op.op({ t: "autoplay", on: false });
  const done = await ack(op, "autoplay", "done");
  assert.equal(done.error, undefined);
  op.op({ t: "autoplay", on: false });
  await sleep(300);
  assert.deepEqual(autoplayStatuses(op), ["running", "done"]);
  assert.deepEqual(started(op), ["reset", "shock"]);
});

test("acks: a Reset from the operator mid-run ends it with done, before that reset's own ack", async (t) => {
  const { op } = await setup(t, pausesOf({ AFTER_RESET: 30, AFTER_SHOCK: 5000 }));
  op.op({ t: "autoplay", on: true });
  await finished(op, "shock");
  const before = op.messages.length;
  const resetDone = op.next((m) => m.t === "beat" && m.name === "reset" && m.status === "done", 3000, "the operator's reset");
  op.op({ t: "reset" });
  await ack(op, "autoplay", "done");
  await resetDone;
  assert.deepEqual(autoplayStatuses(op), ["running", "done"]);
  const after = op.messages.slice(before).filter((m): m is BeatAck => m.t === "beat").map((m) => `${m.name}:${m.status}`);
  assert.deepEqual(after.slice(0, 2), ["autoplay:done", "reset:running"]);
  await sleep(300);
  assert.deepEqual(autoplayStatuses(op), ["running", "done"], "the run is over: no further acks");
});

test("acks: a duplicate start while running re-acks running and never starts a second run", async (t) => {
  const { op } = await setup(t, pausesOf({ AFTER_RESET: 300 }));
  op.op({ t: "autoplay", on: true });
  op.op({ t: "autoplay", on: true });
  await op.waitFor(() => autoplayStatuses(op).length === 2, 3000, "second running");
  assert.deepEqual(autoplayStatuses(op), ["running", "running"]);
  await ack(op, "autoplay", "done", 8000);
  assert.deepEqual(autoplayStatuses(op), ["running", "running", "done"], "one done: one run");
  assert.deepEqual(started(op), ORDER);
});

test("a beat dropped as a duplicate is not waited for: auto-play moves on at once", async (t) => {
  // run_futures hangs and holds the queue. A manual one during the pause makes auto-play's own run_futures a duplicate.
  const { server, op } = await setup(t, { ...pausesOf({ AFTER_RESET: 30, AFTER_SHOCK: 500 }), BEATS_ENGINE: "hang", AUTOPLAY_ACK_TIMEOUT_MS: "5000" });
  op.op({ t: "autoplay", on: true });
  await ack(op, "shock", "done");
  op.op({ t: "run_futures" });
  await ack(op, "run_futures", "running");
  await sleep(1200);
  assert.match(server.log(), /autoplay step 3\/8 run_futures: dropped, carrying on/);
  assert.doesNotMatch(server.log(), /run_futures: timeout/, "no ack timeout was waited out");
});

// ---- pacing tables (#65): LADDER on shortens three pauses, LADDER=off keeps today's ----
const PAUSE_ENV = ["AUTOPLAY_SPEED", ...PAUSES.map((p) => `AUTOPLAY_PAUSE_${p}_MS`)];
function withEnv<T>(env: Record<string, string>, fn: () => T): T {
  const saved = Object.fromEntries(PAUSE_ENV.map((k) => [k, process.env[k]]));
  for (const k of PAUSE_ENV) delete process.env[k];
  Object.assign(process.env, env);
  try { return fn(); } finally { for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
}
const camel = (p: string) => p.toLowerCase().replace(/_(.)/g, (_, c: string) => c.toUpperCase()) as PauseName;
const recallLead = (ladder: boolean) => pauseMs("afterShock", ladder) + pauseMs("afterFutures", ladder) + pauseMs("afterBlocked", ladder);

test("with the ladder on, the Shock, Futures and Blocked pauses are 12, 10 and 4 s and the rest are unchanged", () => withEnv({}, () => {
  assert.equal(pauseMs("afterShock", true), 12_000);
  assert.equal(pauseMs("afterFutures", true), 10_000);
  assert.equal(pauseMs("afterBlocked", true), 4_000);
  for (const p of PAUSES.map(camel)) if (!(p in LADDER_PACING)) assert.equal(pauseMs(p, true), PACING[p], p);
}));

test("LADDER=off uses today's long pauses", () => withEnv({}, () => {
  for (const p of PAUSES.map(camel)) assert.equal(pauseMs(p, false), PACING[p], p);
  assert.deepEqual([pauseMs("afterShock", false), pauseMs("afterFutures", false), pauseMs("afterBlocked", false)], [25_000, 30_000, 5_000]);
}));

test("the ladder pauses leave room for the Recall to land by about 35 s; today's pauses do not", () => withEnv({}, () => {
  assert.ok(recallLead(true) <= 26_000, `${recallLead(true)} ms`);
  assert.ok(recallLead(false) > 35_000, `${recallLead(false)} ms`);
}));

test("the per-pause override and AUTOPLAY_SPEED still win over either table", () => {
  for (const ladder of [true, false]) withEnv({ AUTOPLAY_PAUSE_AFTER_SHOCK_MS: "7" }, () => assert.equal(pauseMs("afterShock", ladder), 7));
  withEnv({ AUTOPLAY_SPEED: "2" }, () => assert.equal(pauseMs("afterShock", true), 6_000));
  withEnv({ AUTOPLAY_SPEED: "5" }, () => assert.equal(pauseMs("afterShock", false), 5_000));
});

// ---- /op shows the current ladder step (#65) ----
test("/op shows the newest ladder step from state and clears it when the ladder is gone (Reset, Rewind, reconnect)", () => {
  const html = readFileSync(path.join(import.meta.dirname, "../../phone/op.html"), "utf8");
  const src = /function ladderText\(l\) \{[\s\S]*?\n\}\n/.exec(html)?.[0];
  assert.ok(src, "ladderText is in op.html");
  const ladderText = new Function(`${src}; return ladderText;`)() as (l?: unknown) => string;
  assert.equal(ladderText(undefined), "–");
  assert.equal(ladderText({ level: 0, borrowed: 0, steps: [] }), "L0");
  const steps = [
    { level: 1, id: "pace", title: "Pace", detail: "d", msSinceHeadline: 3000 },
    { level: 2, id: "notice", title: "Notice", detail: "d", msSinceHeadline: 4000 },
  ];
  assert.equal(ladderText({ level: 2, borrowed: 0, steps }), "L2 · Notice");
  assert.equal(ladderText({ level: 2, borrowed: 0, steps: steps.slice(0, 1) }), "L1 · Pace");
  assert.match(html, /\$\("ladder"\)\.textContent = ladderText\(w\.ladder\)/, "onState renders it on every state message, so a reconnect shows it too");
});
