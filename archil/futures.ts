// THE CENTERPIECE: 20 futures = 20 real, parallel Archil serverless execs.
// Each exec boots its own microVM with the bank disk mounted, reads the world
// from futures/<tag>/input.json (written right after the checkpoint), runs one
// move × one scenario with p1's runFast, and writes futures/<tag>/results/NN.json.
// Each tile's ms is Archil's own timing.totalMs for that run. Nothing local.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { World } from "../shared/types.ts";
import type { Emit, FutureCell, FutureDoneData } from "./contract.ts";
import { MOVE_LABELS } from "./contract.ts";
import { cfg, disk, now, ms, stats, log } from "./config.ts";
import { BANK_MOVES, WORLD_SCENARIOS, simSources, toSimWorld, localSim } from "./sim.ts";
import { writeJson } from "./state.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
/** Launch a second identical run if a future isn't back after this long (tail-latency hedge). */
const HEDGE_MS = Number(process.env.ARCHIL_HEDGE_MS ?? 1200);

export function cells(): FutureCell[] {
  const out: FutureCell[] = [];
  WORLD_SCENARIOS.forEach((scenario, world) =>
    BANK_MOVES.forEach((moveId, m) => out.push({ index: world * 5 + m, move: MOVE_LABELS[moveId] ?? moveId, moveId, world, scenario })),
  );
  return out;
}

let uploaded = false;
/** Put runtime/future.ts, the stub and p1's sim on the disk. Idempotent per process. */
export async function uploadRuntime() {
  if (uploaded) return;
  const d = await disk();
  const files = [
    { key: "runtime/future.ts", body: fs.readFileSync(path.join(HERE, "runtime/future.ts"), "utf8") },
    { key: "runtime/sim-stub.ts", body: fs.readFileSync(path.join(HERE, "runtime/sim-stub.ts"), "utf8") },
    ...simSources().map((f) => ({ key: `runtime/sim/${f.name}`, body: f.body })),
  ];
  await Promise.all(files.map((f) => d.putObject(f.key, f.body, "text/plain")));
  uploaded = true;
  log(`runtime uploaded (${files.length} files, sim: ${files.length > 2 ? "p1" : "stub"})`);
}

/** Pick the winner honestly: most worlds survived, then most cash left. */
function pickWinner(done: FutureDoneData[]) {
  const by: Record<string, { label: string; survived: number; cash: number }> = {};
  for (const r of done) {
    const s = (by[r.moveId] ??= { label: r.move, survived: 0, cash: 0 });
    if (r.survived) s.survived++;
    s.cash += r.cashLeftPct;
  }
  const [winnerId, w] = Object.entries(by).sort((a, b) => b[1].survived - a[1].survived || b[1].cash - a[1].cash)[0] ?? ["", { label: "" }];
  return { winnerId, winner: w.label, survivedByMove: Object.fromEntries(Object.values(by).map((v) => [v.label, v.survived])) };
}

