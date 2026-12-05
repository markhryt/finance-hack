// The graded response ("the ladder"), steps 1 to 3, in plain code: no LLM, no network, no Archil. After a Headline, RUN's own
// spike, trace and trust events each move the bank one rung, using only inputs the sim already accepts:
//   1 pace      RUN's spike (detected: true)        brake on, half payout speed, nobody refused
//   2 notice    RUN's Patient Zero trace            an honest Bank message
//   3 liquidity RUN's Trust Score, not PLAUSIBLE    borrow against assets, then again when cash runs low
// The state is the extra `world.ladder` field (absent before step 1). It rides state messages and the Archil disk like the sim's
// other extra fields, so shared/types.ts is unchanged. Each step also goes out once as an event of kind "ladder".
// Steps 4 and 5 (recall, release) add their own entries to the same field; ids are LadderId.
import type { World } from "../../shared/types.ts";
import type { StepInput } from "../../sim/index.ts";
import { LADDER_ON } from "./config.ts";
import { sim } from "./load.ts";
import { emit, onEmit, state } from "./state.ts";
import { onHeadline } from "./derive.ts";

export type LadderId = "pace" | "notice" | "liquidity" | "recall" | "release";
export interface LadderStep { level: number; id: LadderId; title: string; detail: string; msSinceHeadline: number; cashAdded?: number }
export interface LadderState { level: number; borrowed: number; steps: LadderStep[] }

export const TRANCHE = 150_000; // per borrow
export const MAX_TRANCHES = 3;
export const REBORROW_BELOW = 0.55; // of starting cash
// Tests shorten the 15 s pace through the environment.
const envReborrow = Number(process.env.LADDER_REBORROW_MS);
export const REBORROW_EVERY_MS = Number.isFinite(envReborrow) && envReborrow >= 1 ? envReborrow : 15_000;
export const HONEST_NOTICE = "We see the rumor. No source confirms it. Deposits are insured up to $250k.";

/** The ladder on a world, if step 1 has fired. */
export const ladderOf = (w: World): LadderState | undefined => (w as World & { ladder?: LadderState }).ladder;
const setLadder = (w: World, l: LadderState | undefined) => {
  if (l) (w as World & { ladder?: LadderState }).ladder = l; else delete (w as World & { ladder?: LadderState }).ladder;
};

// Per incident bookkeeping that is not part of the world: when the Headline landed and the borrowing pace.
interface Incident { headlineAt: number; lastBorrowAt: number; tranches: number }
const incidents = new WeakMap<World, Incident>();

/** A Headline just landed in `w` (Shock, or Rewind's replay): clear any ladder and start the clock for msSinceHeadline. */
export function startIncident(w: World, now = Date.now()) {
  setLadder(w, undefined);
  incidents.set(w, { headlineAt: now, lastBorrowAt: 0, tranches: 0 });
}

const k = (n: number) => `$${Math.round(n / 1000)}k`;

// Sims without applyInput (the server's stand-in) cannot be steered: the ladder then does nothing, as if it were off.
type Steerable = { applyInput?: (w: World, input: StepInput) => void };
export const apply = (w: World, input: StepInput): boolean => {
  const fn = (sim as Steerable).applyInput;
  if (!fn) return false;
  fn.call(sim, w, input);
  return true;
};

/** The live incident, or null when nothing may fire: ladder off, no Headline live, RUN off, or the bank already failed. */
export function liveIncident(): { w: World; inc: Incident } | null {
  const w = state.world;
  const inc = incidents.get(w);
  if (!LADDER_ON || !inc || !state.preHeadline || !w.safety || w.bank.failed || w.phase === "dead") return null;
  return { w, inc };
}

export function addStep(w: World, inc: Incident, step: Omit<LadderStep, "msSinceHeadline">, borrowed = ladderOf(w)?.borrowed ?? 0) {
  const full: LadderStep = { ...step, msSinceHeadline: Date.now() - inc.headlineAt };
  setLadder(w, { level: full.level, borrowed, steps: [...(ladderOf(w)?.steps ?? []), full] });
  emit("ladder", { ...full });
}

/** Borrow one tranche, never taking cash above starting cash. Returns what actually came in. */
function borrow(w: World, inc: Incident): number {
  const room = Math.max(0, w.bank.startCash - w.bank.cash);
  const amount = Math.floor(Math.min(TRANCHE, room));
  if (amount <= 0) return 0;
  const before = w.bank.cash;
  if (!apply(w, { kind: "borrow_fed", amount })) return 0;
  const added = Math.max(0, w.bank.cash - before);
  if (added > 0) { inc.tranches++; inc.lastBorrowAt = Date.now(); }
  return added;
}

function onRunEvent(kind: string, data: Record<string, unknown>) {
  if (kind !== "spike" && kind !== "trace" && kind !== "trust") return;
  // The server's own spike (Shock, Rewind) has no `detected`: only RUN's does.
  if (kind === "spike" && data.detected !== true) return;
  const live = liveIncident();
  if (!live) return;
  const { w, inc } = live;
  const level = ladderOf(w)?.level ?? 0;

  if (kind === "spike" && level === 0) {
    if (!apply(w, { kind: "brake", on: true })) return;
    emit("brake", { on: w.bank.brakeOn });
    addStep(w, inc, { level: 1, id: "pace", title: "Pace the line", detail: "Payouts paced. Everyone is still paid, in order." });
  } else if (kind === "trace" && level === 1) {
    if (!apply(w, { kind: "message", text: HONEST_NOTICE, honest: true })) return;
    addStep(w, inc, { level: 2, id: "notice", title: "Honest notice", detail: "No source confirms the rumor. Deposits are insured up to $250k." });
  } else if (kind === "trust" && level === 2 && typeof data.verdict === "string" && data.verdict !== "PLAUSIBLE") {
    const cashAdded = borrow(w, inc);
    inc.lastBorrowAt = Date.now(); // the 15 s pace starts here even when nothing was needed
    addStep(w, inc, { level: 3, id: "liquidity", title: "Bring in cash", detail: `Borrowed ${k(cashAdded)} against assets.`, cashAdded }, cashAdded);
  }
}

/** Every server tick: borrow again when cash has dropped below 55% of starting cash (once per 15 s, three tranches in all). */
export function ladderTick() {
  const live = liveIncident();
  if (!live) return;
  const { w, inc } = live;
  const l = ladderOf(w);
  if (!l || l.level < 3 || inc.tranches >= MAX_TRANCHES) return;
  if (w.bank.cash >= REBORROW_BELOW * w.bank.startCash || Date.now() - inc.lastBorrowAt < REBORROW_EVERY_MS) return;
  const added = borrow(w, inc);
  if (added <= 0) return;
  // Not a new step: the Bring in cash step keeps one entry, with the running total.
  const steps = l.steps.map((s) => (s.id === "liquidity" ? { ...s, cashAdded: (s.cashAdded ?? 0) + added, detail: `Borrowed ${k(l.borrowed + added)} against assets.` } : s));
  setLadder(w, { ...l, borrowed: l.borrowed + added, steps });
}

onHeadline((h) => startIncident(h.world));
onEmit(onRunEvent);
