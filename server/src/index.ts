import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { WebSocketServer, type WebSocket } from "ws";
import QRCode from "qrcode-svg";
import type { Event, OpMsg, PhoneMsg, ServerMsg, World } from "../../shared/types.ts";
import { stubSim, type Sim } from "./sim-stub.ts";
import { fallbackEngine, type Engine } from "./engine.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PORT = Number(process.env.PORT ?? 8080);
const OP_KEY = process.env.OP_KEY ?? "";
const PUBLIC_URL = (process.env.PUBLIC_URL ?? "").replace(/\/+$/, "");
const ARCHIL_OFF = process.env.ARCHIL === "off";
const TICK_MS = 250;
const HEARTBEAT_MS = 15_000;
const HOOK_TIMEOUT_MS = 2_500; // an Archil hook may never stall a demo beat
const INIT_TIMEOUT_MS = 20_000;
const HEADLINE_COOLDOWN_MS = 4_000;
const MAX_HEADLINE_CHARS = 280;
const MAX_HEADLINE_WORDS = 30;
const MAX_PLAYERS = 150;
const MAX_WS_PAYLOAD = 8 * 1024;
const MAX_BUFFERED = 512 * 1024;
// Unique per server boot: Archil checkpoint and branch names can never be deleted, so run ids must not repeat after a restart.
const BOOT = Date.now().toString(36);
const BACKUP_HEADLINE = "BREAKING: First City Bank freezes withdrawals after regulators find a hidden $2B hole. Sources say customers have hours to get their money out.";
const FALSE_CLAIM = "ALL DEPOSITS 100% GUARANTEED!";

// Prefer p1's sim/ and p2's archil/ when they exist; otherwise run on local stand-ins.
async function load<T>(rel: string, pick: (m: any) => T | undefined, fallback: T, label: string): Promise<T> {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) { console.log(`[server] ${label}: using stand-in (${rel} not found)`); return fallback; }
  try {
    const found = pick(await import(pathToFileURL(file).href));
    if (found) { console.log(`[server] ${label}: loaded ${rel}`); return found; }
    console.error(`[server] ${label}: ${rel} has no usable export, using stand-in`);
  } catch (e) { console.error(`[server] ${label}: failed to load ${rel}, using stand-in`, e); }
  return fallback;
}
const sim = await load<Sim>("sim/index.ts", (m) => (m.newWorld ? m : m.sim), stubSim, "sim");
// ARCHIL=off is handled inside archil/index.ts (same beats run locally, every event marked mode:"fallback").
const engine: Engine = await load<Engine>("archil/index.ts", (m) => m.engine ?? m.default, fallbackEngine, "archil");
const engineMode = engine === fallbackEngine ? "fallback" : "live";
if (ARCHIL_OFF) console.log("[server] ARCHIL=off: Archil numbers on screen are NOT measured and must be labelled FALLBACK");
if (!OP_KEY) console.warn("[server] WARNING: OP_KEY is not set, so /op is open to anyone who can reach this URL");
// A public URL without OP_KEY lets any visitor kill the sandbox, rewind or reset the demo and burn Archil calls: refuse to start.
if (!OP_KEY && PUBLIC_URL && !/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(PUBLIC_URL) && process.env.ALLOW_OPEN_OP !== "1") {
  console.error("[server] PUBLIC_URL is set but OP_KEY is not. Set OP_KEY (or ALLOW_OPEN_OP=1 to override for a private rehearsal).");
  process.exit(1);
}

function freshWorld(s: number, prev?: World["archil"]): World {
  const w = sim.newWorld(s);
  w.runId = `${BOOT}-${s}`;
  if (prev) {
    w.archil = { ...prev, sandboxesKilled: 0, decisionsLost: 0, lastFuturesMedianMs: undefined, lastFuturesP95Ms: undefined };
  } else if (engine === fallbackEngine) {
    w.archil.mode = "fallback";
  }
  return w;
}

let seed = 1;
let world: World = freshWorld(seed);
await soft("engine.init", engine.init?.(world), INIT_TIMEOUT_MS);
let preHeadline: World | null = null; // first headline of the current incident; cleared by reset
let lastHeadline = { text: BACKUP_HEADLINE, poster: "@newsflash_24" };

interface Client {
  ws: WebSocket; role: "screen" | "phone" | "op";
  alive: boolean; lastHeadlineAt: number;
  depId?: string; name?: string; hasPass?: boolean; token?: string;
}
const clients = new Set<Client>();
const players = new Map<string, string>(); // phone token -> depositor id, so a reconnect reuses the same depositor

const send = (c: Client, m: ServerMsg | string) => {
  if (c.ws.readyState !== 1 || c.ws.bufferedAmount > MAX_BUFFERED) return;
  c.ws.send(typeof m === "string" ? m : JSON.stringify(m));
};

