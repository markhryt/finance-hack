// A complete engine with every optional hook; each hook records that it ran by emitting nothing and logging.
import type { Engine } from "../../../../../src/engine.ts";

export const engine: Engine = {
  async init() { console.log("fixture hook: init"); },
  onTick() {},
  onShock() { console.log("fixture hook: onShock"); },
  onDefense(_w, when) { console.log(`fixture hook: onDefense ${when}`); },
  onReset() { console.log("fixture hook: onReset"); },
  async runFutures(_w, emit) { emit("futures_complete", { mode: "live", marker: "hooks-engine" }); },
  async showDiff() {}, async killSandbox() {}, async rewind() {},
};
