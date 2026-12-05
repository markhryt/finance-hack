// The tick loop: run the sim, emit its events, derive withdrawal and failure events, broadcast state.
import { TICK_MS } from "./config.ts";
import { engine, sim } from "./load.ts";
import { logErr } from "./util.ts";
import { broadcastState, emit, state } from "./state.ts";
import { withdrawalPayload } from "./derive.ts";
import { tickEvents } from "./sim-adapter.ts";
import { ladderTick } from "./ladder.ts";
import { releaseTick } from "./ladder-end.ts";

// Kinds the server derives itself from the world (see below, shock, apply_defense, rewind). Emitting the sim's copy as well would double them,
// and the sim's withdrawal has a different shape ({depositorId, name, amount, cashLeft}). Every other kind passes through unchanged.
const DERIVED_KINDS = new Set(["withdrawal", "post", "spike", "recall", "brake", "bank_failed"]);

export function startTickLoop() {
  return setInterval(() => {
    try {
      const { world } = state;
      const before = new Map(world.depositors.map((d) => [d.id, { status: d.status, balance: d.balance }]));
      const wasFailed = world.bank.failed;
      const events = tickEvents(sim, world);
      engine.onTick?.(world);
      ladderTick();
      releaseTick();
      for (const e of events) if (typeof e?.kind === "string" && !DERIVED_KINDS.has(e.kind)) emit(e.kind, e.data ?? {});
      for (const d of world.depositors) {
        const b = before.get(d.id);
        if (b && d.status === "gone" && b.status !== "gone") emit("withdrawal", withdrawalPayload(d, Math.max(0, b.balance - d.balance)));
      }
      if (world.bank.failed && !wasFailed) emit("bank_failed", { cash: world.bank.cash });
      broadcastState();
    } catch (e) { logErr("tick")(e); }
  }, TICK_MS);
}
