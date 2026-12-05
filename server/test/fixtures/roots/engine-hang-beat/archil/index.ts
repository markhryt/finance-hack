// runFutures hangs after announcing itself, then (too late) emits a straggler. The other beats work and say mode:"live".
import type { Engine } from "../../../../../src/engine.ts";

export const engine: Engine = {
  async runFutures(_w, emit) {
    emit("futures_start", { total: 20, mode: "live", marker: "hung-beat-start" });
    setTimeout(() => emit("futures_complete", { mode: "live", marker: "late" }), 900);
    await new Promise(() => {});
  },
  async showDiff(_w, emit) { emit("archil_diff", { mode: "live", marker: "diff-after-hang" }); },
  async killSandbox(_w, emit) { emit("archil_kill", { mode: "live" }); },
  async rewind(_w, emit) { emit("rewind", { mode: "live" }); },
};
