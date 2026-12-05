import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { WebSocketServer, type WebSocket } from "ws";
import type { Event, OpMsg, PhoneMsg, ServerMsg, World } from "../../shared/types.ts";
import { stubSim, type Sim } from "./sim-stub.ts";
import { fallbackEngine, type Engine } from "./engine.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PORT = Number(process.env.PORT ?? 8080);
const OP_KEY = process.env.OP_KEY ?? "";
const TICK_MS = 250;
const BACKUP_HEADLINE = "BREAKING: First City Bank freezes withdrawals after regulators find a hidden $2B hole. Sources say customers have hours to get their money out.";
const FALSE_CLAIM = "ALL DEPOSITS 100% GUARANTEED!";

// Prefer p1's sim/ and p2's archil/ when they exist; otherwise run on local stand-ins.
async function load<T>(rel: string, pick: (m: any) => T | undefined, fallback: T, label: string): Promise<T> {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) { console.log(`[server] ${label}: using stand-in (${rel} not found)`); return fallback; }
  try {
    const found = pick(await import(pathToFileURL(file).href));
    if (found) { console.log(`[server] ${label}: loaded ${rel}`); return found; }
  } catch (e) { console.error(`[server] ${label}: failed to load ${rel}, using stand-in`, e); }
  return fallback;
}
const sim = await load<Sim>("sim/index.ts", (m) => (m.newWorld ? m : m.sim), stubSim, "sim");
const engine = await load<Engine>("archil/index.ts", (m) => m.engine ?? m.default, fallbackEngine, "archil");

let seed = 1;
let world: World = sim.newWorld(seed);
let preHeadline: World | null = null;
let lastHeadline = { text: BACKUP_HEADLINE, poster: "@newsflash_24" };

interface Client { ws: WebSocket; role: "screen" | "phone" | "op"; depId?: string; name?: string; hasPass?: boolean }
const clients = new Set<Client>();

const send = (c: Client, m: ServerMsg) => { if (c.ws.readyState === 1) c.ws.send(JSON.stringify(m)); };
const broadcast = (m: ServerMsg) => { const s = JSON.stringify(m); for (const c of clients) if (c.ws.readyState === 1) c.ws.send(s); };
const emit = (kind: Event["kind"], data: Record<string, unknown> = {}) => broadcast({ t: "event", event: { tick: world.tick, kind, data } });

function addPlayer(c: Client) {
  const id = `u${Math.random().toString(36).slice(2, 8)}`;
  world.depositors.push({ id, name: c.name!, balance: 10000, fear: 0.05, status: "calm", hasPass: !!c.hasPass, isJudge: true, friends: [], readPostIds: [] });
  c.depId = id;
  send(c, { t: "you", id });
}

function resetWorld(newSeed?: number) {
  seed = newSeed ?? seed + 1;
  world = sim.newWorld(seed);
  preHeadline = null;
  for (const c of clients) if (c.role === "phone" && c.name) addPlayer(c);
}

function shock(text: string, poster: string) {
  if (world.bank.failed || world.phase === "dead") return;
  preHeadline = structuredClone(world);
  lastHeadline = { text, poster };
  sim.injectHeadline(world, text, poster);
  emit("post", { id: world.posts.at(-1)?.id, text, poster });
  emit("spike", { phase: world.phase });
}

// Archil beats run one at a time, in the order pressed, so a fast operator never drops a click.
let queue: Promise<void> = Promise.resolve();
function guarded<M>(fn: (m: M) => Promise<void> | void) {
  return (m: M) => {
    queue = queue.then(() => fn(m)).catch((e) => console.error("[server] beat failed", e));
  };
}

