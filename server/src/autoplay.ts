// Server-side auto-play: runs the 3-minute script hands-free (or as a safety net) by firing the same operator beats a person would.
// Start resets the world first, each step waits for its beat's acknowledgement (done or failed) and then pauses, and a stop (or a Reset by anyone else) ends it at once.
// Operators are told through the ordinary beat acknowledgement for the name "autoplay" (what phone/op.html keys on):
// running when a run starts (and again if a start arrives while running), done when it finishes or is stopped, failed (with the error) if it aborted on an error.
// Acks go to operator clients only.
import type { OpMsg } from "../../shared/types.ts";
import { BACKUP_HEADLINE, LADDER_ON } from "./config.ts";
import { ackOps, handleOp, onBeatAck, onBeatDropped } from "./beats.ts";

/**
 * Every pause, in milliseconds, taken AFTER the named step has been acknowledged. Tune these in rehearsal.
 * Source: START-HERE.md section 11 (the 3-minute script). The stand-in futures run in about 5 s against 35 s in the script
 * (docs/research/round7-findings/FINDINGS.md), so the futures pause tops the beat up to the script's time.
 * Total: 155 s of pauses plus the beats themselves is about 3 minutes. This is the table for LADDER=off; with the ladder on, LADDER_PACING replaces three of these.
 */
export const PACING = {
  afterReset: 35_000, // hook 15 s + join 20 s: the street fills with named agents
  afterShock: 25_000, // attack 25 s, then Patient Zero + Trust card
  afterFutures: 30_000, // script 35 s minus about 5 s of stand-in futures
  afterBlocked: 5_000, // the BLOCKED stamp slams
  afterDefense: 10_000, // Recall wave + Brake gate
  afterDiff: 15_000, // Archil diff panel (save + diff is 25 s together)
  afterKill: 15_000, // kill the bodyguard
  afterRewind: 20_000, // Lights Out holds before auto-play ends
} as const satisfies Record<string, number>;
export type PauseName = keyof typeof PACING;

/**
 * The graded-response table (LADDER on, the default): the three pauses that shape the ladder, in milliseconds. Every other pause keeps its PACING value.
 * Target: the Recall lands about 28 s after the Headline and must land by about 35 s, or the line is already empty and the Recall wave has nothing to calm.
 */
export const LADDER_PACING = {
  afterShock: 12_000, // the ladder's first steps (pace, notice) play out while the crowd builds
  afterFutures: 10_000, // the futures run themselves in about 5 s, so this is the wait after they finish
  afterBlocked: 4_000, // the BLOCKED stamp, then straight on to the Recall
} as const satisfies Partial<Record<PauseName, number>>;

/** LADDER=off (config.ts, the one switch for the whole ladder) keeps today's long pauses, PACING. */
const tableMs = (name: PauseName, ladder: boolean): number => (ladder ? (LADDER_PACING as Partial<Record<PauseName, number>>)[name] : undefined) ?? PACING[name];

/** How long to wait for one beat's acknowledgement before moving on (a beat that is dropped as a duplicate is not waited for at all). */
export const ACK_TIMEOUT_MS = 60_000;

