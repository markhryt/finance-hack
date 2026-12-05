// Customer registry and seating: one Depositor per phone token, kept across drops, Reset and Rewind.
import { randomUUID } from "node:crypto";
import type { Depositor, OpMsg, World } from "../../shared/types.ts";
import { HEADLINE_COOLDOWN_MS, MAX_PLAYERS } from "./config.ts";
import { moderate } from "./moderation.ts";
import { send, slimFor, state, clients, type Client } from "./state.ts";
import { STARTING_BALANCE as SIM_STARTING_BALANCE } from "./sim-stub.ts";

// What a new Depositor starts with. `World` has no such field yet, so this is the stand-in / sim.join default.
export const startingBalance = (_w?: World): number => SIM_STARTING_BALANCE;
// Kept for tick.ts, which still imports it.
export const STARTING_BALANCE = startingBalance();

const RECENT_MS = 120_000; // Reset and Rewind re-seat every Customer seen within this long
const MAX_NAME = 24;
const DEFAULT_TEST_CUSTOMERS = 5;
const MAX_TEST_CUSTOMERS = 50;
const BOT_NAMES = ["Ada", "Bram", "Chen", "Dara", "Emil", "Farah", "Gil", "Hugo", "Iris", "Jun", "Kai", "Lena", "Milo", "Nia", "Omar", "Pia", "Quinn", "Rosa", "Sven", "Tara"];

interface Seat {
  id: string; // current Depositor id in the current world
  base: string; // the vetted name the Customer chose, before any " 2" is added to keep names distinct
  hasPass: boolean;
  lastSeen: number; // stamped on join and when a socket closes; a connected phone counts as seen right now
  lastHeadlineAt: number; // per Customer, so a reconnect cannot clear the Headline cooldown
  bot?: boolean; // operator-added test Customer: no socket, never expires
}
export const registry = new Map<string, Seat>(); // phone token (or internal bot key) -> seat

const lower = (s: string) => s.toLocaleLowerCase();
const guestName = () => `Guest ${100 + Math.floor(Math.random() * 900)}`;
// A rejected, blank or missing name becomes `fallback` (the Customer's previous name) or a guest name.
function vetName(raw: unknown, fallback?: string): string {
  const r = moderate(typeof raw === "string" ? raw : "", "name");
  return r.ok ? r.text : (fallback ?? guestName());
}

// Two Customers may type the same name; the screen must tell them apart.
function displayName(base: string, ownId: string): string {
  const taken = new Set(state.world.depositors.filter((d) => d.id !== ownId).map((d) => lower(d.name)));
  if (!taken.has(lower(base))) return base;
  for (let n = 2; ; n++) {
    const suffix = ` ${n}`;
    const candidate = `${base.slice(0, MAX_NAME - suffix.length).trimEnd()}${suffix}`;
    if (!taken.has(lower(candidate))) return candidate;
  }
}

const isFull = () => state.world.depositors.filter((d) => d.isJudge).length >= MAX_PLAYERS;

// Make sure the seat's Depositor exists in the current world (creating one if not) and carries the right display name.
function ensureDepositor(seat: Seat): Depositor | undefined {
  const { world } = state;
  let d = world.depositors.find((x) => x.id === seat.id);
  if (!d) {
    if (isFull()) return undefined;
    let id: string;
    do { id = `u${Math.random().toString(36).slice(2, 8)}`; } while (world.depositors.some((x) => x.id === id));
    const fresh: Depositor & { queuedAtTick: null } = {
      id, name: seat.base, balance: startingBalance(world), fear: 0.05, status: "calm", hasPass: seat.hasPass,
      isJudge: true, friends: [], readPostIds: [], queuedAtTick: null, // queuedAtTick: the real sim's FIFO field
    };
    world.depositors.push(fresh);
    seat.id = id;
    d = fresh;
  }
  d.name = displayName(seat.base, d.id);
  return d;
}

const watched = new WeakSet<Client>();
// A socket closing is the only moment we learn the Customer left; the seat itself stays.
function watchClose(c: Client) {
  if (watched.has(c)) return;
  watched.add(c);
  c.ws.on("close", () => { const seat = c.token ? registry.get(c.token) : undefined; if (seat) seat.lastSeen = Date.now(); });
}

