// Archil beats. p2 replaces these with real Archil calls; this fallback keeps /op usable (ARCHIL=off).
import type { Event, World } from "../../shared/types.ts";

export type Emit = (kind: Event["kind"], data?: Record<string, unknown>) => void;

export interface GateResult { blocked: boolean; claim: string; rule?: string; reason: string; rewrite: string }

export interface Engine {
  // Optional hooks, all called as `engine.x?.()` (contract: archil/CONTRACT.md).
  init?(w: World, emit?: Emit): Promise<void>; // once at start and after reset; must not throw. With emit, the RUN brain sends spike/trace/trust itself
  // Honesty gate for the false claim: emits "blocked" itself when it blocks and returns what the bank says instead.
  gate?(w: World, message: string, emit?: Emit): GateResult | Promise<GateResult>;
  onTick?(w: World): void; // every server tick; must return immediately
  // Before the first headline of an incident lands: take the pre-headline checkpoint.
  onShock?(w: World, headline?: { text: string; poster: string }): Promise<void> | void;
  // Around sim.applyDefense ("pre" = before the brake, "post" = after): the pre-brake/post-brake checkpoints.
  onDefense?(w: World, when: "pre" | "post", decision?: { move: string; reason?: string }): Promise<void> | void;
  onReset?(w: World): void; // after the world is replaced by a reset
  runFutures(w: World, emit: Emit): Promise<void>;
  showDiff(w: World, emit: Emit): Promise<void>;
  killSandbox(w: World, emit: Emit): Promise<void>;
  // May return the World read back from the Archil rewind branch; return nothing to use the in-memory snapshot.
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
      emit("future_done", { index: i, move, world: Math.floor(i / 5), ms: t, survived: move === "Recall + Brake" || move === "Brake", mode: "fallback", simulated: true });
    }
    ms.sort((a, b) => a - b);
    // Deliberately NOT written to w.archil.lastFutures*: these ms are invented, so they must never reach the HUD badge.
    emit("futures_complete", { winner: "Recall + Brake", medianMs: ms[10], p95Ms: ms[18], mode: "fallback", simulated: true });
  },
  async showDiff(_w, emit) {
    emit("archil_diff", { from: "pre-brake", to: "post-brake", files: [{ path: "world.json", changed: ["bank.brakeOn: false -> true"] }], mode: "fallback" });
  },
  async killSandbox(w, emit) {
    w.archil.sandboxesKilled++;
    emit("archil_kill", { sandboxesKilled: w.archil.sandboxesKilled, decisionsLost: w.archil.decisionsLost, recoveryMs: 120, mode: "fallback", simulated: true });
  },
  async rewind(w, emit) {
    w.phase = "rewinding";
    emit("rewind", { branch: `rewind-${w.runId}`, fromCheckpoint: `pre-headline-${w.runId}`, mode: "fallback" });
  },
};
