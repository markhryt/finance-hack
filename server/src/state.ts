// The world, the connected clients, and how messages leave the server. Shared and read-only for tickets.
import type { WebSocket } from "ws";
import type { Event, ServerMsg, World } from "../../shared/types.ts";
import { BACKUP_HEADLINE, BOOT, INIT_TIMEOUT_MS, MAX_BUFFERED } from "./config.ts";
import { engine, sim } from "./load.ts";
import { fallbackEngine } from "./engine.ts";
import { soft } from "./util.ts";

export interface Client {
  ws: WebSocket; role: "screen" | "phone" | "op";
  alive: boolean; lastHeadlineAt: number;
  depId?: string; name?: string; hasPass?: boolean; token?: string;
}

export function freshWorld(s: number, prev?: World["archil"]): World {
  const w = sim.newWorld(s);
  w.runId = `${BOOT}-${s}`;
  if (prev) {
    w.archil = { ...prev, sandboxesKilled: 0, decisionsLost: 0, lastFuturesMedianMs: undefined, lastFuturesP95Ms: undefined };
  } else if (engine === fallbackEngine) {
    w.archil.mode = "fallback";
  }
  return w;
}

// Modules reassign these (reset, rewind, first headline), so they live on one holder instead of as imported `let`s. Always read `state.world` fresh.
export const state = {
  seed: 1,
  world: freshWorld(1),
  preHeadline: null as World | null, // first headline of the current incident; cleared by reset
  lastHeadline: { text: BACKUP_HEADLINE, poster: "@newsflash_24" },
};

export const clients = new Set<Client>();

export const send = (c: Client, m: ServerMsg | string) => {
  if (c.ws.readyState !== 1 || c.ws.bufferedAmount > MAX_BUFFERED) return;
  c.ws.send(typeof m === "string" ? m : JSON.stringify(m));
};

// Phones only need their own depositor plus the bank, not 40+ depositors and every post four times a second.
export function slimFor(c: Client): ServerMsg {
  const { world } = state;
  const own = world.depositors.filter((d) => d.id === c.depId);
  return { t: "state", world: { ...world, depositors: own, posts: [] } };
}
export function broadcastState() {
  const full = JSON.stringify({ t: "state", world: state.world } satisfies ServerMsg);
  for (const c of clients) send(c, c.role === "phone" ? slimFor(c) : full);
}
// Events go to the screen and the operator, never to phones.
export const emit = (kind: Event["kind"], data: Record<string, unknown> = {}) => {
  const s = JSON.stringify({ t: "event", event: { tick: state.world.tick, kind, data } } satisfies ServerMsg);
  for (const c of clients) if (c.role !== "phone") send(c, s);
  for (const fn of emitListeners) { try { fn(kind, data); } catch (e) { console.error("[server] emit listener failed", e); } }
};
// Everything the server or the engine emits passes here after it is sent (the graded-response ladder reads RUN's spike, trace and trust).
const emitListeners: ((kind: Event["kind"], data: Record<string, unknown>) => void)[] = [];
export const onEmit = (fn: (typeof emitListeners)[number]) => { emitListeners.push(fn); };

// Last, because the engine gets `emit` (the RUN brain sends spike/trace/trust through it).
await soft("engine.init", engine.init?.(state.world, emit), INIT_TIMEOUT_MS);
