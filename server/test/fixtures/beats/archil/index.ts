// Fixture engine for the beat tests. Every hook reports itself with a "probe" event so tests can see order and overlap.
// BEATS_GATE=throw: the gate emits "blocked" and then throws. BEATS_HANG_KILL=1: killSandbox never settles. BEATS_INIT_DELAY=ms: init reports itself after that long.
// BEATS_ENGINE: ok (default) | slow (hooks take BEATS_DELAY ms, default 300) | throw (runFutures throws) | hang (runFutures never settles).
import type { Engine } from "../../../../src/engine.ts";

const MODE = process.env.BEATS_ENGINE ?? "ok";
const DELAY = MODE === "slow" ? Number(process.env.BEATS_DELAY ?? 300) : 40;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const engine: Engine = {
  async init(w, emit) {
    const seed = w.seed;
    if (process.env.BEATS_INIT_DELAY) await sleep(Number(process.env.BEATS_INIT_DELAY));
    emit?.("probe", { hook: "init", seed });
  },
  async onShock() { if (MODE === "slow") await sleep(DELAY); },
  async onDefense() { if (MODE === "slow") await sleep(DELAY); },
  gate(w, message, emit) {
    emit?.("blocked", { claim: message, reason: "fixture gate", rewrite: "FIXTURE REWRITE", blocked: true, rule: "overpromise" });
    if (process.env.BEATS_GATE === "throw") throw new Error("gate failed after blocking");
    return { blocked: true, claim: message, reason: "fixture gate", rewrite: "FIXTURE REWRITE" };
  },
  async runFutures(w, emit) {
    emit("probe", { beat: "run_futures", at: "start" });
    if (MODE === "throw") throw new Error("boom from runFutures");
    if (MODE === "hang") await new Promise(() => {});
    await sleep(DELAY);
    w.bank.message = "STALE: written by an in-flight run_futures";
    emit("probe", { beat: "run_futures", at: "end" });
  },
  async showDiff(_w, emit) { emit("probe", { beat: "show_diff", at: "start" }); await sleep(DELAY / 4); emit("probe", { beat: "show_diff", at: "end" }); },
  async killSandbox(w, emit) { w.archil.sandboxesKilled++; emit("probe", { beat: "kill_sandbox", at: "start" }); if (process.env.BEATS_HANG_KILL) await new Promise(() => {}); await sleep(DELAY); emit("probe", { beat: "kill_sandbox", at: "end" }); },
  async rewind(_w, emit) { emit("probe", { beat: "rewind", at: "start" }); await sleep(MODE === "slow" ? DELAY : 0); },
};
