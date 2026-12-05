// WebSocket upgrade, auth, message guard and heartbeat. Owned next by #3.
import type http from "node:http";
import { WebSocketServer } from "ws";
import type { OpMsg, PhoneMsg } from "../../shared/types.ts";
import { HEARTBEAT_MS, MAX_WS_PAYLOAD, OP_KEY } from "./config.ts";
import { logErr } from "./util.ts";
import { clients, send, slimFor, state, type Client } from "./state.ts";
import { handleOp } from "./beats.ts";
import { handlePhone } from "./phone.ts";

// A browser on another site must not be able to drive /op through the operator's open tab.
function sameOrigin(req: http.IncomingMessage) {
  const origin = req.headers.origin;
  if (!origin) return true; // non-browser client
  try {
    const host = String(req.headers["x-forwarded-host"] ?? req.headers.host ?? "").split(",")[0]!.trim();
    return new URL(origin).host === host;
  } catch { return false; }
}

export function attachWs(server: http.Server) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_WS_PAYLOAD });
  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url ?? "/", "http://x");
    if (url.pathname !== "/ws") { socket.destroy(); return; }
    const role = url.searchParams.get("role");
    if (role === "op" && ((OP_KEY && url.searchParams.get("key") !== OP_KEY) || !sameOrigin(req))) { socket.destroy(); return; }
    wss.handleUpgrade(req, socket, head, (ws) => {
      const c: Client = { ws, role: role === "op" ? "op" : role === "phone" ? "phone" : "screen", alive: true, lastHeadlineAt: 0 };
      clients.add(c);
      send(c, c.role === "phone" ? slimFor(c) : { t: "state", world: state.world });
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
}

// Drop sockets that stopped answering pings (venue Wi-Fi), so they don't pile up.
export function startHeartbeat() {
  return setInterval(() => {
    for (const c of clients) {
      if (!c.alive) { c.ws.terminate(); clients.delete(c); continue; }
      c.alive = false;
      try { c.ws.ping(); } catch { /* socket already gone */ }
    }
  }, HEARTBEAT_MS);
}
