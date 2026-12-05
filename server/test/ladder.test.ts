// Graded response steps 1-3 (#63), driven over WebSockets against the real sim and the stand-in RUN brain. Assertions are on state and events only.
import test from "node:test";
import assert from "node:assert/strict";
import { startRunBrainServer, type RunningServer, type StartOptions, type TrustVerdict } from "./harness.ts";
import { Operator, Screen } from "./ws-client.ts";
import type { World } from "../../shared/types.ts";

const FAST: [number, number, number] = [150, 250, 350];
type Ladder = { level: number; borrowed: number; steps: { level: number; id: string; title: string; detail: string; msSinceHeadline: number; cashAdded?: number }[] };
const ladderOf = (w: World | undefined) => (w as (World & { ladder?: Ladder }) | undefined)?.ladder;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function run(t: test.TestContext, opts: { verdict?: TrustVerdict; delaysMs?: [number, number, number]; env?: StartOptions["env"]; tickMs?: number } = {}) {
  const server: RunningServer = await startRunBrainServer({ delaysMs: FAST, ...opts });
  t.after(() => server.stop());
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  await screen.waitForState(() => true);
  return { server, screen, op, shock: () => op.op({ t: "shock", text: "HOLD: ladder test" }) };
}

test("after a Headline steps 1, 2, 3 appear once each, in order, in world.ladder and as ladder events; a brake event comes with step 1", async (t) => {
  const { screen, shock } = await run(t);
  shock();
  await screen.waitForEvent("ladder");
  const w = await screen.waitForState((x) => ladderOf(x)?.level === 3);
  await sleep(300); // a duplicate would arrive by now
  const events = screen.events("ladder").map((e) => e.data as Ladder["steps"][number]);
  assert.deepEqual(events.map((e) => [e.level, e.id]), [[1, "pace"], [2, "notice"], [3, "liquidity"]]);
  assert.deepEqual(ladderOf(w)!.steps, events); // the state carries exactly the steps that were announced
  assert.deepEqual(events.slice(0, 2).map((e) => [e.title, e.detail]), [
    ["Pace the line", "Payouts paced. Everyone is still paid, in order."],
    ["Honest notice", "No source confirms the rumor. Deposits are insured up to $250k."],
  ]);
  assert.equal(events[2]!.title, "Bring in cash");
  assert.ok(events.every((e, i) => i === 0 || e.msSinceHeadline >= events[i - 1]!.msSinceHeadline));
  assert.ok(events[0]!.msSinceHeadline >= 100 && events[0]!.msSinceHeadline < 1500, `step 1 at ${events[0]!.msSinceHeadline} ms`);
  // the sim's own inputs: brake on (half speed), the honest notice, a loan
  assert.equal(w.bank.brakeOn, true);
  assert.equal(w.bank.message, "We see the rumor. No source confirms it. Deposits are insured up to $250k.");
  assert.ok(w.bank.credibility > 0.92);
  const kinds = screen.messages.flatMap((m) => (m.t === "event" ? [m.event] : []));
  const brakes = kinds.filter((e) => e.kind === "brake");
  assert.deepEqual(brakes.map((e) => e.data.on), [true]);
  assert.ok(kinds.indexOf(brakes[0]!) < kinds.findIndex((e) => e.kind === "ladder"), "brake event accompanies step 1");
  assert.ok(w.phase === "defending" || w.phase === "saved", `phase ${w.phase}`); // the hold never starts
});

test("step 3 borrows at most $150k, never takes cash above starting cash, and never more than three tranches; borrowed is the running total", async (t) => {
  const { screen, shock } = await run(t, { env: { LADDER_REBORROW_MS: "200" } });
  shock();
  const first = await screen.waitForState((x) => ladderOf(x)?.level === 3);
  assert.ok(first.bank.cash <= first.bank.startCash);
  assert.ok(ladderOf(first)!.borrowed <= 150_000);
  // the next tranche comes once cash falls under 55% of starting cash
  await screen.waitForState((x) => (ladderOf(x)?.borrowed ?? 0) > ladderOf(first)!.borrowed, 8000, "a second tranche");
  await sleep(600);
  const states = screen.messages.flatMap((m) => (m.t === "state" ? [m.world] : []));
  for (const w of states) {
    assert.ok(w.bank.cash <= w.bank.startCash, `cash ${w.bank.cash} above start`);
    const l = ladderOf(w);
    if (!l) continue;
    assert.ok(l.borrowed <= 3 * 150_000);
    assert.equal(l.borrowed, (w.bank as unknown as { fedBorrowed: number }).fedBorrowed, "borrowed is the running total of what the sim lent");
  }
  const steps = ladderOf(states.at(-1)!)!.steps;
  assert.equal(steps.filter((s) => s.id === "liquidity").length, 1); // later tranches update the one step
  assert.equal(steps.find((s) => s.id === "liquidity")!.cashAdded, ladderOf(states.at(-1)!)!.borrowed);
  assert.equal(screen.events("ladder").filter((e) => (e.data.level as number) <= 3).length, 3); // step 5 (release) may follow once the line is empty
});

