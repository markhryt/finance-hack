// The graded response's last two rungs (steps 1 to 3 are in ladder.ts, which owns world.ladder and the guards):
//   4 recall    the defense beat's Verified Recall records itself (called from beats.ts, the beat itself is unchanged)
//   5 release   the line has been empty for 8 ticks and the Headline is no longer live: the Brake comes off
import type { World } from "../../shared/types.ts";
import { addStep, apply, ladderOf, liveIncident } from "./ladder.ts";
import { emit } from "./state.ts";

export const QUIET_TICKS = 8; // consecutive ticks with nobody queued (2 s on stage)

const hasStep = (w: World, id: string) => ladderOf(w)?.steps.some((s) => s.id === id) ?? false;
// Sim fields the shared World type does not declare.
const rumorLive = (w: World) => (w as World & { rumor?: { active?: boolean } | null }).rumor?.active === true;

/** Step 4. Only once the ladder is under way (step 1 has fired), so the steps stay in order, and at most once per incident. */
export function recordRecall(w: World) {
  const live = liveIncident();
  if (!live || live.w !== w || (ladderOf(w)?.level ?? 0) < 1 || hasStep(w, "recall") || hasStep(w, "release")) return;
  const holders = w.depositors.filter((d) => d.hasPass).length;
  addStep(w, live.inc, { level: 4, id: "recall", title: "Verified Recall", detail: `Verified correction sent to ${holders} Pass holders.` });
}

const quiet = new WeakMap<World, number>(); // per world, so Reset and Rewind start from zero

/** Every server tick. Step 5: payouts back to normal speed once the line has stayed empty and the Headline is no longer live. */
export function releaseTick() {
  const live = liveIncident(); // nothing under LADDER=off, with RUN off, after the bank failed, or with no Headline live
  if (!live) return;
  const { w } = live;
  if (!ladderOf(w) || hasStep(w, "release") || !w.bank.brakeOn) { quiet.delete(w); return; } // counts only while the Brake is holding the line
  if (w.depositors.some((d) => d.status === "queued")) { quiet.set(w, 0); return; }
  const n = (quiet.get(w) ?? 0) + 1;
  quiet.set(w, n);
  if (n < QUIET_TICKS || rumorLive(w)) return;
  if (!apply(w, { kind: "brake", on: false })) return;
  emit("brake", { on: w.bank.brakeOn });
  addStep(w, live.inc, { level: 5, id: "release", title: "Lift the limits", detail: "Back to normal speed." });
}
