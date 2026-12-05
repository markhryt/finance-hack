// Access to p1's sim from the engine process (for uploading it to the disk,
// converting the server's World to the sim's WorldState, and ARCHIL=off).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { cfg, log } from "./config.ts";
import * as stub from "./runtime/sim-stub.ts";

export const BANK_MOVES = ["do_nothing", "raise_rate", "brake_only", "recall_brake", "lie_guaranteed"];
export const WORLD_SCENARIOS = ["rumor_fades", "rumor_worse", "second_headline", "fed_slow"];

let simP: Promise<any> | null = null;
/** p1's sim module if cfg.simDir has it, else the stub. */
export function localSim(): Promise<any> {
  if (!simP) {
    const entry = path.join(cfg.simDir, "index.ts");
    simP = fs.existsSync(entry)
      ? import(pathToFileURL(entry).href).catch((e) => {
          log("p1 sim failed to load, using stub:", String(e).slice(0, 200));
          return stub;
        })
      : Promise.resolve(stub);
  }
  return simP;
}

/** Source files to upload as runtime/sim/ (p1's sim, minus tests and the CLI runner). */
export function simSources(): Array<{ name: string; body: string }> {
  if (!fs.existsSync(path.join(cfg.simDir, "index.ts"))) return [];
  return fs
    .readdirSync(cfg.simDir)
    .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts") && f !== "runner.ts")
    .map((f) => ({ name: f, body: fs.readFileSync(path.join(cfg.simDir, f), "utf8") }));
}

/**
 * The server's World (shared/types.ts) is a subset of p1's WorldState. Fill
 * the missing fields from p1's newWorld() so runFast gets a complete state.
 */
export async function toSimWorld(w: any): Promise<any> {
  const sim = await localSim();
  if (!sim.newWorld) return w;
  const base = sim.newWorld(w.seed ?? 42, w.runId ?? "run-1");
  return { ...base, ...w, bank: { ...base.bank, ...w.bank }, rumor: w.rumor ?? base.rumor ?? null };
}