export function addPlayer(c: Client) {
  watchClose(c);
  const token = c.token || (c.token = randomUUID()); // a phone with no token (or a blank one) is given one
  const known = registry.get(token);
  // A rejoin updates only the name. A rejected new name keeps the old one.
  const seat: Seat = known ?? { id: "", base: "", hasPass: !!c.hasPass, lastSeen: 0, lastHeadlineAt: 0 };
  seat.base = vetName(c.name, known?.base);
  const d = ensureDepositor(seat);
  if (!d) { send(c, { t: "notice", text: "The bank is full. Ask the operator." }); return; }
  seat.lastSeen = Date.now();
  registry.set(token, seat);
  c.depId = d.id; c.name = d.name;
  send(c, { t: "you", id: d.id, token });
  send(c, slimFor(c)); // a late joiner sees its own Depositor straight away, not on the next tick
}

const recent = (seat: Seat, now: number) => seat.bot || now - seat.lastSeen <= RECENT_MS;

// Reset and Rewind call this once `state.world` is the new world. Every Customer seen recently (connected, or gone for
// under a couple of minutes) gets a Depositor in it; the rest are forgotten unless the world still holds them.
export function onWorldReplaced(_why: "reset" | "rewind", now = Date.now()) {
  const connected = new Set<string>();
  for (const c of clients) if (c.role === "phone" && c.token) connected.add(c.token);
  for (const [token, seat] of registry) {
    if (connected.has(token)) seat.lastSeen = now;
    if (recent(seat, now) || connected.has(token)) {
      const before = seat.id;
      if (!ensureDepositor(seat)) { console.warn(`[server] bank full: could not re-seat a Customer`); registry.delete(token); continue; }
      if (seat.id !== before) tell(token, seat);
    } else if (!state.world.depositors.some((d) => d.id === seat.id)) {
      registry.delete(token);
    }
  }
  // Connected phones that never got a seat (the bank was full before) get another try.
  for (const c of clients) if (c.role === "phone" && c.name && !(c.token && registry.has(c.token))) addPlayer(c);
}
function tell(token: string, seat: Seat) {
  const name = state.world.depositors.find((d) => d.id === seat.id)?.name;
  for (const c of clients) {
    if (c.role !== "phone" || c.token !== token) continue;
    c.depId = seat.id; if (name) c.name = name;
    send(c, { t: "you", id: seat.id, token });
    send(c, slimFor(c));
  }
}

// Cooldown between one Customer's Headlines (by token, so reconnecting does not reset it). Tells the phone why when it says no.
export function headlineAllowed(c: Client, now = Date.now()) {
  const last = Math.max(c.lastHeadlineAt, (c.token ? registry.get(c.token)?.lastHeadlineAt : 0) ?? 0);
  if (now - last < HEADLINE_COOLDOWN_MS) { send(c, { t: "notice", text: "Slow down. One headline at a time." }); return false; }
  return true;
}
export const noteHeadline = (c: Client, now = Date.now()) => {
  c.lastHeadlineAt = now;
  const seat = c.token ? registry.get(c.token) : undefined;
  if (seat) seat.lastHeadlineAt = now;
};

// Operator "add test Customers": a few named bot Depositors with no socket. They survive Reset through their own
// registry entries and count against MAX_PLAYERS like anyone else.
export function addTestCustomers(m: Extract<OpMsg, { t: "add_test_customers" }>) {
  const asked = Math.floor(Number(m.n));
  const n = Math.min(MAX_TEST_CUSTOMERS, Number.isFinite(asked) && asked > 0 ? asked : DEFAULT_TEST_CUSTOMERS);
  let added = 0;
  const have = [...registry.values()].filter((s) => s.bot).length;
  for (let i = 0; i < n; i++) {
    const seat: Seat = { id: "", base: BOT_NAMES[(have + i) % BOT_NAMES.length]!, hasPass: false, lastSeen: Date.now(), lastHeadlineAt: 0, bot: true };
    if (!ensureDepositor(seat)) { console.warn(`[server] add_test_customers: bank full after ${added}`); break; }
    registry.set(`bot-${randomUUID()}`, seat);
    added++;
  }
  console.log(`[server] add_test_customers: seated ${added} of ${n}`);
}
