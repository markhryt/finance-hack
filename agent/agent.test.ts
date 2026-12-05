// RUN brain tests. Run: node --test agent/agent.test.ts   (from the repo root)
import test from "node:test";
import assert from "node:assert/strict";
import { Brain, detectSpike, dollarAmounts, honestyGate, patientZero, trustScore } from "./index.ts";
import * as sim from "../sim/index.ts";

const BACKUP = "BREAKING: First City Bank freezes withdrawals after regulators find a hidden $2B hole. Sources say customers have hours to get their money out.";

test("dollar amounts parse", () => {
  assert.deepEqual(dollarAmounts("a $2B hole, $500 million, $250,000 and $40k"), [2e9, 5e8, 250000, 40000]);
});

test("spike: calm cash is not a spike, a sudden drain is", () => {
  const calm = Array.from({ length: 20 }, (_, i) => 600000 - i * 200);
  const q0 = calm.map(() => 0);
  assert.equal(detectSpike(calm, q0, 600000, 20), null);
  const drain = [...calm, 590000, 575000, 555000, 530000];
  const s = detectSpike(drain, [...q0, 2, 4, 6, 8], 600000, 24);
  assert.ok(s, "drain should be a spike");
  assert.ok(s!.multiple >= 3);
});

test("trust: the backup fake headline scores as LIKELY FAKE, a verified post does not", () => {
  const w: any = sim.newWorld(7);
  const fake = trustScore({ id: "p1", text: BACKUP, poster: "@newsflash_24", claimsSource: "Reuters", postedAt: 0, copiedBy: ["a", "b", "c"] }, w);
  assert.equal(fake.verdict, "LIKELY FAKE");
  assert.ok(fake.score <= 10, `score ${fake.score}`);
  assert.ok(fake.factors.length >= 4);
  const real = trustScore({ id: "p2", text: "First City Bank posts quarterly results: https://firstcity.example/q3", poster: "@firstcitybank", postedAt: 0, copiedBy: [] }, w);
  assert.equal(real.verdict, "PLAUSIBLE");
});

test("honesty gate blocks over-promises, passes its own rewrite", () => {
  const w: any = sim.newWorld(7);
  for (const lie of ["ALL DEPOSITS 100% GUARANTEED!", "Your money is completely safe, no risk", "We guarantee every dollar"]) {
    const g = honestyGate(w, lie);
    assert.equal(g.blocked, true, lie);
    assert.equal(honestyGate(w, g.rewrite).blocked, false, "rewrite must pass");
  }
  assert.equal(honestyGate(w, "Deposits are insured up to $250,000 per depositor.").blocked, false);
  assert.equal(honestyGate(w, `We have $${w.bank.cash * 10} in cash reserves`).blocked, true);
});

test("brain on p1's sim: headline → spike → trace (Patient Zero = the headline) → trust", () => {
  const w: any = sim.newWorld(7);
  const brain = new Brain();
  const beats: string[] = [];
  let traced: any;
  for (let i = 0; i < 8; i++) { sim.tick(w); brain.observe(w); }
  sim.injectHeadline(w, BACKUP, "@newsflash_24");
  const headlineId = w.rumor?.id ?? w.posts.find((p: any) => p.poster === "@newsflash_24").id;
  for (let i = 0; i < 80 && beats.length < 3; i++) {
    sim.tick(w);
    for (const b of brain.observe(w)) { beats.push(b.kind); if (b.kind === "trace") traced = b.data; }
  }
  assert.deepEqual(beats, ["spike", "trace", "trust"]);
  assert.equal(traced.postId, headlineId);
  assert.ok(patientZero(w));
});

test("Patient Zero is the fake headline even when it lands at tick 0 (tie with old news)", () => {
  const w: any = sim.newWorld(7);
  sim.injectHeadline(w, BACKUP, "@newsflash_24");
  const headlineId = w.rumor?.id;
  for (let i = 0; i < 40; i++) sim.tick(w);
  assert.equal(patientZero(w)?.postId, headlineId);
});

test("brain stays quiet when RUN is off (rewind replay)", () => {
  const w: any = sim.newWorld(7);
  w.safety = false;
  const brain = new Brain();
  sim.injectHeadline(w, BACKUP, "@newsflash_24");
  let n = 0;
  for (let i = 0; i < 60; i++) { sim.tick(w); n += brain.observe(w).length; }
  assert.equal(n, 0);
});
