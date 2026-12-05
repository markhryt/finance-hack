// Archil beats. p2 replaces these with real Archil calls; this fallback keeps /op usable (ARCHIL=off).
import type { Event, World } from "../../shared/types.ts";

export type Emit = (kind: Event["kind"], data?: Record<string, unknown>) => void;

export interface Engine {
  // Called before the first headline of an incident lands (take the pre-headline checkpoint here).
  onShock?(w: World): Promise<void> | void;
  // Called around sim.applyDefense ("pre" = before the brake, "post" = after), for the pre-brake/post-brake checkpoints.
  onDefense?(w: World, when: "pre" | "post"): Promise<void> | void;
  runFutures(w: World, emit: Emit): Promise<void>;
  showDiff(w: World, emit: Emit): Promise<void>;
  killSandbox(w: World, emit: Emit): Promise<void>;
  // May return the World loaded from the Archil branch; return nothing to use the server's in-memory snapshot.
  rewind(w: World, emit: Emit): Promise<World | void>;
}

const MOVES = ["Do nothing", "Lie", "Recall", "Brake", "Recall + Brake"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const fallbackEngine: Engine = {
  async runFutures(w, emit) {
    w.phase = "futures";
    emit("futures_start", { total: 20, mode: "fallback" });
    const ms: number[] = [];
    for (let i = 0; i < 20; i++) {
      await sleep(80);
      const move = MOVES[i % 5];
      const t = 40 + ((i * 37) % 60);
      ms.push(t);
      emit("future_done", { index: i, move, world: Math.floor(i / 5), ms: t, survived: move === "Recall + Brake" || move === "Brake", mode: "fallback" });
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
