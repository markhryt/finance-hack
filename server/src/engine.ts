// Archil beats. p2 replaces these with real Archil calls; this fallback keeps /op usable (ARCHIL=off).
import type { Event, World } from "../../shared/types.ts";

export type Emit = (kind: Event["kind"], data?: Record<string, unknown>) => void;

export interface Engine {
  runFutures(w: World, emit: Emit): Promise<void>;
  showDiff(w: World, emit: Emit): Promise<void>;
  killSandbox(w: World, emit: Emit): Promise<void>;
  rewind(w: World, emit: Emit): Promise<void>;
}

const MOVES = ["Do nothing", "Lie", "Recall", "Brake", "Recall + Brake"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const fallbackEngine: Engine = {
  async runFutures(w, emit) {
    w.phase = "futures";
    emit("futures_start", { total: 20 });
    const ms: number[] = [];
    for (let i = 0; i < 20; i++) {
      await sleep(80);
      const move = MOVES[i % 5];
      const t = 40 + ((i * 37) % 60);
      ms.push(t);
      emit("future_done", { index: i, move, world: Math.floor(i / 5), ms: t, survived: move === "Recall + Brake" || move === "Brake" });
    }
    ms.sort((a, b) => a - b);
    w.archil.lastFuturesMedianMs = ms[10];
    w.archil.lastFuturesP95Ms = ms[18];
    emit("futures_complete", { winner: "Recall + Brake", medianMs: ms[10], p95Ms: ms[18], mode: "fallback" });
  },
  async showDiff(_w, emit) {
    emit("archil_diff", { from: "pre-brake", to: "post-brake", files: [{ path: "world.json", changed: ["bank.brakeOn: false -> true"] }], mode: "fallback" });
  },
  async killSandbox(w, emit) {
    w.archil.sandboxesKilled++;
    emit("archil_kill", { sandboxesKilled: w.archil.sandboxesKilled, decisionsLost: w.archil.decisionsLost, recoveryMs: 120, mode: "fallback" });
  },
  async rewind(w, emit) {
    w.phase = "rewinding";
    emit("rewind", { branch: `rewind-${w.runId}`, fromCheckpoint: `pre-headline-${w.runId}`, mode: "fallback" });
  },
};
