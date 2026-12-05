import assert from "node:assert/strict";
import test from "node:test";
import * as real from "../../sim/index.ts";
import type { World } from "../../shared/types.ts";
import { simAdapter, tickEvents } from "./sim-adapter.ts";
import { stubSim } from "./sim-stub.ts";

const HEADLINE = "BREAKING: Reuters says First City Bank lost $2B overnight, withdrawals frozen tomorrow.";
const SHARED_KINDS = new Set(["withdrawal", "post", "spike", "trace", "trust", "futures_start"]);

function run(w: World, n: number) {
  const events = [];
  for (let i = 0; i < n; i++) events.push(...simAdapter.tick(w));
  return events;
}

test("the adapter has the server's four-function shape and keeps the world in place", () => {
  for (const fn of ["newWorld", "tick", "injectHeadline", "applyDefense"] as const) assert.equal(typeof simAdapter[fn], "function", fn);
  const w = simAdapter.newWorld(42);
  const same = w;
  assert.equal(simAdapter.tick(w) instanceof Array, true);
  assert.equal(w, same);
  assert.equal(w.tick, 1);
});

test("a headline drains the vault, and tick returns the sim's events, including kinds outside the shared list", () => {
  const w = simAdapter.newWorld(42);
  w.safety = false; // RUN off: with RUN on the sim holds the stampede in bullet-time instead of draining the vault
  const startCash = w.bank.cash;
  simAdapter.injectHeadline(w, HEADLINE, "@judge");
  const events = run(w, 70);
  assert.ok(w.bank.cash < startCash, `cash ${w.bank.cash} should be below ${startCash}`);
  assert.equal(w.bank.failed, true);
  assert.ok(events.some((e) => e.kind === "post"), "headline event comes back from tick");
  const withdrawals = events.filter((e) => e.kind === "withdrawal");
  assert.ok(withdrawals.length > 0 && typeof withdrawals[0].data.amount === "number");
  assert.ok(events.some((e) => e.kind === "bank_failed"), "bank_failed is not in the shared Event kinds");
  assert.ok(events.some((e) => !SHARED_KINDS.has(e.kind)));
});

test("kinds the shared Event type lacks (join, withdraw_request, lie_exposed, liquidity_action) pass through unfiltered", () => {
  const w = real.newWorld(42); // the sim's own typed world, so the sim-only steps below type-check
  real.join(w, { id: "ph-1", name: "Phone 1", hasPass: true });
  real.withdraw(w, "ph-1");
  real.applyInPlace(w, { kind: "message", text: "ALL DEPOSITS GUARANTEED!", honest: false });
  real.applyInPlace(w, { kind: "raise_rate", deltaRate: 0.01 });
  const kinds = new Set(run(w, 30).map((e) => e.kind));
  for (const k of ["join", "withdraw_request", "lie_exposed", "liquidity_action"]) assert.ok(kinds.has(k as never), `missing ${k}`);
});

test("applyDefense sets brakeOn and the bank is saved", () => {
  const w = simAdapter.newWorld(42);
  simAdapter.injectHeadline(w, HEADLINE, "@judge");
  run(w, 25);
  simAdapter.applyDefense(w);
  assert.equal(w.bank.brakeOn, true);
  const events = run(w, 150);
  assert.equal(w.bank.failed, false);
  assert.equal(w.phase, "saved");
  assert.ok(events.some((e) => e.kind === "recall"));
});

test("with RUN off the defense does nothing and the bank dies", () => {
  const w = simAdapter.newWorld(42);
  w.safety = false;
  simAdapter.injectHeadline(w, HEADLINE, "@judge");
  run(w, 25);
  simAdapter.applyDefense(w);
  assert.equal(w.bank.brakeOn, false);
  run(w, 200);
  assert.equal(w.bank.failed, true);
});

test("events do not leak between ticks or between worlds", () => {
  const a = simAdapter.newWorld(42);
  simAdapter.injectHeadline(a, HEADLINE, "@judge");
  assert.ok(simAdapter.tick(a).length > 0);
  assert.deepEqual(real.drainEvents(), [], "tick drained the buffer");
  simAdapter.injectHeadline(a, HEADLINE, "@judge"); // left undrained on purpose
  const b = simAdapter.newWorld(7);
  assert.equal(simAdapter.tick(b).filter((e) => e.kind === "post").length, 0, "nothing from world a");
});

test("stand-in: stubSim still works, and tickEvents gives [] for it", () => {
  const w = stubSim.newWorld(42);
  const startCash = w.bank.cash;
  stubSim.injectHeadline(w, HEADLINE, "@judge");
  for (let i = 0; i < 30; i++) assert.deepEqual(tickEvents(stubSim, w), []);
  assert.ok(w.bank.cash < startCash);
  stubSim.applyDefense(w);
  assert.equal(w.bank.brakeOn, true);
  // the same helper passes the adapter's events through
  const rw = simAdapter.newWorld(42);
  simAdapter.injectHeadline(rw, HEADLINE, "@judge");
  assert.ok(tickEvents(simAdapter, rw).length > 0);
});

test("withdraw goes through the sim's own input: queued at once, paid in turn at the Brake's pace, never paid on the spot", () => {
  const w = simAdapter.newWorld(42);
  const [a, b] = w.depositors.filter((d) => !d.isJudge).slice(0, 2);
  real.applyInPlace(w as never, { kind: "brake", on: true, maxPerTick: 1 });
  simAdapter.withdraw!(w, b!.id);
  assert.equal(w.depositors.find((d) => d.id === b!.id)!.status, "queued");
  const events = run(w, 1); // a tick passes: `a` joins the line after `b`
  simAdapter.withdraw!(w, a!.id);
  assert.equal(w.depositors.find((d) => d.id === a!.id)!.status, "queued");
  const paid = [...events, ...run(w, 40)].filter((e) => e.kind === "withdrawal").map((e) => e.data.depositorId);
  assert.deepEqual(paid, [b!.id, a!.id], "first come, first served while the Brake is on");
  assert.equal(w.depositors.find((d) => d.id === a!.id)!.status, "gone");
});