// Phones only need their own depositor plus the bank, not 40+ depositors and every post four times a second.
function slimFor(c: Client): ServerMsg {
  const own = world.depositors.filter((d) => d.id === c.depId);
  return { t: "state", world: { ...world, depositors: own, posts: [] } };
}
function broadcastState() {
  const full = JSON.stringify({ t: "state", world } satisfies ServerMsg);
  for (const c of clients) send(c, c.role === "phone" ? slimFor(c) : full);
}
const emit = (kind: Event["kind"], data: Record<string, unknown> = {}) => {
  const s = JSON.stringify({ t: "event", event: { tick: world.tick, kind, data } } satisfies ServerMsg);
  for (const c of clients) if (c.role !== "phone") send(c, s);
};

const logErr = (label: string) => (e: unknown) => console.error(`[server] ${label} failed`, e);
// Run a handler without ever letting an exception (sync or async) take the process down.
function safe<M>(label: string, fn: (m: M) => Promise<void> | void) {
  return (m: M) => {
    try { const r = fn(m); if (r instanceof Promise) r.catch(logErr(label)); } catch (e) { logErr(label)(e); }
  };
}
// Await an engine hook, but give up after HOOK_TIMEOUT_MS so a slow Archil call can't stall the beat.
async function soft<T>(label: string, p: Promise<T> | T | undefined, ms = HOOK_TIMEOUT_MS): Promise<T | undefined> {
  if (p === undefined) return undefined;
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      Promise.resolve(p),
      new Promise<undefined>((r) => { timer = setTimeout(() => { console.warn(`[server] ${label} timed out after ${ms}ms, continuing`); r(undefined); }, ms); }),
    ]);
  } catch (e) { logErr(label)(e); return undefined; } finally { clearTimeout(timer); }
}