test("a PLAUSIBLE verdict stops the ladder at step 2; UNVERIFIED goes on to step 3", async (t) => {
  const a = await run(t, { verdict: "PLAUSIBLE" });
  a.shock();
  await a.screen.waitForEvent("trust");
  await sleep(300);
  assert.equal(ladderOf(a.screen.world)?.level, 2);
  assert.equal(a.screen.events("ladder").length, 2);
  const b = await run(t, { verdict: "UNVERIFIED" });
  b.shock();
  await b.screen.waitForState((x) => ladderOf(x)?.level === 3);
});

test("the server's own spike alone lights nothing", async (t) => {
  const { screen, shock } = await run(t, { delaysMs: [60_000, 60_000, 60_000] });
  shock();
  const spike = await screen.waitForEvent("spike");
  assert.equal(spike.data.detected, undefined);
  await sleep(500);
  assert.equal(screen.events("ladder").length, 0);
  assert.equal(ladderOf(screen.world), undefined);
  assert.equal(screen.world!.bank.brakeOn, false);
});

test("with RUN off after a Rewind no step fires and the Bank fails", async (t) => {
  const { screen, op, shock } = await run(t, { delaysMs: [400, 500, 600] });
  shock();
  await screen.waitForEvent("post");
  op.op({ t: "rewind", safetyOn: false });
  await screen.waitForState((x) => x.safety === false && x.tick > 0 && x.bank.cash < x.bank.startCash, 5000, "the replay");
  await screen.waitForState((x) => x.bank.failed, 8000, "the Bank to fail");
  assert.equal(screen.events("ladder").length, 0);
  assert.equal(ladderOf(screen.world), undefined);
  assert.equal(screen.world!.bank.brakeOn, false);
});

test("Reset and Rewind clear world.ladder", async (t) => {
  const { screen, op, shock } = await run(t, { delaysMs: [100, 200, 300] });
  shock();
  await screen.waitForState((x) => ladderOf(x)?.level === 3);
  op.op({ t: "rewind", safetyOn: true });
  const rewound = await screen.waitForState((x) => ladderOf(x) === undefined && x.tick > 0, 5000, "ladder cleared by Rewind");
  assert.equal(rewound.bank.brakeOn, false);
  op.op({ t: "reset" });
  await screen.waitForState((x) => x.phase === "idle" && ladderOf(x) === undefined, 5000, "idle after Reset");
  // and Reset after a ladder run
  shock();
  await screen.waitForState((x) => ladderOf(x)?.level === 3, 5000, "second incident");
  op.op({ t: "reset" });
  await screen.waitForState((x) => x.phase === "idle" && ladderOf(x) === undefined, 5000, "idle after the second Reset");
});

test("a socket that connects after step 2 sees steps 1 and 2 in its first state message", async (t) => {
  const { server, screen, shock } = await run(t, { delaysMs: [100, 200, 60_000] });
  shock();
  await screen.waitForState((x) => ladderOf(x)?.level === 2);
  const late = await new Screen(server.wsBase).connect();
  t.after(() => late.close());
  const first = await late.waitFor((m) => m.t === "state");
  assert.deepEqual(ladderOf((first as { world: World }).world)!.steps.map((s) => s.id), ["pace", "notice"]);
});

test("with LADDER=off nothing fires and the world enters the bullet-time hold as before", async (t) => {
  const { screen, shock } = await run(t, { env: { LADDER: "off" } });
  shock();
  await screen.waitForEvent("trust");
  await screen.waitForState((x) => x.phase === "tracing", 5000, "the bullet-time hold");
  assert.equal(screen.events("ladder").length, 0);
  assert.equal(screen.events("brake").length, 0);
  assert.equal(ladderOf(screen.world), undefined);
  assert.equal(screen.world!.bank.brakeOn, false);
});
