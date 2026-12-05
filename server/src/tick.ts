// The tick loop: run the sim, derive withdrawal and failure events, broadcast state. Owned next by #6.
import { TICK_MS } from "./config.ts";
import { engine, sim } from "./load.ts";
import { logErr } from "./util.ts";
import { broadcastState, emit, state } from "./state.ts";
import { withdrawalPayload } from "./derive.ts";
import { STARTING_BALANCE } from "./players.ts";

export function startTickLoop() {
  return setInterval(() => {
    try {
      const { world } = state;
      const before = new Map(world.depositors.map((d) => [d.id, d.status]));
      const wasFailed = world.bank.failed;
      sim.tick(world); // may return events (the real sim does); they are not emitted here yet (#6)
      engine.onTick?.(world);
      for (const d of world.depositors) {
        if (d.status === "gone" && before.get(d.id) !== "gone") emit("withdrawal", withdrawalPayload(d, STARTING_BALANCE - d.balance));
      }
      if (world.bank.failed && !wasFailed) emit("bank_failed", { cash: world.bank.cash });
      broadcastState();
    } catch (e) { logErr("tick")(e); }
  }, TICK_MS);
}
