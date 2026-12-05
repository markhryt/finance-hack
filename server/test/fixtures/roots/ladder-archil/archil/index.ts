// Stand-in for the real Archil engine's checkpoint/diff/kill flow, for the graded-response tests (#69). No network, no Archil.
// It sits on the stand-in RUN brain and does what archil/index.ts does with the World the server hands it:
//   onDefense   keeps a copy of the World at the pre-brake and post-brake checkpoints (the real engine saves the same object to the disk)
//   showDiff    emits archil_diff with field-level lines for bank/world.json, flattened the way archil/diff.ts does it
//   killSandbox emits archil_kill with the ladder step ids found in the post-brake copy (what the disk would hand back)
import type { World } from "../../../../../../shared/types.ts";
import type { Engine } from "../../../../../src/engine.ts";
import { engine as brain } from "../../run-brain/archil/index.ts";

// archil/state.ts bankFiles(): world.json is the World minus depositors and posts, so `ladder` rides along.
const worldJson = (w: World) => { const { depositors, posts, ...rest } = w; void depositors; void posts; return rest as Record<string, unknown>; };

function flat(v: unknown, prefix = "", out: Record<string, string> = {}): Record<string, string> {
  if (v && typeof v === "object" && !Array.isArray(v)) for (const [k, x] of Object.entries(v)) flat(x, prefix ? `${prefix}.${k}` : k, out);
  else if (Array.isArray(v) && v.length && typeof v[0] === "object" && v[0]) (v as { id?: string }[]).forEach((x, i) => flat(x, `${prefix}[${x?.id ?? i}]`, out));
  else out[prefix || "value"] = JSON.stringify(v);
  return out;
}
const NOISE = /(^|\.)(tick|lastCheckpoint|lastFutures\w*|readPostIds|postedAt)$/;
function changes(before: object, after: object): string[] {
  const a = flat(before), b = flat(after);
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k] && !NOISE.test(k)).map((k) => `${k}: ${a[k] ?? "∅"} → ${b[k] ?? "∅"}`);
}

let preBrake: World | undefined, postBrake: World | undefined;

export const engine: Engine = {
  ...brain,
  onReset(w) { preBrake = postBrake = undefined; brain.onReset?.(w); },
  async onDefense(w, when) { if (when === "pre") preBrake = structuredClone(w); else postBrake = structuredClone(w); },
  async showDiff(_w, emit) {
    const lines = preBrake && postBrake ? changes(worldJson(preBrake), worldJson(postBrake)) : [];
    emit("archil_diff", { diskId: "fixture", branch: "main", from: "pre-brake-fixture", to: "post-brake-fixture", ms: 1, mode: "fallback", simulated: true, files: [{ path: "bank/world.json", change: "modified", lines }] });
  },
  async killSandbox(w, emit) {
    w.archil.sandboxesKilled++;
    const steps = (postBrake as (World & { ladder?: { steps: { id: string }[] } }) | undefined)?.ladder?.steps ?? [];
    emit("archil_kill", { killedSandbox: "fixture-1", newSandbox: "fixture-2", recoveryMs: 1, sandboxesKilled: w.archil.sandboxesKilled, mode: "fallback", simulated: true, diskLadderSteps: steps.map((s) => s.id) });
  },
};
