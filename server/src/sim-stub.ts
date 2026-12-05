// Stand-in for p1's sim/ so the server and UIs run end to end. index.ts prefers ../../sim/index.ts when it exists.
import type { Depositor, World } from "../../shared/types.ts";

export interface Sim {
  newWorld(seed: number): World;
  tick(w: World): void;
  injectHeadline(w: World, text: string, poster: string): void;
  applyDefense(w: World): void;
}

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

const NAMES = ["Ava", "Ben", "Cleo", "Dev", "Eli", "Fay", "Gus", "Hana", "Ira", "Jax"];

export const stubSim: Sim = {
  newWorld(seed) {
    const r = rng(seed);
    const depositors: Depositor[] = Array.from({ length: 40 }, (_, i) => ({
      id: `d${i}`,
      name: `${NAMES[i % NAMES.length]} ${Math.floor(i / NAMES.length) + 1}`,
      balance: 10000,
      fear: 0.05,
      status: "calm",
      hasPass: r() < 0.35,
      isJudge: false,
      friends: [`d${(i + 1) % 40}`, `d${(i + 7) % 40}`],
      readPostIds: [],
    }));
    return {
      tick: 0, seed, runId: `run-${seed}`, phase: "idle", safety: true, posts: [], depositors,
      bank: { cash: 400000, startCash: 400000, rate: 0.05, insuredLimit: 250000,
        message: "All systems normal.", credibility: 1, brakeOn: false, failed: false },
      archil: { mode: "fallback", diskId: "local", branch: "main", lastCheckpoint: "none", sandboxesKilled: 0, decisionsLost: 0 },
    };
  },
  tick(w) {
    w.tick++;
    if (w.bank.failed || w.phase === "idle") return;
    for (const d of w.depositors) {
      if (d.status === "gone") continue;
      const friendsScared = d.friends.some((f) => w.depositors.find((x) => x.id === f)?.status === "queued");
      if (friendsScared && !d.hasPass) d.fear = Math.min(1, d.fear + 0.04);
      if (d.hasPass && w.bank.brakeOn) d.fear = Math.max(0, d.fear - 0.1);
      d.status = d.fear > 0.7 ? "queued" : d.fear > 0.35 ? "worried" : "calm";
    }
    if (w.bank.brakeOn) return;
    for (const d of w.depositors.filter((x) => x.status === "queued").slice(0, 3)) {
      const take = Math.min(d.balance, w.bank.cash);
      w.bank.cash -= take; d.balance -= take; d.status = "gone";
      if (w.bank.cash <= 0) { w.bank.cash = 0; w.bank.failed = true; w.phase = "dead"; break; }
    }
  },
  injectHeadline(w, text, poster) {
    const post = { id: `p${w.posts.length + 1}`, text, poster, postedAt: w.tick, copiedBy: [] as string[] };
    w.posts.push(post);
    for (const d of w.depositors) if (!d.hasPass || w.safety === false) { d.fear = Math.min(1, d.fear + 0.7); d.readPostIds.push(post.id); }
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
