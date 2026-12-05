// Fixture Archil engine for tests: the four beats with CONTRACT.md section 3 shaped events, no network, no Archil.
// Every event carries mode:"fallback", and every millisecond is invented: events are flagged simulated:true.
import type { Engine } from "../../../src/engine.ts";

const MOVES = [
  { move: "Do nothing", moveId: "do_nothing" },
  { move: "Raise rate", moveId: "raise_rate" },
  { move: "Brake", moveId: "brake_only" },
  { move: "Recall + Brake", moveId: "recall_brake" },
  { move: "Lie", moveId: "lie_guaranteed" },
];
const SCENARIOS = ["rumor_fades", "rumor_worse", "second_headline", "fed_slow"];
const MODE = "fallback";

// Same answer every call: Recall + Brake survives all four worlds, Lie none, Brake only the mildest.
const survives = (moveId: string, world: number) => moveId === "recall_brake" || (moveId === "brake_only" && world === 0);
// Invented, varied, and clearly fake: 120..359 ms.
const fakeMs = (index: number) => 120 + ((index * 97) % 240);

export const engine: Engine = {
  async runFutures(w, emit) {
    const cells = Array.from({ length: 20 }, (_, index) => {
      const world = Math.floor(index / 5);
      return { index, ...MOVES[index % 5]!, world, scenario: SCENARIOS[world]! };
    });
    w.phase = "futures";
    emit("futures_start", { total: 20, cells, mode: MODE, simulated: true });
    // They finish in order of (fake) time, not by index.
    const done = cells.map((c) => ({ c, ms: fakeMs(c.index) })).sort((a, b) => a.ms - b.ms || a.c.index - b.c.index);
    const survivedByMove: Record<string, number> = {};
    for (const { c, ms } of done) {
      const survived = survives(c.moveId, c.world);
      survivedByMove[c.move] = (survivedByMove[c.move] ?? 0) + (survived ? 1 : 0);
      emit("future_done", { ...c, ms, wallMs: ms + 25, survived, cashLeftPct: survived ? 60 : 0, failedAtTick: survived ? null : 10 + c.index, mode: MODE, simulated: true });
    }
    const sorted = done.map((d) => d.ms);
    emit("futures_complete", { winner: "Recall + Brake", winnerId: "recall_brake", survivedByMove, medianMs: sorted[10], p95Ms: sorted[18], totalMs: sorted.at(-1), ok: 20, mode: MODE, simulated: true });
  },
  async showDiff(_w, emit) {
    emit("archil_diff", {
      diskId: "fixture", branch: "main", from: "pre-brake-fixture", to: "post-brake-fixture", ms: 345, mode: MODE, simulated: true,
      files: [{ path: "bank/world.json", change: "modified", lines: ["bank.brakeOn: false → true"] }],
    });
  },
  async killSandbox(w, emit) {
    w.archil.sandboxesKilled++;
    // No decisionsLost: nothing was counted on a disk, so the stand-in must not claim "0 lost".
    emit("archil_kill", { killedSandbox: "fixture-1", newSandbox: "fixture-2", recoveryMs: 475, sandboxesKilled: w.archil.sandboxesKilled, mode: MODE, simulated: true });
  },
  async rewind(w, emit) {
    w.phase = "rewinding";
    emit("rewind", { diskId: "fixture", branch: `rewind-${w.runId}`, fromCheckpoint: `pre-headline-${w.runId}`, ms: 275, mode: MODE, simulated: true });
  },
};
