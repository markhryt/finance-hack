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
const started = (c: WsClient) => acks(c).filter((a) => a.status === "running").map((a) => a.name);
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
  const first = op.messages.slice(before).filter((m): m is BeatAck => m.t === "beat" && m.status === "running")[0];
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

// ---- pacing tables (#65): LADDER on shortens three pauses, LADDER=off keeps today's ----
const PAUSE_ENV = ["LADDER", "AUTOPLAY_SPEED", ...PAUSES.map((p) => `AUTOPLAY_PAUSE_${p}_MS`)];
function withEnv<T>(env: Record<string, string | undefined>, fn: () => T): T {
  const saved = Object.fromEntries(PAUSE_ENV.map((k) => [k, process.env[k]]));
  for (const k of PAUSE_ENV) delete process.env[k];
  for (const [k, v] of Object.entries(env)) if (v !== undefined) process.env[k] = v;
  try { return fn(); } finally { for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
}
const camel = (p: string) => p.toLowerCase().replace(/_(.)/g, (_, c: string) => c.toUpperCase()) as PauseName;

test("with the ladder on, the Shock, Futures and Blocked pauses are 12, 10 and 4 s and the rest are unchanged", () => {
  for (const env of [{}, { LADDER: "on" }]) withEnv(env, () => {
    assert.equal(pauseMs("afterShock"), 12_000);
    assert.equal(pauseMs("afterFutures"), 10_000);
    assert.equal(pauseMs("afterBlocked"), 4_000);
    for (const p of PAUSES.map(camel)) if (!(p in LADDER_PACING)) assert.equal(pauseMs(p), PACING[p], p);
  });
});

test("LADDER=off uses today's long pauses", () => {
  withEnv({ LADDER: "off" }, () => {
    for (const p of PAUSES.map(camel)) assert.equal(pauseMs(p), PACING[p], p);
    assert.equal(pauseMs("afterShock"), 25_000);
    assert.equal(pauseMs("afterFutures"), 30_000);
    assert.equal(pauseMs("afterBlocked"), 5_000);
  });
});

test("the ladder pauses land the Recall inside the 35 s window (pauses only, before the stand-in's own run time)", () => {
  withEnv({}, () => assert.ok(pauseMs("afterShock") + pauseMs("afterFutures") + pauseMs("afterBlocked") <= 26_000));
  withEnv({ LADDER: "off" }, () => assert.ok(pauseMs("afterShock") + pauseMs("afterFutures") + pauseMs("afterBlocked") > 35_000));
});

test("the per-pause override and AUTOPLAY_SPEED still win over either table", () => {
  withEnv({ AUTOPLAY_PAUSE_AFTER_SHOCK_MS: "7" }, () => assert.equal(pauseMs("afterShock"), 7));
  withEnv({ LADDER: "off", AUTOPLAY_PAUSE_AFTER_SHOCK_MS: "7" }, () => assert.equal(pauseMs("afterShock"), 7));
  withEnv({ AUTOPLAY_SPEED: "2" }, () => assert.equal(pauseMs("afterShock"), 6_000));
  withEnv({ LADDER: "off", AUTOPLAY_SPEED: "5" }, () => assert.equal(pauseMs("afterShock"), 5_000));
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