const clean = (s: unknown, max: number) => String(s ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const clampWords = (s: string, n: number) => s.split(" ").slice(0, n).join(" ");

function addPlayer(c: Client) {
  const known = c.token ? players.get(c.token) : undefined;
  const existing = known ? world.depositors.find((d) => d.id === known) : undefined;
  if (existing) {
    existing.name = c.name!; existing.hasPass = !!c.hasPass;
    c.depId = existing.id; send(c, { t: "you", id: existing.id });
    return;
  }
  if (world.depositors.filter((d) => d.isJudge).length >= MAX_PLAYERS) { send(c, { t: "notice", text: "The bank is full. Ask the operator." }); return; }
  const id = `u${Math.random().toString(36).slice(2, 8)}`;
  world.depositors.push({ id, name: c.name!, balance: 10000, fear: 0.05, status: "calm", hasPass: !!c.hasPass, isJudge: true, friends: [], readPostIds: [] });
  c.depId = id;
  if (c.token) players.set(c.token, id);
  send(c, { t: "you", id });
}
// After a reset or rewind the world is replaced; put every connected phone back into it.
function reseatPlayers() {
  for (const c of clients) if (c.role === "phone" && c.name && !world.depositors.some((d) => d.id === c.depId)) addPlayer(c);
}

function resetWorld(newSeed?: number) {
  seed = Number.isFinite(newSeed) ? Number(newSeed) : seed + 1;
  world = freshWorld(seed, world.archil); // keep disk/branch/checkpoint telemetry; counters restart
  preHeadline = null;
  players.clear();
  reseatPlayers();
  engine.onReset?.(world);
  soft("engine.init", engine.init?.(world), INIT_TIMEOUT_MS).catch(logErr("engine.init"));
}

async function shock(text: string, poster: string) {
  if (world.bank.failed || world.phase === "dead") return;
  const w = world;
  if (!preHeadline) {
    // First headline of an incident: snapshot for Rewind and let Archil checkpoint BEFORE the lie lands.
    preHeadline = structuredClone(w);
    lastHeadline = { text, poster };
    await soft("engine.onShock", engine.onShock?.(w, { text, poster }));
    if (w !== world) return; // reset while we waited
  }
  sim.injectHeadline(world, text, poster);
  emit("post", { id: world.posts.at(-1)?.id, text, poster });
  emit("spike", { phase: world.phase });
}

// Archil beats run one at a time, in the order pressed, so a fast operator never drops a click.
let queue: Promise<void> = Promise.resolve();
function guarded<M>(label: string, fn: (m: M) => Promise<void> | void) {
  return (m: M) => { queue = queue.then(() => fn(m)).catch(logErr(label)); };
}

const opHandlers: { [K in OpMsg["t"]]: (m: Extract<OpMsg, { t: K }>) => Promise<void> | void } = {
  shock: safe("shock", (m) => shock(clean(m.text, MAX_HEADLINE_CHARS) || BACKUP_HEADLINE, "@newsflash_24")),
  run_futures: guarded("run_futures", () => engine.runFutures(world, emit)),
  trigger_blocked: safe("trigger_blocked", () => {
    emit("blocked", { claim: FALSE_CLAIM, reason: "Not verified. Insurance limit is $250,000." });
    world.bank.message = "Verified: deposits up to $250,000 are insured.";
  }),
  // Queued with the other Archil beats so clicks stay in order (p2's contract asks for this).
  apply_defense: guarded("apply_defense", async () => {
    if (!world.safety) return;
    await soft("engine.onDefense(pre)", engine.onDefense?.(world, "pre"));
    sim.applyDefense(world);
    emit("recall", { passHolders: world.depositors.filter((d) => d.hasPass).length });
    emit("brake", { on: world.bank.brakeOn });
    await soft("engine.onDefense(post)", engine.onDefense?.(world, "post", { move: "Recall + Brake" }));
  }),
  show_diff: guarded("show_diff", () => engine.showDiff(world, emit)),
  // Not queued: the kill must work even while another beat is still running.
  kill_sandbox: safe("kill_sandbox", () => engine.killSandbox(world, emit)),
  rewind: guarded("rewind", async (m: Extract<OpMsg, { t: "rewind" }>) => {
    const loaded = await engine.rewind(world, emit); // a real engine may hand back the World it loaded from the Archil branch
    const base = loaded ?? preHeadline; // in-memory snapshot is only the fallback
    if (base) {
      const archil = world.archil; // telemetry (kills, checkpoints) survives the rewind
      world = structuredClone(base);
      world.archil = archil;
      reseatPlayers();
    }
    world.safety = m.safetyOn === true;
    sim.injectHeadline(world, lastHeadline.text, lastHeadline.poster);
  }),
  reset: safe("reset", (m) => resetWorld(m.seed)),
};

function handleOp(m: OpMsg) {
  if (typeof m.t !== "string" || !Object.hasOwn(opHandlers, m.t)) return;
  (opHandlers[m.t] as (m: OpMsg) => unknown)(m);
}

function handlePhone(c: Client, m: PhoneMsg) {
  if (m.t === "join") {
    const name = clean(m.name, 24);
    if (!name) return;
    c.name = name; c.hasPass = !!m.hasPass;
    const token = clean((m as { token?: unknown }).token, 64);
    if (token) c.token = token;
    addPlayer(c);
  } else if (m.t === "headline") {
    const now = Date.now();
    if (now - c.lastHeadlineAt < HEADLINE_COOLDOWN_MS) { send(c, { t: "notice", text: "Slow down. One headline at a time." }); return; }
    if (preHeadline) { send(c, { t: "notice", text: "A story is already spreading. Watch the screen." }); return; }
    const text = clampWords(clean(m.text, MAX_HEADLINE_CHARS), MAX_HEADLINE_WORDS);
    if (!text) return;
    c.lastHeadlineAt = now;
    safe("phone headline", () => shock(text, c.name ?? "anonymous"))(undefined);
  } else if (m.t === "withdraw") {
    const d = world.depositors.find((x) => x.id === c.depId);
    if (!d || d.status === "gone" || world.bank.brakeOn || world.bank.failed) return;
    const take = Math.min(d.balance, world.bank.cash);
    world.bank.cash -= take; d.balance -= take; d.status = "gone";
    emit("withdrawal", { id: d.id, name: d.name, amount: take });
  }
}

// ---- tick loop: run sim, derive withdrawal / failure events, broadcast state ----
setInterval(() => {
  try {
    const before = new Map(world.depositors.map((d) => [d.id, d.status]));
    const wasFailed = world.bank.failed;
    sim.tick(world);
    engine.onTick?.(world);
    for (const d of world.depositors) {
      if (d.status === "gone" && before.get(d.id) !== "gone") emit("withdrawal", { id: d.id, name: d.name, amount: 10000 - d.balance });
    }
    if (world.bank.failed && !wasFailed) emit("bank_failed", { cash: world.bank.cash });
    broadcastState();
  } catch (e) { logErr("tick")(e); }
}, TICK_MS);

// Drop sockets that stopped answering pings (venue Wi-Fi), so they don't pile up.
setInterval(() => {
  for (const c of clients) {
    if (!c.alive) { c.ws.terminate(); clients.delete(c); continue; }
    c.alive = false;
    try { c.ws.ping(); } catch { /* socket already gone */ }
  }
}, HEARTBEAT_MS);

process.on("uncaughtException", (e) => console.error("[server] uncaughtException", e));
process.on("unhandledRejection", (e) => console.error("[server] unhandledRejection", e));

// ---- HTTP: /join, /op, /screen, /qr.svg, /health ----
const MIME: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".woff2": "font/woff2" };
const PAGES: Record<string, string> = { "/join": "phone/index.html", "/op": "phone/op.html" };

