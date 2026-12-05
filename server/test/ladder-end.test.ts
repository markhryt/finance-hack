// Graded response steps 4 and 5 (#64), driven over WebSockets against the real sim and the stand-in RUN brain.
import test from "node:test";
import assert from "node:assert/strict";
import { newWorld, step } from "../../sim/src/index.ts"; // the pure step function: no server, no Archil
import type { World } from "../../shared/types.ts";
import { startRunBrainServer, type RunningServer, type StartOptions } from "./harness.ts";
import { Operator, Screen } from "./ws-client.ts";

const FAST: [number, number, number] = [150, 250, 350];
type Step = { level: number; id: string; title: string; detail: string; msSinceHeadline: number };
type Ladder = { level: number; borrowed: number; steps: Step[] };
const ladderOf = (w: World | undefined) => (w as (World & { ladder?: Ladder }) | undefined)?.ladder;
const rumorActive = (w: World) => (w as World & { rumor?: { active?: boolean } | null }).rumor?.active;
const queued = (w: World) => w.depositors.filter((d) => d.status === "queued").length;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function run(t: test.TestContext, opts: { delaysMs?: [number, number, number]; env?: StartOptions["env"] } = {}) {
  const server: RunningServer = await startRunBrainServer({ delaysMs: FAST, ...opts });
  t.after(() => server.stop());
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  await screen.waitForState(() => true);
  return { server, screen, op };
}
const allStates = (s: Screen) => s.messages.flatMap((m) => (m.t === "state" ? [m.world] : []));

test("the defense beat records step 4 on world.ladder and emits one ladder event, after steps 1 to 3", async (t) => {
  const { screen, op } = await run(t);
  op.op({ t: "shock", text: "HOLD: step 4" });
  await screen.waitForState((x) => ladderOf(x)?.level === 3);
  op.op({ t: "apply_defense" });
  const w = await screen.waitForState((x) => (ladderOf(x)?.level ?? 0) >= 4);
  const step = ladderOf(w)!.steps.find((s) => s.id === "recall")!;
  assert.equal(step.level, 4);
  assert.equal(step.title, "Verified Recall");
  assert.deepEqual(ladderOf(w)!.steps.slice(0, 3).map((s) => s.id), ["pace", "notice", "liquidity"]);
  assert.ok(step.msSinceHeadline >= ladderOf(w)!.steps[2]!.msSinceHeadline);
  const events = screen.events("ladder").filter((e) => e.data.id === "recall");
  assert.equal(events.length, 1);
  assert.deepEqual(events[0]!.data, step);
  assert.equal(screen.events("recall").length, 1); // the beat itself still emits its own recall event
  op.op({ t: "apply_defense" }); // a second press never adds a second step
  await sleep(200);
  assert.equal(screen.events("ladder").filter((e) => e.data.id === "recall").length, 1);
});

test("a defense before the ladder has started records nothing", async (t) => {
  const { screen, op } = await run(t, { delaysMs: [60_000, 60_000, 60_000] });
  op.op({ t: "shock", text: "HOLD: early defense" });
  await screen.waitForEvent("post");
  op.op({ t: "apply_defense" });
  await screen.waitForEvent("recall");
  await sleep(200);
  assert.equal(screen.events("ladder").length, 0);
  assert.equal(ladderOf(screen.world), undefined);
});

