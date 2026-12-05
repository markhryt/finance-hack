// Token registry and seating. Owned next by #5.
import type { OpMsg } from "../../shared/types.ts";
import { HEADLINE_COOLDOWN_MS, MAX_PLAYERS } from "./config.ts";
import { send, state, clients, type Client } from "./state.ts";

export { STARTING_BALANCE } from "./sim-stub.ts";
import { STARTING_BALANCE } from "./sim-stub.ts";

export const players = new Map<string, string>(); // phone token -> depositor id, so a reconnect reuses the same depositor

export function addPlayer(c: Client) {
  const { world } = state;
  const known = c.token ? players.get(c.token) : undefined;
  const existing = known ? world.depositors.find((d) => d.id === known) : undefined;
  if (existing) {
    existing.name = c.name!; existing.hasPass = !!c.hasPass;
    c.depId = existing.id; send(c, { t: "you", id: existing.id, token: c.token });
    return;
  }
  if (world.depositors.filter((d) => d.isJudge).length >= MAX_PLAYERS) { send(c, { t: "notice", text: "The bank is full. Ask the operator." }); return; }
  const id = `u${Math.random().toString(36).slice(2, 8)}`;
  world.depositors.push({ id, name: c.name!, balance: STARTING_BALANCE, fear: 0.05, status: "calm", hasPass: !!c.hasPass, isJudge: true, friends: [], readPostIds: [] });
  c.depId = id;
  if (c.token) players.set(c.token, id);
  send(c, { t: "you", id, token: c.token });
}

// After a reset or rewind the world is replaced; put every connected phone back into it.
export function reseatPlayers() {
  for (const c of clients) if (c.role === "phone" && c.name && !state.world.depositors.some((d) => d.id === c.depId)) addPlayer(c);
}
// Reset and Rewind call this once `state.world` is the new world. A reset forgets every token; a rewind keeps them (the snapshot holds the same depositors).
export function onWorldReplaced(why: "reset" | "rewind") {
  if (why === "reset") players.clear();
  reseatPlayers();
}

// Cooldown between one phone's headlines. Tells the phone why when it says no.
export function headlineAllowed(c: Client, now = Date.now()) {
  if (now - c.lastHeadlineAt < HEADLINE_COOLDOWN_MS) { send(c, { t: "notice", text: "Slow down. One headline at a time." }); return false; }
  return true;
}
export const noteHeadline = (c: Client, now = Date.now()) => { c.lastHeadlineAt = now; };

// Operator "add test Customers". Stub: #5 fills it in.
export function addTestCustomers(m: Extract<OpMsg, { t: "add_test_customers" }>) {
  console.log(`[server] add_test_customers ${m.n ?? "default"} requested (not implemented yet)`);
}
