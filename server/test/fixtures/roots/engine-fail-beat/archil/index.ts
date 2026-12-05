// runFutures throws synchronously, showDiff rejects, killSandbox emits then throws; rewind works.
import type { Engine } from "../../../../../src/engine.ts";

export const engine: Engine = {
  runFutures() { throw new Error("injected runFutures failure"); },
  async showDiff() { throw new Error("injected showDiff failure"); },
  async killSandbox(_w, emit) { emit("archil_kill", { mode: "live", marker: "before-throw" }); throw new Error("injected killSandbox failure"); },
  async rewind(_w, emit) { emit("rewind", { mode: "live", marker: "rewind-ok" }); },
};