test("step 5 turns the Brake off only after 8 empty ticks with no live Headline, and the Run carries on", async (t) => {
  const { screen, op } = await run(t);
  op.op({ t: "shock", text: "HOLD: step 5" });
  await screen.waitForState((x) => ladderOf(x)?.level === 3);
  op.op({ t: "apply_defense" });
  const released = await screen.waitForState((x) => ladderOf(x)?.level === 5, 15_000, "step 5");
  await sleep(300); // a duplicate or a restart would show by now

  const step = ladderOf(released)!.steps.at(-1)!;
  assert.deepEqual([step.level, step.id, step.detail], [5, "release", "Back to normal speed."]);
  assert.deepEqual(ladderOf(released)!.steps.map((s) => s.id), ["pace", "notice", "liquidity", "recall", "release"]);
  const ladderEvents = screen.events("ladder");
  assert.deepEqual(ladderEvents.map((e) => e.data.id), ["pace", "notice", "liquidity", "recall", "release"]);
  assert.deepEqual(ladderEvents.at(-1)!.data, step);

  // The first state that shows the Brake off must follow at least 8 consecutive ticks with nobody queued and the Headline dead.
  const states = allStates(screen);
  const byTick = new Map(states.map((w) => [w.tick, w]));
  const off = states.find((w) => w.bank.brakeOn === false && ladderOf(w)?.level === 5)!;
  assert.ok(off, "a state with the Brake off and step 5");
  assert.equal(rumorActive(off), false);
  for (let k = 0; k < 8; k++) {
    const prev = byTick.get(off.tick - k)!;
    assert.ok(prev, `state for tick ${off.tick - k}`);
    assert.equal(queued(prev), 0, `somebody still queued at tick ${prev.tick}`);
  }
  assert.ok(states.filter((w) => ladderOf(w)?.level === 4).every((w) => w.bank.brakeOn), "the Brake stays on until step 5");
  const brakes = screen.events("brake").map((e) => e.data.on);
  assert.equal(brakes.at(-1), false);
  assert.equal(brakes.filter((on) => on === false).length, 1);

  // Not a restart: same incident, no new Headline, the phase never goes back to panic or the hold, the bank has not failed.
  const after = states.filter((w) => w.tick >= off.tick);
  assert.ok(after.length >= 3);
  assert.ok(after.every((w) => !w.bank.failed && w.phase !== "dead" && w.phase !== "panic" && w.phase !== "tracing" && w.phase !== "idle"), "the Run kept going");
  assert.ok(after.every((w) => w.runId === off.runId && ladderOf(w)!.steps.length === 5));
  assert.equal(screen.events("post").length, 1);
  assert.equal(screen.events("spike").filter((e) => e.data.detected === undefined).length, 1);
  assert.equal(screen.events("bank_failed").length, 0);
});

test("with LADDER=off the defense beat is what it was: Brake on and stays on, no ladder anywhere", async (t) => {
  const { screen, op } = await run(t, { env: { LADDER: "off" } });
  op.op({ t: "shock", text: "HOLD: ladder off" });
  await screen.waitForEvent("trust");
  op.op({ t: "apply_defense" });
  await screen.waitForEvent("recall");
  const w = await screen.waitForState((x) => x.phase === "defending" || x.phase === "saved");
  assert.equal(w.bank.brakeOn, true);
  await sleep(800); // long enough for a release to have happened if the ladder were running
  assert.equal(screen.events("ladder").length, 0);
  assert.equal(ladderOf(screen.world), undefined);
  assert.equal(screen.world!.bank.brakeOn, true);
  assert.deepEqual(screen.events("brake").map((e) => e.data.on), [true]);
});

const HONEST = "Verified: deposits are insured up to $250,000.";

test("after a blocked claim the Bank's message is the new honest wording", async (t) => {
  const { screen, op } = await run(t);
  op.op({ t: "trigger_blocked" });
  const blocked = await screen.waitForEvent("blocked");
  assert.equal(blocked.data.rewritten, HONEST);
  const w = await screen.waitForState((x) => x.bank.message === HONEST);
  assert.equal(w.bank.message, HONEST);
});

test("the sim treats that wording as honest: the same crowd calms faster than under the old wording", () => {
  const avgFear = (message: string) => {
    let w = newWorld(7, "run-7");
    for (const input of [{ kind: "rumor", text: "HOLD: honesty check", poster: "@newsflash_24" }, { kind: "brake", on: true }] as const) w = step(w, input).state;
    w.bank.message = message; // what the server does with a gate's rewrite
    for (let i = 0; i < 25; i++) w = step(w, { kind: "tick" }).state;
    const live = w.depositors.filter((d) => d.status !== "gone");
    return live.reduce((a, d) => a + d.fear, 0) / Math.max(1, live.length);
  };
  assert.ok(avgFear(HONEST) < avgFear("Verified: deposits up to $250,000 are insured."));
});
