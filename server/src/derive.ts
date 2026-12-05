// Payload builders for the events the server emits itself, plus the Headline listener list. Owned next by #7 (edits only the builders and listeners).
// Every payload is a superset of what the screen already read: fields are only ever added (field names: archil/CONTRACT.md sections 3 and 3b).
import type { BlockedData, Depositor, PostData, RecallData, SpikeEventData, TraceData, TrustData, World } from "../../shared/types.ts";
import { patientZero, trustScore } from "../../agent/index.ts";
import { FALSE_CLAIM } from "./config.ts";
import { engine } from "./load.ts";
import { fallbackEngine } from "./engine.ts";
import { emit, state } from "./state.ts";

export type HeadlineListener = (h: { text: string; poster: string; world: World }) => void;
const listeners: HeadlineListener[] = [];
// shock() calls every listener once a Headline has landed in the world.
export const onHeadline = (fn: HeadlineListener) => { listeners.push(fn); };
export const fireHeadline = (h: Parameters<HeadlineListener>[0]) => { for (const fn of listeners) fn(h); };

// Worded so the sim counts it as honest (it looks for "insured up to"): a message it does not recognise cancels the calming from step 2.
export const HONEST_REWRITE = "Verified: deposits are insured up to $250,000.";

export const postPayload = (w: World, text: string, poster: string) => ({
  id: w.posts.at(-1)?.id, text, poster,
  isJudge: w.depositors.some((d) => d.isJudge && d.name === poster),
}) satisfies PostData;
// Share of the bank's starting cash that has already left (0..1).
export const spikePayload = (w: World) => ({
  phase: w.phase,
  withdrawalRatio: w.bank.startCash > 0 ? Math.round(Math.min(1, Math.max(0, 1 - w.bank.cash / w.bank.startCash)) * 1000) / 1000 : 0,
}) satisfies SpikeEventData;
export const recallPayload = (w: World) => {
  const passHolders = w.depositors.filter((d) => d.hasPass).length;
  return { passHolders, count: passHolders } satisfies RecallData;
};
export const blockedPayload = () => ({
  claim: FALSE_CLAIM, reason: "Not verified. Insurance limit is $250,000.",
  draft: FALSE_CLAIM, rewritten: HONEST_REWRITE,
}) satisfies BlockedData;
export const withdrawalPayload = (d: Pick<Depositor, "id" | "name">, amount: number) => ({ id: d.id, name: d.name, amount });

// Patient Zero and the Trust Card after a Headline. The real engine's brain (archil/index.ts withBrain) already emits
// spike -> trace -> trust itself, so this listener only runs for the built-in stand-in engine and never duplicates it.
// The analysis is agent/index.ts's pure patientZero() and trustScore(): nothing is re-implemented here.
const envMs = (name: string, dflt: number) => { const n = Number(process.env[name]); return Number.isFinite(n) && n >= 0 && process.env[name] ? n : dflt; };
export const PATIENT_ZERO_DELAY_MS = envMs("PATIENT_ZERO_DELAY_MS", 3000); // after the Headline lands: panic has had time to spread
export const TRUST_DELAY_MS = envMs("TRUST_DELAY_MS", 1500); // after Patient Zero, so the screen can play each beat
const RETRY_MS = 1000;
const MAX_RETRIES = 4;
const handled = new WeakSet<World>(); // one Patient Zero and Trust Card per world (incident)

onHeadline((h) => {
  if (engine !== fallbackEngine || !h.world.safety || handled.has(h.world)) return;
  handled.add(h.world);
  // Reset and Rewind replace state.world; a timer whose world is no longer the live one does nothing.
  const live = () => state.world === h.world;
  const later = (ms: number, fn: () => void) => { setTimeout(() => { if (live()) fn(); }, ms).unref(); };

  const trust = (zero: TraceData) => later(TRUST_DELAY_MS, () => {
    const post = h.world.posts.find((p) => p.id === zero.postId);
    if (post) emit("trust", { ...trustScore(post, h.world) } satisfies TrustData);
  });
  const trace = (retries: number) => {
    const zero = patientZero(h.world); // null until somebody panicking has read a post
    if (zero) { emit("trace", { ...zero } satisfies TraceData); trust(zero); }
    else if (retries > 0) later(RETRY_MS, () => trace(retries - 1));
  };
  later(PATIENT_ZERO_DELAY_MS, () => trace(MAX_RETRIES));
});