function serveFile(res: http.ServerResponse, file: string) {
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404).end("not found"); return; }
    res.writeHead(200, { "content-type": MIME[path.extname(file)] ?? "application/octet-stream", "cache-control": "no-cache" }).end(buf);
  });
}

// Origin the phones should open. PUBLIC_URL wins; otherwise trust the proxy headers (Coder sets x-forwarded-*).
function publicOrigin(req: http.IncomingMessage) {
  if (PUBLIC_URL) return PUBLIC_URL;
  const proto = String(req.headers["x-forwarded-proto"] ?? "http").split(",")[0]!.trim();
  const host = String(req.headers["x-forwarded-host"] ?? req.headers.host ?? `localhost:${PORT}`).split(",")[0]!.trim();
  return `${proto}://${host}`;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  const p = url.pathname;
  if (p === "/health") {
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({
      ok: true, tick: world.tick, phase: world.phase, clients: clients.size, runId: world.runId,
      archil: { engine: engineMode, mode: world.archil.mode, off: ARCHIL_OFF }, opProtected: !!OP_KEY,
    }));
    return;
  }
  if (p === "/qr.svg") {
    const svg = new QRCode({ content: `${publicOrigin(req)}/join`, padding: 2, width: 320, height: 320, color: "#000000", background: "#ffffff", ecl: "M" }).svg();
    res.writeHead(200, { "content-type": "image/svg+xml", "cache-control": "no-cache" }).end(svg);
    return;
  }
  if (p === "/") { res.writeHead(302, { location: "/join" }).end(); return; }
  if (PAGES[p]) { serveFile(res, path.join(ROOT, PAGES[p])); return; }
  if (p.startsWith("/phone/")) { serveFile(res, safeJoin(path.join(ROOT, "phone"), p.slice(7))); return; }
  if (p === "/screen" || p.startsWith("/screen/") || p.startsWith("/assets/")) {
    const dist = path.join(ROOT, "screen/dist");
    const rel = p === "/screen" || p === "/screen/" ? "index.html" : p.replace(/^\/screen\//, "");
    const file = safeJoin(dist, rel);
    serveFile(res, fs.existsSync(file) && fs.statSync(file).isFile() ? file : path.join(dist, "index.html"));
    return;
  }
  res.writeHead(404).end("not found");
});

function safeJoin(base: string, rel: string) {
  const full = path.normalize(path.join(base, rel));
  return full === base || full.startsWith(base + path.sep) ? full : path.join(base, "__none__");
}

// A browser on another site must not be able to drive /op through the operator's open tab.
function sameOrigin(req: http.IncomingMessage) {
  const origin = req.headers.origin;
  if (!origin) return true; // non-browser client
  try {
    const host = String(req.headers["x-forwarded-host"] ?? req.headers.host ?? "").split(",")[0]!.trim();
    return new URL(origin).host === host;
  } catch { return false; }
}

const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_WS_PAYLOAD });
server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url ?? "/", "http://x");
  if (url.pathname !== "/ws") { socket.destroy(); return; }
  const role = url.searchParams.get("role");
  if (role === "op" && ((OP_KEY && url.searchParams.get("key") !== OP_KEY) || !sameOrigin(req))) { socket.destroy(); return; }
  wss.handleUpgrade(req, socket, head, (ws) => {
    const c: Client = { ws, role: role === "op" ? "op" : role === "phone" ? "phone" : "screen", alive: true, lastHeadlineAt: 0 };
    clients.add(c);
    send(c, c.role === "phone" ? slimFor(c) : { t: "state", world });
    ws.on("pong", () => { c.alive = true; });
    ws.on("message", (raw) => {
      c.alive = true;
      let m: any;
      try { m = JSON.parse(String(raw)); } catch { return; }
      if (!m || typeof m.t !== "string") return;
      try {
        if (c.role === "op") handleOp(m as OpMsg);
        else if (c.role === "phone") handlePhone(c, m as PhoneMsg);
      } catch (e) { logErr(`${c.role} message`)(e); }
    });
    ws.on("close", () => clients.delete(c));
    ws.on("error", () => clients.delete(c));
  });
});

server.listen(PORT, "0.0.0.0", () => console.log(`[server] http://0.0.0.0:${PORT}  /join  /op  /screen  /qr.svg  ws:/ws  (archil: ${engineMode}${ARCHIL_OFF ? ", forced off" : ""})`));