const opHandlers: { [K in OpMsg["t"]]: (m: Extract<OpMsg, { t: K }>) => Promise<void> | void } = {
  shock: (m) => shock(m.text?.trim() || BACKUP_HEADLINE, "@newsflash_24"),
  run_futures: guarded(() => engine.runFutures(world, emit)),
  trigger_blocked() {
    emit("blocked", { claim: FALSE_CLAIM, reason: "Not verified. Insurance limit is $250,000." });
    world.bank.message = "Verified: deposits up to $250,000 are insured.";
  },
  apply_defense() {
    if (!world.safety) return;
    sim.applyDefense(world);
    emit("recall", { passHolders: world.depositors.filter((d) => d.hasPass).length });
    emit("brake", { on: world.bank.brakeOn });
  },
  show_diff: guarded(() => engine.showDiff(world, emit)),
  kill_sandbox: guarded(() => engine.killSandbox(world, emit)),
  rewind: guarded(async (m: Extract<OpMsg, { t: "rewind" }>) => {
    await engine.rewind(world, emit);
    if (preHeadline) {
      const archil = world.archil; // telemetry (kills, checkpoints) survives the rewind
      world = structuredClone(preHeadline);
      world.archil = archil;
    }
    world.safety = m.safetyOn;
    sim.injectHeadline(world, lastHeadline.text, lastHeadline.poster);
  }),
  reset: (m) => resetWorld(m.seed),
};

function handleOp(m: OpMsg) {
  (opHandlers[m.t] as ((m: OpMsg) => unknown) | undefined)?.(m);
}

function handlePhone(c: Client, m: PhoneMsg) {
  if (m.t === "join") {
    const name = String(m.name ?? "").trim().slice(0, 24);
    if (!name) return;
    c.name = name; c.hasPass = !!m.hasPass;
    if (c.depId) { const d = world.depositors.find((x) => x.id === c.depId); if (d) { d.name = name; d.hasPass = c.hasPass; } else addPlayer(c); }
    else addPlayer(c);
  } else if (m.t === "headline") {
    const text = String(m.text ?? "").trim().slice(0, 400);
    if (text) shock(text, c.name ?? "anonymous");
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
  const before = new Map(world.depositors.map((d) => [d.id, d.status]));
  const wasFailed = world.bank.failed;
  sim.tick(world);
  for (const d of world.depositors) {
    if (d.status === "gone" && before.get(d.id) !== "gone") emit("withdrawal", { id: d.id, name: d.name, amount: 10000 - d.balance });
  }
  if (world.bank.failed && !wasFailed) emit("bank_failed", { cash: world.bank.cash });
  broadcast({ t: "state", world });
}, TICK_MS);

// ---- HTTP: /join, /op, /screen, /health ----
const MIME: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".woff2": "font/woff2" };
const PAGES: Record<string, string> = { "/join": "phone/index.html", "/op": "phone/op.html" };

function serveFile(res: http.ServerResponse, file: string) {
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404).end("not found"); return; }
    res.writeHead(200, { "content-type": MIME[path.extname(file)] ?? "application/octet-stream", "cache-control": "no-cache" }).end(buf);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  const p = url.pathname;
  if (p === "/health") { res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ ok: true, tick: world.tick, phase: world.phase, clients: clients.size })); return; }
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
  return full.startsWith(base) ? full : path.join(base, "__none__");
}

const wss = new WebSocketServer({ noServer: true });
server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url ?? "/", "http://x");
  if (url.pathname !== "/ws") { socket.destroy(); return; }
  const role = url.searchParams.get("role");
  if (role === "op" && OP_KEY && url.searchParams.get("key") !== OP_KEY) { socket.destroy(); return; }
  wss.handleUpgrade(req, socket, head, (ws) => {
    const c: Client = { ws, role: role === "op" ? "op" : role === "phone" ? "phone" : "screen" };
    clients.add(c);
    send(c, { t: "state", world });
    ws.on("message", (raw) => {
      let m: any;
      try { m = JSON.parse(String(raw)); } catch { return; }
      if (!m || typeof m.t !== "string") return;
      if (c.role === "op") handleOp(m as OpMsg);
      else if (c.role === "phone") handlePhone(c, m as PhoneMsg);
    });
    ws.on("close", () => clients.delete(c));
    ws.on("error", () => clients.delete(c));
  });
});

server.listen(PORT, "0.0.0.0", () => console.log(`[server] http://0.0.0.0:${PORT}  /join  /op  /screen  ws:/ws`));
