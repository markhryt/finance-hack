// WebSocket upgrade, auth, message guard, rate limit and heartbeat. Owned by #3.
import { createHash, timingSafeEqual } from "node:crypto";
import type http from "node:http";
import type { Duplex } from "node:stream";
import { WebSocketServer } from "ws";
import type { OpMsg, PhoneMsg } from "../../shared/types.ts";
import { HEARTBEAT_MS, MAX_WS_PAYLOAD, OP_KEY } from "./config.ts";
import { logErr } from "./util.ts";
import { clients, send, slimFor, state, type Client } from "./state.ts";
import { handleOp } from "./beats.ts";
import { handlePhone } from "./phone.ts";

const ROLES = ["op", "phone", "screen"] as const;
type Role = (typeof ROLES)[number];

// Token bucket per connection. Phones and screens are held to a human pace; the operator's auto-play is generous, never unlimited.
const LIMITS: Record<Role, { burst: number; perSec: number }> = {
  phone: { burst: 20, perSec: 5 },
  screen: { burst: 20, perSec: 5 },
  op: { burst: 200, perSec: 100 },
};
// Overridable through the environment so tests need not wait; config.ts is shared and read-only.
const envInt = (name: string, fallback: number) => {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n >= 1 ? n : fallback;
};
const MAX_CLIENTS = envInt("WS_MAX_CLIENTS", 400); // phones and screens only: the operator is never locked out
const heartbeatMs = () => envInt("WS_HEARTBEAT_MS", HEARTBEAT_MS);

function takeToken(c: Client & { bucket?: { tokens: number; at: number } }, now: number) {
  const { burst, perSec } = LIMITS[c.role];
  const b = (c.bucket ??= { tokens: burst, at: now });
  b.tokens = Math.min(burst, b.tokens + ((now - b.at) / 1000) * perSec);
  b.at = now;
  if (b.tokens < 1) return false;
  b.tokens -= 1;
  return true;
}

// Compare digests so the check takes the same time wherever the first difference is, whatever the lengths.
const sha = (s: string) => createHash("sha256").update(s).digest();
export const keyMatches = (given: string | null, expected: string) => given !== null && timingSafeEqual(sha(given), sha(expected));

// A browser on another site must not be able to drive /op through the operator's open tab.
function sameOrigin(req: http.IncomingMessage) {
  const origin = req.headers.origin;
  if (!origin) return true; // non-browser client
  try {
    const host = String(req.headers["x-forwarded-host"] ?? req.headers.host ?? "").split(",")[0]!.trim();
    return new URL(origin).host === host;
  } catch { return false; }
}

const isPlain = (m: unknown): m is Record<string, unknown> => typeof m === "object" && m !== null && !Array.isArray(m);
const OP_TYPES = new Set<string>(["shock", "run_futures", "trigger_blocked", "apply_defense", "show_diff", "kill_sandbox", "rewind", "reset", "autoplay", "add_test_customers"] satisfies OpMsg["t"][]);

/** Envelope check for operator messages: a plain object with a known `t` and only well-typed fields. null = ignore the message. handleOp stays as it is. */
export function normalizeOp(m: unknown): OpMsg | null {
  if (!isPlain(m) || typeof m.t !== "string" || !OP_TYPES.has(m.t)) return null;
  switch (m.t) {
    case "shock":
      if (m.text === undefined) return { t: "shock" };
      return typeof m.text === "string" ? { t: "shock", text: m.text } : null;
    case "rewind": return { t: "rewind", safetyOn: m.safetyOn === true };
    case "reset": return typeof m.seed === "number" && Number.isFinite(m.seed) ? { t: "reset", seed: m.seed } : { t: "reset" };
    case "autoplay": return { t: "autoplay", on: m.on === true };
    case "add_test_customers": return typeof m.n === "number" && Number.isFinite(m.n) ? { t: "add_test_customers", n: m.n } : { t: "add_test_customers" };
    default: return { t: m.t } as OpMsg; // run_futures, trigger_blocked, apply_defense, show_diff, kill_sandbox
  }
}

/** Same for phones: wrong-typed name, token or text means the message is ignored, not stringified into "[object Object]". */
export function normalizePhone(m: unknown): PhoneMsg | null {
  if (!isPlain(m) || typeof m.t !== "string") return null;
  switch (m.t) {
    case "join":
      if (typeof m.name !== "string" || (m.token !== undefined && typeof m.token !== "string")) return null;
      return { t: "join", name: m.name, hasPass: m.hasPass === true, ...(m.token !== undefined ? { token: m.token as string } : {}) };
    case "headline": return typeof m.text === "string" ? { t: "headline", text: m.text } : null;
    case "withdraw": return { t: "withdraw" };
    default: return null;
  }
}

function refuse(socket: Duplex, status: string) {
  socket.on("error", () => {});
  socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
}

export function attachWs(server: http.Server) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_WS_PAYLOAD });
  server.on("upgrade", (req, socket, head) => {
    try {
      const url = new URL(req.url ?? "/", "http://x");
      if (url.pathname !== "/ws") { socket.destroy(); return; }
      const role = url.searchParams.get("role");
      if (!ROLES.includes(role as Role)) { refuse(socket, "400 Bad Request"); return; } // unknown or missing role: never quietly a screen
      if (role === "op") {
        if ((OP_KEY && !keyMatches(url.searchParams.get("key"), OP_KEY)) || !sameOrigin(req)) { refuse(socket, "403 Forbidden"); return; }
      } else if (clients.size >= MAX_CLIENTS) { refuse(socket, "503 Service Unavailable"); return; }
      wss.handleUpgrade(req, socket, head, (ws) => {
        const c: Client = { ws, role: role as Role, alive: true, lastHeadlineAt: 0 };
        clients.add(c);
        send(c, c.role === "phone" ? slimFor(c) : { t: "state", world: state.world });
        ws.on("pong", () => { c.alive = true; });
        ws.on("message", (raw, isBinary) => {
          c.alive = true;
          if (!takeToken(c, Date.now())) {
            console.warn(`[server] ${c.role} connection flooding, dropped`);
            clients.delete(c);
            ws.terminate();
            return;
          }
          if (isBinary) return;
          try {
            let m: unknown;
            try { m = JSON.parse(String(raw)); } catch { return; }
            if (c.role === "op") {
              const op = normalizeOp(m);
              if (op) handleOp(op);
            } else if (c.role === "phone") {
              const msg = normalizePhone(m);
              if (msg) handlePhone(c, msg);
            } // screens only listen
          } catch (e) { logErr(`${c.role} message`)(e); }
        });
        ws.on("close", () => clients.delete(c));
        ws.on("error", () => clients.delete(c)); // e.g. an oversized frame: ws closes the socket itself
      });
    } catch (e) { logErr("upgrade")(e); socket.destroy(); }
  });
}

// Drop sockets that stopped answering pings (venue Wi-Fi), so they don't pile up.
export function startHeartbeat() {
  return setInterval(() => {
    for (const c of clients) {
      if (!c.alive) { c.ws.terminate(); clients.delete(c); continue; }
      c.alive = false;
      try { c.ws.ping(); } catch { /* socket already gone */ }
    }
  }, heartbeatMs());
}
