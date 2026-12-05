// Stand-in RUN brain for graded-response tests. The real brain (archil/index.ts withBrain) emits spike, trace and trust
// once the sim shows a Run; this one plays the same three events on a fixed schedule after the Headline, with a
// configurable Trust verdict. It never loads or calls the real Archil engine.
//   RUN_BRAIN_VERDICT   "LIKELY FAKE" (default) | "UNVERIFIED" | "PLAUSIBLE"
//   RUN_BRAIN_DELAYS_MS "spike,trace,trust" ms after the Headline, default "2500,3500,4500"
// The beats and the CONTRACT section 3 shaped events come from the server's own stand-in engine.
import type { Event, TraceData, TrustData, World } from "../../../../../../shared/types.ts";
import { fallbackEngine, type Emit, type Engine } from "../../../../../src/engine.ts";

const SCORES: Record<TrustData["verdict"], number> = { "LIKELY FAKE": 12, UNVERIFIED: 45, PLAUSIBLE: 85 };

function verdict(): TrustData["verdict"] {
  const v = process.env.RUN_BRAIN_VERDICT || "LIKELY FAKE";
  if (!Object.hasOwn(SCORES, v)) throw new Error(`RUN_BRAIN_VERDICT must be one of ${Object.keys(SCORES).join(", ")}, got "${v}"`);
  return v as TrustData["verdict"];
}
function delays(): [number, number, number] {
  const d = (process.env.RUN_BRAIN_DELAYS_MS || "2500,3500,4500").split(",").map(Number);
  if (d.length !== 3 || d.some((n) => !Number.isFinite(n) || n < 0)) throw new Error(`RUN_BRAIN_DELAYS_MS must be three numbers, got "${process.env.RUN_BRAIN_DELAYS_MS}"`);
  return d as [number, number, number];
}
verdict(); delays(); // bad settings throw at load; the harness checks them first (startRunBrainServer), so a typo never goes unnoticed

let broadcast: Emit | undefined;
let live: World | undefined; // the world the server is ticking right now
let timers: NodeJS.Timeout[] = [];
const cancel = () => { for (const t of timers) clearTimeout(t); timers = []; };

export const engine: Engine = {
  ...fallbackEngine,
  async init(_w, emit) { if (emit) broadcast = emit; cancel(); },
  onTick(w) { live = w; },
  onReset() { cancel(); },
  onShock(w, headline) {
    cancel();
    const [spikeMs, traceMs, trustMs] = delays();
    const { text = "", poster = "" } = headline ?? {};
    // Reset and Rewind replace the world: a beat for an old world sends nothing.
    const later = (ms: number, fn: (w: World) => void) => { timers.push(setTimeout(() => { if (live === w) fn(w); }, ms)); };
    const post = () => w.posts.find((p) => p.text === text && p.poster === poster) ?? w.posts.at(-1);
    const emit = (kind: Event["kind"], data: Record<string, unknown>) => broadcast?.(kind, data);

    later(spikeMs, () => emit("spike", {
      detected: true, tick: w.tick, outflowPerSec: 90000, baselinePerSec: 10000, multiple: 9, queued: 8, queuedJump: 6,
      reason: "stand-in RUN brain: fixed-schedule spike",
    }));
    later(traceMs, () => {
      const p = post();
      emit("trace", {
        postId: p?.id ?? "", poster, text, panicked: 8, readIt: 6, viaFriend: 2, share: 1, copiedBy: [], links: [],
        reason: "stand-in RUN brain: fixed-schedule trace",
      } satisfies TraceData);
    });
    later(trustMs, () => {
      const v = verdict();
      emit("trust", {
        postId: post()?.id ?? "", score: SCORES[v], verdict: v,
        factors: [{ label: "stand-in", delta: 0, detail: "fixed-schedule verdict set by the test" }],
      } satisfies TrustData);
    });
  },
};
