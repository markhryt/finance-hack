// The demo beats: shock, operator handlers, rewind, reset, withdraw. Owned next by #6.
import type { OpMsg } from "../../shared/types.ts";
import { BACKUP_HEADLINE, INIT_TIMEOUT_MS, MAX_HEADLINE_CHARS, MAX_HEADLINE_WORDS } from "./config.ts";
import { engine, sim } from "./load.ts";
import { clean, clampWords, guarded, logErr, safe, soft } from "./util.ts";
import { emit, freshWorld, send, state, type Client } from "./state.ts";
import { blockedPayload, fireHeadline, postPayload, recallPayload, spikePayload, withdrawalPayload } from "./derive.ts";
import { addTestCustomers, headlineAllowed, noteHeadline, onWorldReplaced } from "./players.ts";
import { handleAutoplay } from "./autoplay.ts";

export function resetWorld(newSeed?: number) {
  state.seed = Number.isFinite(newSeed) ? Number(newSeed) : state.seed + 1;
  state.world = freshWorld(state.seed, state.world.archil); // keep disk/branch/checkpoint telemetry; counters restart
  state.preHeadline = null;
  onWorldReplaced("reset");
  engine.onReset?.(state.world);
  soft("engine.init", engine.init?.(state.world), INIT_TIMEOUT_MS).catch(logErr("engine.init"));
}

export async function shock(text: string, poster: string) {
  if (state.world.bank.failed || state.world.phase === "dead") return;
  const w = state.world;
  if (!state.preHeadline) {
    // First headline of an incident: snapshot for Rewind and let Archil checkpoint BEFORE the lie lands.
    state.preHeadline = structuredClone(w);
    state.lastHeadline = { text, poster };
    await soft("engine.onShock", engine.onShock?.(w, { text, poster }));
    if (w !== state.world) return; // reset while we waited
  }
  sim.injectHeadline(state.world, text, poster);
  emit("post", postPayload(state.world, text, poster));
  emit("spike", spikePayload(state.world));
  fireHeadline({ text, poster, world: state.world });
}

const opHandlers: { [K in OpMsg["t"]]: (m: Extract<OpMsg, { t: K }>) => Promise<void> | void } = {
  shock: safe("shock", (m) => shock(clean(m.text, MAX_HEADLINE_CHARS) || BACKUP_HEADLINE, "@newsflash_24")),
  run_futures: guarded("run_futures", () => engine.runFutures(state.world, emit)),
  trigger_blocked: safe("trigger_blocked", () => {
    emit("blocked", blockedPayload());
    state.world.bank.message = "Verified: deposits up to $250,000 are insured.";
  }),
  // Queued with the other Archil beats so clicks stay in order (p2's contract asks for this).
  apply_defense: guarded("apply_defense", async () => {
    if (!state.world.safety) return;
    await soft("engine.onDefense(pre)", engine.onDefense?.(state.world, "pre"));
    sim.applyDefense(state.world);
    emit("recall", recallPayload(state.world));
    emit("brake", { on: state.world.bank.brakeOn });
    await soft("engine.onDefense(post)", engine.onDefense?.(state.world, "post", { move: "Recall + Brake" }));
  }),
  show_diff: guarded("show_diff", () => engine.showDiff(state.world, emit)),
  // Not queued: the kill must work even while another beat is still running.
  kill_sandbox: safe("kill_sandbox", () => engine.killSandbox(state.world, emit)),
  rewind: guarded("rewind", async (m: Extract<OpMsg, { t: "rewind" }>) => {
    const loaded = await engine.rewind(state.world, emit); // a real engine may hand back the World it loaded from the Archil branch
    const base = loaded ?? state.preHeadline; // in-memory snapshot is only the fallback
    if (base) {
      const archil = state.world.archil; // telemetry (kills, checkpoints) survives the rewind
      state.world = structuredClone(base);
      state.world.archil = archil;
      onWorldReplaced("rewind");
    }
    state.world.safety = m.safetyOn === true;
    sim.injectHeadline(state.world, state.lastHeadline.text, state.lastHeadline.poster);
  }),
  reset: safe("reset", (m) => resetWorld(m.seed)),
  autoplay: safe("autoplay", handleAutoplay),
  add_test_customers: safe("add_test_customers", addTestCustomers),
};

export function handleOp(m: OpMsg) {
  if (typeof m.t !== "string" || !Object.hasOwn(opHandlers, m.t)) return;
  (opHandlers[m.t] as (m: OpMsg) => unknown)(m);
}

// A phone sent a Headline (join and withdraw live in players.ts / below; phone.ts only dispatches).
export function phoneHeadline(c: Client, rawText: unknown) {
  const now = Date.now();
  if (!headlineAllowed(c, now)) return;
  if (state.preHeadline) { send(c, { t: "notice", text: "A story is already spreading. Watch the screen." }); return; }
  const text = clampWords(clean(rawText, MAX_HEADLINE_CHARS), MAX_HEADLINE_WORDS);
  if (!text) return;
  noteHeadline(c, now);
  safe("phone headline", () => shock(text, c.name ?? "anonymous"))(undefined);
}

export function phoneWithdraw(c: Client) {
  const { world } = state;
  const d = world.depositors.find((x) => x.id === c.depId);
  if (!d || d.status === "gone" || world.bank.brakeOn || world.bank.failed) return;
  const take = Math.min(d.balance, world.bank.cash);
  world.bank.cash -= take; d.balance -= take; d.status = "gone";
  emit("withdrawal", withdrawalPayload(d, take));
}
