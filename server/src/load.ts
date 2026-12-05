// Loads the sim and the Archil engine. Owned next by #4.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { FIXTURE_ROOT, ROOT } from "./config.ts";
import { stubSim, type Sim } from "./sim-stub.ts";
import { fallbackEngine, type Engine } from "./engine.ts";

// Prefer p1's sim/ and p2's archil/ when they exist; otherwise run on local stand-ins.
// With RUN_FIXTURE_ROOT set, the same two files are read from that folder instead and the real ones are never imported.
const MODULE_ROOT = FIXTURE_ROOT || ROOT;

export async function load<T>(rel: string, pick: (m: any) => T | undefined, fallback: T, label: string): Promise<T> {
  const file = path.join(MODULE_ROOT, rel);
  if (!fs.existsSync(file)) { console.log(`[server] ${label}: using stand-in (${rel} not found)`); return fallback; }
  try {
    const found = pick(await import(pathToFileURL(file).href));
    if (found) { console.log(`[server] ${label}: loaded ${FIXTURE_ROOT ? "fixture " : ""}${rel}`); return found; }
    console.error(`[server] ${label}: ${rel} has no usable export, using stand-in`);
  } catch (e) { console.error(`[server] ${label}: failed to load ${rel}, using stand-in`, e); }
  return fallback;
}

export const sim = await load<Sim>("sim/index.ts", (m) => (m.newWorld ? m : m.sim), stubSim, "sim");
// ARCHIL=off is handled inside archil/index.ts (same beats run locally, every event marked mode:"fallback").
export const engine: Engine = await load<Engine>("archil/index.ts", (m) => m.engine ?? m.default, fallbackEngine, "archil");
export const engineMode = engine === fallbackEngine ? "fallback" : "live";
