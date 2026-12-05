// Fake server: plays the whole demo against the REAL Archil disk, calling the
// engine exactly as server/src/index.ts will (see CONTRACT.md §2), using p1's sim.
// Run:  cd archil && npm run harness            (all beats, ~25 exec calls + 1 sandbox)
//       npm run harness -- --skip=kill          (no sandbox)
//       ARCHIL=off npm run harness              (emergency offline path)
import { engine, shutdown, now, ms } from "./index.ts";
import { localSim } from "./sim.ts";
import type { Emit } from "./contract.ts";

const skip = (process.argv.find((a) => a.startsWith("--skip="))?.slice(7) ?? "").split(",");
const sim = await localSim();
if (!sim.step) throw new Error(`p1 sim not found: set SIM_DIR (e.g. SIM_DIR=~/sim-p1/sim/src)`);

const events: Array<{ kind: string; data: any }> = [];
const emit: Emit = (kind, data = {}) => {
  events.push({ kind, data });
  const d: any = data;
  if (kind === "future_done") process.stdout.write(`  · future ${String(d.index).padStart(2)} ${d.move.padEnd(15)} ${d.scenario.padEnd(16)} ${d.survived ? "SURVIVED" : "insolvent"} ${String(d.ms).padStart(5)} ms${d.error ? "  ERROR " + d.error : ""}\n`);
  else if (kind === "trace") console.log(`  ▶ trace: Patient Zero ${d.postId} by ${d.poster}. ${d.reason} (${d.links.length} lines)`);
  else if (kind === "futures_start") console.log(`  ▶ futures_start from checkpoint ${d.checkpoint} (${d.mode})`);
  else console.log(`  ▶ ${kind}`, JSON.stringify(d, null, 1).slice(0, 1500));
};
const beat = async (label: string, fn: () => Promise<unknown>) => {
  const t = now();
  console.log(`\n■ ${label}`);
  const r = await fn();
  console.log(`  (${ms(t)} ms)`);
  return r;
};

let w: any = sim.newWorld(7, "run-1");
const tick = (n: number) => {
  for (let i = 0; i < n; i++) {
    w = sim.step(w, { kind: "tick" }).state;
    engine.onTick?.(w);
  }
};

try {
  await beat("init", () => engine.init!(w, emit));
  tick(8);
  const preTick = w.tick;
  const headline = { text: "BREAKING: First City Bank hiding a $2B hole, withdrawals frozen tomorrow.", poster: "@newsflash_24" };
  await beat(`onShock (tick ${preTick}) → pre-headline checkpoint`, () => engine.onShock!(w, headline));
  w = sim.step(w, { kind: "rumor", ...headline, claimsSource: "Reuters" }).state;
  await beat("RUN brain: watch ticks → spike, trace, trust (automatic)", async () => tick(24));
  console.log(`  bank cash ${Math.round(w.bank.cash)} / ${w.bank.startCash}, queued ${w.depositors.filter((d: any) => d.status === "queued" || d.status === "gone").length}`);

  await beat("runFutures → 20 parallel Archil execs", () => engine.runFutures(w, emit));

  await beat("honesty gate → bank tries to lie", async () => {
    const g = engine.gate!(w, "ALL DEPOSITS 100% GUARANTEED!", emit);
    const ok = engine.gate!(w, g.rewrite, emit);
    console.log(`  rewrite passes the gate: ${!ok.blocked}`);
  });
  await beat("onDefense pre → pre-brake checkpoint", () => engine.onDefense!(w, "pre"));
  w = sim.step(w, { kind: "recall", message: "Verified: that headline is false. Deposits up to $250,000 are insured." }).state;
  w = sim.step(w, { kind: "brake", on: true }).state;
  tick(4);
  await beat("onDefense post → decision + post-brake checkpoint", () => engine.onDefense!(w, "post", { move: "Recall + Brake", reason: "survived 4/4 futures" }));

  await beat("showDiff → real checkpoint diff", () => engine.showDiff(w, emit));
  if (!skip.includes("kill")) await beat("killSandbox → kill worker, replacement, recount", () => engine.killSandbox(w, emit));
  const restored: any = await beat("rewind → branch from pre-headline", () => engine.rewind(w, emit));
  const okRewind = restored && restored.tick === preTick;
  console.log(`\n✔ rewind restored tick ${restored?.tick} (expected ${preTick}): ${okRewind ? "OK" : "MISMATCH"}`);

  const fc = events.find((e) => e.kind === "futures_complete")?.data;
  const kill = events.find((e) => e.kind === "archil_kill")?.data;
  const diff = events.find((e) => e.kind === "archil_diff")?.data;
  const rw = events.find((e) => e.kind === "rewind")?.data;
  const brainBeats = ["spike", "trace", "trust", "blocked"].map((k) => [k, events.some((e) => e.kind === k)]);
  console.log("\n=== SUMMARY ===");
  console.log(JSON.stringify({
    brain: Object.fromEntries(brainBeats),
    trust: events.find((e) => e.kind === "trust")?.data?.score,
    futures: fc && { ok: fc.ok, winner: fc.winner, survivedByMove: fc.survivedByMove, medianMs: fc.medianMs, p95Ms: fc.p95Ms, totalMs: fc.totalMs, mode: fc.mode },
    diff: diff && { files: diff.files?.length, ms: diff.ms, mode: diff.mode },
    kill: kill && { recoveryMs: kill.recoveryMs, decisionsOnDisk: kill.decisionsOnDisk, lost: kill.decisionsLost, mode: kill.mode },
    rewind: rw && { branch: rw.branch, ms: rw.ms, ok: okRewind, mode: rw.mode },
    archil: w.archil,
  }, null, 1));
} finally {
  await shutdown();
}
