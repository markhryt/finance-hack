// Small helpers shared by every module.
import { HOOK_TIMEOUT_MS } from "./config.ts";

export const logErr = (label: string) => (e: unknown) => console.error(`[server] ${label} failed`, e);

// Run a handler without ever letting an exception (sync or async) take the process down.
export function safe<M>(label: string, fn: (m: M) => Promise<void> | void) {
  return (m: M) => {
    try { const r = fn(m); if (r instanceof Promise) r.catch(logErr(label)); } catch (e) { logErr(label)(e); }
  };
}

// Await an engine hook, but give up after HOOK_TIMEOUT_MS so a slow Archil call can't stall the beat.
export async function soft<T>(label: string, p: Promise<T> | T | undefined, ms = HOOK_TIMEOUT_MS): Promise<T | undefined> {
  if (p === undefined) return undefined;
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      Promise.resolve(p),
      new Promise<undefined>((r) => { timer = setTimeout(() => { console.warn(`[server] ${label} timed out after ${ms}ms, continuing`); r(undefined); }, ms); }),
    ]);
  } catch (e) { logErr(label)(e); return undefined; } finally { clearTimeout(timer); }
}

// Queued beats run one at a time, in the order pressed, so a fast operator never drops a click.
// A beat that is already queued or running is dropped, and clearBeatQueue() (Reset) forgets everything queued and stops waiting for the running beat.
const pending: { name: string; run: () => Promise<void> | void }[] = [];
let running: string | null = null;
let draining = false;
let generation = 0;

async function drain() {
  if (draining) return;
  draining = true;
  const mine = generation;
  while (mine === generation && pending.length) {
    const job = pending.shift()!;
    running = job.name;
    try { await job.run(); } catch (e) { logErr(job.name)(e); }
    if (mine !== generation) return; // cleared while it ran: a newer drain owns the queue now
    running = null;
  }
  if (mine === generation) draining = false;
}

/** Queue a beat. Returns false when a beat with the same name is already queued or running (it is dropped). */
export function enqueueBeat(name: string, run: () => Promise<void> | void): boolean {
  if (running === name || pending.some((j) => j.name === name)) return false;
  pending.push({ name, run });
  void drain();
  return true;
}

export function clearBeatQueue() {
  pending.length = 0;
  running = null;
  draining = false;
  generation++;
}

export function guarded<M>(label: string, fn: (m: M) => Promise<void> | void) {
  return (m: M) => { enqueueBeat(label, () => fn(m)); };
}

export const clean = (s: unknown, max: number) => String(s ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
export const clampWords = (s: string, n: number) => s.split(" ").slice(0, n).join(" ");