// Overrides, read on every use so a rehearsal can change them without code:
//   AUTOPLAY_SPEED=2            every pause runs twice as fast (0.5 = half speed); the ack timeout is not scaled
//   AUTOPLAY_PAUSE_AFTER_SHOCK_MS=40000   one pause, in ms (wins over AUTOPLAY_SPEED and over both tables); name is the PACING key in UPPER_SNAKE
//   AUTOPLAY_ACK_TIMEOUT_MS=5000
const num = (v: string | undefined): number | undefined => {
  if (v === undefined || v.trim() === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};
const envName = (k: string) => `AUTOPLAY_PAUSE_${k.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase()}_MS`;

export function pauseMs(name: PauseName, ladder = LADDER_ON): number {
  const own = num(process.env[envName(name)]);
  if (own !== undefined && own >= 0) return own;
  const speed = num(process.env.AUTOPLAY_SPEED);
  return Math.round(tableMs(name, ladder) / (speed !== undefined && speed > 0 ? speed : 1));
}
export function ackTimeoutMs(): number {
  const n = num(process.env.AUTOPLAY_ACK_TIMEOUT_MS);
  return n !== undefined && n > 0 ? n : ACK_TIMEOUT_MS;
}

/** The script, in order. `pause` is the PACING entry taken after the beat is acknowledged. */
export const SEQUENCE: readonly { beat: OpMsg; pause: PauseName }[] = [
  { beat: { t: "reset" }, pause: "afterReset" },
  { beat: { t: "shock", text: BACKUP_HEADLINE }, pause: "afterShock" },
  { beat: { t: "run_futures" }, pause: "afterFutures" },
  { beat: { t: "trigger_blocked" }, pause: "afterBlocked" },
  { beat: { t: "apply_defense" }, pause: "afterDefense" },
  { beat: { t: "show_diff" }, pause: "afterDiff" },
  { beat: { t: "kill_sandbox" }, pause: "afterKill" },
  { beat: { t: "rewind", safetyOn: false }, pause: "afterRewind" },
];

let current: AbortController | null = null;
let startedAt = 0;
let ownReset = false; // true only while auto-play itself dispatches its Reset

export const autoplayRunning = () => current !== null;

/** Stop at any time. Safe to call when nothing runs. Clears every timer and listener the run holds. */
const ackAutoplay = (status: "running" | "done" | "failed", error?: string) =>
  ackOps({ t: "beat", name: "autoplay", status, ...(status === "running" ? {} : { ms: Date.now() - startedAt }), ...(error !== undefined ? { error } : {}) });

export function stopAutoplay(why = "stop requested") {
  if (!current) return;
  const c = current;
  current = null;
  console.log(`[server] autoplay stopped: ${why}`);
  c.abort();
  ackAutoplay("done");
}

const sleep = (ms: number, signal: AbortSignal) => new Promise<void>((resolve) => {
  if (signal.aborted) return resolve();
  const timer = setTimeout(done, ms);
  function done() { clearTimeout(timer); signal.removeEventListener("abort", done); resolve(); }
  signal.addEventListener("abort", done, { once: true });
});

/** Resolves with the beat's final status, "dropped" (the same beat was already queued or running), "timeout", or "aborted". */
function waitForAck(name: OpMsg["t"], signal: AbortSignal, ms: number) {
  type Result = "done" | "failed" | "dropped" | "timeout" | "aborted";
  return new Promise<Result>((resolve) => {
    if (signal.aborted) return resolve("aborted");
    let offAck = () => {}, offDropped = () => {};
    const timer = setTimeout(() => finish("timeout"), ms);
    function finish(r: Result) {
      clearTimeout(timer); offAck(); offDropped(); signal.removeEventListener("abort", onAbort); resolve(r);
    }
    function onAbort() { finish("aborted"); }
    offAck = onBeatAck((m) => { if (m.name === name && (m.status === "done" || m.status === "failed")) finish(m.status); });
    offDropped = onBeatDropped((n) => { if (n === name) finish("dropped"); });
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

async function play(ctl: AbortController) {
  const { signal } = ctl;
  for (const [i, step] of SEQUENCE.entries()) {
    if (signal.aborted) return;
    const name = step.beat.t;
    const acked = waitForAck(name, signal, ackTimeoutMs()); // listen before firing: the ack may come at once
    if (name === "reset") ownReset = true;
    try { handleOp(step.beat); } finally { ownReset = false; }
    const result = await acked;
    if (result === "aborted") return;
    if (result !== "done") console.warn(`[server] autoplay step ${i + 1}/${SEQUENCE.length} ${name}: ${result}, carrying on`);
    else console.log(`[server] autoplay step ${i + 1}/${SEQUENCE.length} ${name} done`);
    await sleep(pauseMs(step.pause), signal);
  }
  if (current === ctl) { current = null; ctl.abort(); console.log("[server] autoplay finished"); ackAutoplay("done"); }
}

export function startAutoplay() {
  if (current) { console.log("[server] autoplay already running, start ignored"); ackAutoplay("running"); return; } // re-ack: a page that joined mid-run learns it is ON
  const ctl = new AbortController();
  current = ctl;
  startedAt = Date.now();
  // Someone else resetting the world ends the run (our own Reset is dispatched with ownReset set). Subscribed per run: beats.ts and this file import each other.
  const off = onBeatAck((m) => { if (m.name === "reset" && m.status === "running" && !ownReset) stopAutoplay("the world was reset"); });
  ctl.signal.addEventListener("abort", off, { once: true });
  console.log("[server] autoplay started: resetting the world first");
  ackAutoplay("running");
  play(ctl).catch((e) => {
    console.error("[server] autoplay failed", e);
    const mine = current === ctl;
    if (mine) current = null;
    ctl.abort();
    if (mine) ackAutoplay("failed", e instanceof Error ? e.message : String(e));
  });
}

export function handleAutoplay(m: Extract<OpMsg, { t: "autoplay" }>) {
  if (m.on) startAutoplay(); else stopAutoplay();
}
