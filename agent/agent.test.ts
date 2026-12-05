// RUN brain tests. Run: node --test agent/agent.test.ts   (from the repo root)
import test from "node:test";
import assert from "node:assert/strict";
import { Brain, detectSpike, dollarAmounts, honestyGate, patientZero, trustScore } from "./index.ts";
import * as sim from "../sim/index.ts";
import { HoaxMemory, hoaxMemoryFromEnv, type HoaxMatch } from "./hoax-memory.ts";

process.env.MONGO = "off"; // tests never touch real Atlas, even if ../.env has MONGODB_URI (the default memory reads env lazily)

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

// ── Hoax memory (MongoDB Atlas vector search), with an injected fake lookup ──

const METRO: HoaxMatch = { similarity: 0.91, mode: "vector", text: "WhatsApp warning: Metro Bank is going bust", event: "Metro Bank WhatsApp rumours", year: 2019, origin: "seed" };
// The lookup is started with setImmediate and resolves through a promise chain: on a slow box (the stage
// machine, a Coder workspace) that took 12 ms, so a 5 ms wait raced it. 100 ms is plenty and still fast.
const flush = () => new Promise((r) => setTimeout(r, 100));
const post = (id: string, text = BACKUP) => ({ id, text, poster: "@newsflash_24", postedAt: 0, copiedBy: [] });
const HOAX = "Matches known hoax";

test("hoax memory: a cached high match adds the factor", async () => {
  const w: any = sim.newWorld(7);
  const mem = new HoaxMemory({ lookup: async () => METRO });
  const p = post("h1");
  assert.ok(!trustScore(p, w, mem).factors.some((f) => f.label === HOAX), "not before the lookup lands");
  mem.note(p);
  await flush();
  const f = trustScore(p, w, mem).factors.find((f) => f.label === HOAX);
  assert.ok(f, "factor present");
  assert.equal(f!.delta, -35);
  assert.equal(f!.detail, '0.91 match: reworded from "WhatsApp warning: Metro Bank is going bust" (Metro Bank WhatsApp rumours, 2019)');
});

test("hoax memory: missing or low match adds nothing", async () => {
  const w: any = sim.newWorld(7);
  const low = new HoaxMemory({ lookup: async () => ({ ...METRO, similarity: 0.62 }) });
  const none = new HoaxMemory({ lookup: async () => null });
  for (const mem of [low, none]) {
    const p = post("h2");
    mem.note(p);
    await flush();
    assert.ok(!trustScore(p, w, mem).factors.some((f) => f.label === HOAX));
  }
  const textLow = new HoaxMemory({ lookup: async () => ({ ...METRO, mode: "text", similarity: 1.5 }), minText: 3 });
  textLow.note(post("h3"));
  await flush();
  assert.equal(textLow.factor("h3"), null);
});

test("hoax memory: throwing, rejecting or slow lookups never throw out of the tick", async () => {
  const mems = [
    new HoaxMemory({ lookup: () => { throw new Error("sync boom"); } }),
    new HoaxMemory({ lookup: async () => { throw new Error("async boom"); } }),
    new HoaxMemory({ lookup: () => new Promise(() => {}), timeoutMs: 20 }), // never resolves
  ];
  for (const mem of mems) {
    const w: any = sim.newWorld(7);
    const brain = new Brain(mem);
    sim.injectHeadline(w, BACKUP, "@newsflash_24");
    const beats: string[] = [];
    const t0 = performance.now();
    for (let i = 0; i < 80 && beats.length < 3; i++) { sim.tick(w); for (const b of brain.observe(w)) beats.push(b.kind); }
    assert.ok(performance.now() - t0 < 500, "tick loop never waits on the lookup");
    assert.deepEqual(beats, ["spike", "trace", "trust"]);
    await new Promise((r) => setTimeout(r, 40));
    assert.ok(!brain.lastTrust!.factors.some((f) => f.label === HOAX));
  }
});

test("hoax memory: the brain looks up the headline, shows the match, and learns it after the trust beat", async () => {
  const w: any = sim.newWorld(7);
  const looked: string[] = [];
  const learned: string[] = [];
  const mem = new HoaxMemory({
    lookup: async (text) => { looked.push(text); return text === BACKUP ? METRO : null; },
    learn: async (text, source) => { learned.push(`${text}|${source}`); },
  });
  const brain = new Brain(mem);
  sim.injectHeadline(w, BACKUP, "@newsflash_24");
  let trust: any;
  for (let i = 0; i < 80 && !trust; i++) {
    sim.tick(w);
    for (const b of brain.observe(w)) if (b.kind === "trust") trust = b.data;
    await flush(); // let the fake lookup land, like real time passing between ticks
  }
  assert.ok(looked.includes(BACKUP));
  assert.equal(trust.factors[0].label, HOAX);
  await flush();
  assert.equal(learned.length, 1);
  assert.match(learned[0], /\|this stage, /);
});

test("hoax memory: MONGO=off or no MONGODB_URI is a no-op", async () => {
  for (const env of [{ MONGO: "off", MONGODB_URI: "mongodb+srv://x" }, {}]) {
    const mem = hoaxMemoryFromEnv(env as any);
    assert.equal(mem.enabled, false);
    mem.note(post("h4"));
    mem.learn(BACKUP, "this stage");
    await flush();
    assert.equal(mem.factor("h4"), null);
  }
  const w: any = sim.newWorld(7);
  assert.equal(trustScore(post("h5"), w).score, trustScore(post("h5"), w, new HoaxMemory()).score);
});
