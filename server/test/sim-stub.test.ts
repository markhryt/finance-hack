import test from "node:test";
import assert from "node:assert/strict";
import { stubSim, STARTING_BALANCE } from "../src/sim-stub.ts";
import type { World } from "../../shared/types.ts";

function headlined(seed: number, safety: boolean): World {
  const w = stubSim.newWorld(seed);
  w.safety = safety;
  for (let i = 0; i < 5; i++) stubSim.tick(w);
  stubSim.injectHeadline(w, "BREAKING: x", "@x");
  return w;
}
function ticksToFail(w: World, max = 300) {
  const start = w.tick;
  while (!w.bank.failed && w.tick - start < max) stubSim.tick(w);
  return w.tick - start;
}

test("with RUN off the vault is empty 60 to 80 ticks after a Headline, for any seed", () => {
  for (const seed of [1, 2, 3, 42, 777]) {
    const w = headlined(seed, false);
    const ticks = ticksToFail(w);
    assert.ok(w.bank.failed && ticks >= 60 && ticks <= 80, `seed ${seed}: ${ticks} ticks`);
    assert.equal(w.bank.cash, 0);
    assert.equal(w.phase, "dead");
  }
});

test("the stand-in is idle until a Headline, and the bank survives that long", () => {
  const w = stubSim.newWorld(1);
  for (let i = 0; i < 200; i++) stubSim.tick(w);
  assert.equal(w.bank.failed, false);
  assert.equal(w.bank.cash, w.bank.startCash);
});

test("no hard-coded balance: depositors and the vault come from the starting balance", () => {
  const w = stubSim.newWorld(1);
  assert.ok(w.depositors.every((d) => d.balance === STARTING_BALANCE));
  assert.equal(w.bank.cash, w.depositors.length * STARTING_BALANCE);
});

test("replay is identical: all random state lives in the world", () => {
  const a = headlined(9, false);
  const b = structuredClone(a); // what Rewind restores
  for (let i = 0; i < 40; i++) { stubSim.tick(a); stubSim.tick(b); }
  assert.deepEqual(a, b);
  const c = headlined(9, false);
  for (let i = 0; i < 40; i++) stubSim.tick(c);
  assert.deepEqual(a, c);
});

test("applyDefense brakes and saves the bank, and does nothing when RUN is off", () => {
  const on = headlined(1, true);
  for (let i = 0; i < 20; i++) stubSim.tick(on);
  stubSim.applyDefense(on);
  const cashAtBrake = on.bank.cash;
  for (let i = 0; i < 100; i++) stubSim.tick(on);
  assert.equal(on.bank.brakeOn, true);
  assert.equal(on.phase, "saved");
  assert.equal(on.bank.cash, cashAtBrake);
  assert.equal(on.bank.failed, false);

  const off = headlined(1, false);
  stubSim.applyDefense(off);
  assert.equal(off.bank.brakeOn, false);
  assert.equal(ticksToFail(off) <= 80, true);
});

test("a Customer with no friends is tolerated and still panics with RUN off", () => {
  const w = headlined(1, false);
  w.depositors.push({ id: "loner", name: "Loner", balance: STARTING_BALANCE, fear: 0.05, status: "calm", hasPass: false, isJudge: true, friends: [], readPostIds: [] });
  ticksToFail(w);
  assert.equal(w.depositors.find((d) => d.id === "loner")!.readPostIds.length, 1);
});
