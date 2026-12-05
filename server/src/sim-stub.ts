// Stand-in for p1's sim/ so the server and UIs run end to end. index.ts prefers ../../sim/index.ts when it exists.
// Deterministic: nothing here reads the clock or Math.random, and the only randomness (who holds a pass) is decided
// from the seed in newWorld, so a Rewind replay of the same world plays out identically.
import type { Depositor, Event, World } from "../../shared/types.ts";

export interface Sim {
  newWorld(seed: number): World;
  // May return the events the tick produced (the real sim does). Unknown kinds are passed through by the server.
  tick(w: World): void | Event[];
  injectHeadline(w: World, text: string, poster: string): void;
  applyDefense(w: World): void;
}

export const STARTING_BALANCE = 10_000;
const STREET = 40; // depositors the stand-in street starts with
// Demo pacing: after a Headline every depositor hears it, one more every ~0.6 ticks, and tellers pay one queued
// depositor per tick. With RUN off the vault is therefore empty about 65 ticks (16 s at 250 ms) after the Headline.
const HEAR_TICKS_PER_DEPOSITOR = 1.6;
const FIRST_HEARD_AFTER = 2;

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

// Ticks after a Headline before depositor number `i` has read it. Spread by position, so no random state is needed.
const hearsAfter = (i: number) => FIRST_HEARD_AFTER + Math.floor((i % STREET) * HEAR_TICKS_PER_DEPOSITOR);

const NAMES = ["Ava", "Ben", "Cleo", "Dev", "Eli", "Fay", "Gus", "Hana", "Ira", "Jax"];

export const stubSim: Sim = {
  newWorld(seed) {
    const r = rng(seed);
    const depositors: Depositor[] = Array.from({ length: STREET }, (_, i) => ({
      id: `d${i}`,
      name: `${NAMES[i % NAMES.length]} ${Math.floor(i / NAMES.length) + 1}`,
      balance: STARTING_BALANCE,
      fear: 0.05,
      status: "calm",
      hasPass: r() < 0.35,
      isJudge: false,
      friends: [`d${(i + 1) % STREET}`, `d${(i + 7) % STREET}`],
      readPostIds: [],
    }));
    return {
      tick: 0, seed, runId: `run-${seed}`, phase: "idle", safety: true, posts: [], depositors,
      bank: { cash: STREET * STARTING_BALANCE, startCash: STREET * STARTING_BALANCE, rate: 0.05, insuredLimit: 250000,
        message: "All systems normal.", credibility: 1, brakeOn: false, failed: false },
      archil: { mode: "fallback", diskId: "local", branch: "main", lastCheckpoint: "none", sandboxesKilled: 0, decisionsLost: 0 },
    };
  },
  tick(w) {
    w.tick++;
    if (w.bank.failed || w.phase === "idle") return;
    const status = new Map(w.depositors.map((d) => [d.id, d.status]));
    w.depositors.forEach((d, i) => {
      if (d.status === "gone") return;
      // Read any Headline whose turn has come. Pass holders shrug it off while RUN is on; the brake makes a late reader ignore it too.
      for (const p of w.posts) {
        if (d.readPostIds.includes(p.id) || w.tick - p.postedAt < hearsAfter(i)) continue;
        d.readPostIds.push(p.id);
        if ((!d.hasPass || !w.safety) && !w.bank.brakeOn) d.fear = Math.min(1, d.fear + 0.7);
      }
      // Fear spreads from queued friends. A depositor with no friends is simply not affected by this.
      if (!d.hasPass && d.friends.some((f) => status.get(f) === "queued")) d.fear = Math.min(1, d.fear + 0.03);
      if (d.hasPass && w.bank.brakeOn) d.fear = Math.max(0, d.fear - 0.1);
      d.status = d.fear > 0.7 ? "queued" : d.fear > 0.35 ? "worried" : "calm";
    });
    if (w.bank.brakeOn) return;
    // One teller: the first queued depositor in line is paid each tick.
    const next = w.depositors.find((x) => x.status === "queued");
    if (!next) return;
    const take = Math.min(next.balance, w.bank.cash);
    w.bank.cash -= take; next.balance -= take; next.status = "gone";
    if (w.bank.cash <= 0) { w.bank.cash = 0; w.bank.failed = true; w.phase = "dead"; }
  },
  injectHeadline(w, text, poster) {
    // Nobody reads it yet: tick() lets each depositor hear it in turn (see hearsAfter).
    w.posts.push({ id: `p${w.posts.length + 1}`, text, poster, postedAt: w.tick, copiedBy: [] });
    w.phase = "panic";
  },
  applyDefense(w) {
    if (!w.safety) return;
    w.bank.brakeOn = true;
    w.bank.message = "Verified: deposits up to $250,000 are insured. The earlier claim was a fake.";
    w.bank.credibility = 0.9;
    w.phase = "saved";
    for (const d of w.depositors) if (d.status !== "gone") d.fear = Math.min(d.fear, 0.3);
  },
};