export async function runFuturesLive(w: World, emit: Emit, checkpointName: string, tag: string) {
  await uploadRuntime();
  await writeJson(`futures/${tag}/input.json`, await toSimWorld(w));
  const grid = cells();
  emit("futures_start", { total: 20, checkpoint: checkpointName, diskId: cfg.diskId, cells: grid, mode: "live" });

  const d = await disk();
  const t0 = now();
  const done: FutureDoneData[] = [];
  let hedges = 0;

  /** One real Archil run of one future. Throws on failure. */
  const runOnce = async (cmd: string) => {
    const t = now();
    const r: any = await d.exec(cmd);
    if (r.exitCode !== 0) throw new Error((r.stderr || r.stdout || `exit ${r.exitCode}`).trim().slice(-300));
    return { r, out: JSON.parse(r.stdout.trim().split("\n").pop()!), wallMs: ms(t) };
  };

  await Promise.all(
    grid.map(async (c) => {
      const cmd = `node runtime/future.ts ${tag} ${c.index} ${c.moveId} ${c.scenario}`;
      const base = { ...c, resultPath: `futures/${tag}/results/${String(c.index).padStart(2, "0")}.json`, mode: "live" as const };
      const t = now();
      // Hedged request: Archil execs have a long tail (median ~0.4 s, rare runs 2–10 s).
      // If this future isn't back after HEDGE_MS, launch an identical second run and
      // take whichever finishes first. Both are real Archil runs; the tile shows the
      // winner's own Archil timing.
      const attempts: Promise<Awaited<ReturnType<typeof runOnce>> & { hedged: boolean }>[] = [runOnce(cmd).then((x) => ({ ...x, hedged: false }))];
      let race = Promise.any(attempts);
      let hedgedThis = false;
      const hedge = () => {
        if (hedgedThis) return;
        hedgedThis = true;
        hedges++;
        attempts.push(runOnce(cmd).then((x) => ({ ...x, hedged: true })));
        race = Promise.any(attempts);
      };
      const timer = setTimeout(hedge, HEDGE_MS);
      try {
        let res;
        for (;;) {
          const current = race;
          try {
            res = await current;
            break;
          } catch (e) {
            if (current !== race) continue; // a hedge was added meanwhile: wait for it
            if (hedgedThis) throw e; // both runs failed: show the error honestly
            clearTimeout(timer);
            hedge(); // first run failed fast: launch the backup now
          }
        }
        clearTimeout(timer);
        const data: FutureDoneData = {
          ...base,
          ms: Math.round(res.r.timing?.totalMs ?? res.wallMs),
          wallMs: ms(t),
          queueMs: res.r.timing?.queueMs,
          hedged: res.hedged,
          survived: res.out.survived,
          cashLeftPct: res.out.cashLeftPct,
          failedAtTick: res.out.failedAtTick,
        };
        done.push(data);
        emit("future_done", data as unknown as Record<string, unknown>);
      } catch (e) {
        clearTimeout(timer);
        const errs = e instanceof AggregateError ? e.errors.map(String).join(" | ") : String(e);
        const data: FutureDoneData = { ...base, ms: ms(t), wallMs: ms(t), survived: false, cashLeftPct: 0, failedAtTick: null, error: errs.slice(0, 200) };
        emit("future_done", data as unknown as Record<string, unknown>);
        log(`future ${c.index} failed:`, data.error);
      }
    }),
  );
  if (hedges) log(`futures: ${hedges} hedged runs launched for slow execs`);
  return finish(w, emit, done, ms(t0), "live");
}

/** ARCHIL=off: same events, computed locally, clearly marked fallback. */
export async function runFuturesOffline(w: World, emit: Emit) {
  const sim = await localSim();
  const world = await toSimWorld(w);
  const grid = cells();
  emit("futures_start", { total: 20, checkpoint: "offline", diskId: "offline", cells: grid, mode: "fallback" });
  const t0 = now();
  const done: FutureDoneData[] = [];
  for (const c of grid) {
    const t = now();
    const r = sim.runFast(world, c.moveId, c.scenario);
    await new Promise((res) => setTimeout(res, 60)); // let the grid animate
    const data: FutureDoneData = { ...c, ms: ms(t), wallMs: ms(t), survived: !!r.survived, cashLeftPct: Math.round(r.finalCashPct ?? 0), failedAtTick: r.failedAtTick ?? null, resultPath: "", mode: "fallback" };
    done.push(data);
    emit("future_done", data as unknown as Record<string, unknown>);
  }
  return finish(w, emit, done, ms(t0), "fallback");
}

function finish(w: World, emit: Emit, done: FutureDoneData[], totalMs: number, mode: "live" | "fallback") {
  const { median, p95 } = stats(done.map((r) => r.ms));
  const win = pickWinner(done);
  w.archil.lastFuturesMedianMs = median;
  w.archil.lastFuturesP95Ms = p95;
  const data = { ...win, medianMs: median, p95Ms: p95, totalMs, ok: done.length, mode };
  emit("futures_complete", data);
  log(`futures: ${done.length}/20 ok, median ${median} ms, p95 ${p95} ms, total ${totalMs} ms, winner ${win.winner}`);
  return data;
}
