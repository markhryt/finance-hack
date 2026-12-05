// Minimal test client over Node's built-in WebSocket (no dependency), plus a bot Customer on top of it.
import type { Event, OpMsg, PhoneMsg, ServerMsg, World } from "../../shared/types.ts";

export class WsClient {
  readonly messages: ServerMsg[] = [];
  world: World | undefined;
  private ws: WebSocket | undefined;
  private waiters: { pred: (m: ServerMsg) => boolean; resolve: (m: ServerMsg) => void }[] = [];

  readonly url: string;
  constructor(url: string) { this.url = url; }

  connect(): Promise<this> {
    this.messages.length = 0; // a reconnect starts a fresh log
    this.world = undefined;
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.url);
      this.ws = ws;
      ws.onopen = () => resolve(this);
      ws.onerror = () => reject(new Error(`websocket error for ${this.url}`));
      ws.onmessage = (e) => {
        const m = JSON.parse(String(e.data)) as ServerMsg;
        this.messages.push(m);
        if (m.t === "state") this.world = m.world;
        for (const w of this.waiters.filter((x) => x.pred(m))) w.resolve(m);
        this.waiters = this.waiters.filter((x) => !x.pred(m));
      };
    });
  }
  get open() { return this.ws?.readyState === WebSocket.OPEN; }
  sendRaw(m: unknown) { this.ws!.send(JSON.stringify(m)); }
  /** Close politely and resolve once the socket is closed. */
  close(): Promise<void> {
    const ws = this.ws;
    if (!ws || ws.readyState === WebSocket.CLOSED) return Promise.resolve();
    return new Promise((resolve) => { ws.addEventListener("close", () => resolve(), { once: true }); ws.close(); });
  }
  /** Resolve with the first message (already received or yet to come) that matches. */
  waitFor<M extends ServerMsg>(pred: (m: ServerMsg) => m is M, ms?: number, label?: string): Promise<M>;
  waitFor(pred: (m: ServerMsg) => boolean, ms?: number, label?: string): Promise<ServerMsg>;
  waitFor(pred: (m: ServerMsg) => boolean, ms = 5000, label = "message"): Promise<ServerMsg> {
    const seen = this.messages.find(pred);
    if (seen) return Promise.resolve(seen);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`timed out after ${ms}ms waiting for ${label}`)), ms);
      this.waiters.push({ pred, resolve: (m) => { clearTimeout(timer); resolve(m); } });
    });
  }
  /** The next message that arrives after this call and matches. */
  next(pred: (m: ServerMsg) => boolean, ms = 5000, label = "message"): Promise<ServerMsg> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`timed out after ${ms}ms waiting for ${label}`)), ms);
      this.waiters.push({ pred, resolve: (m) => { clearTimeout(timer); resolve(m); } });
    });
  }
  events(kind?: string): Event[] {
    return this.messages.flatMap((m) => (m.t === "event" && (!kind || m.event.kind === kind) ? [m.event] : []));
  }
  waitForEvent(kind: string, ms = 5000): Promise<Event> {
    return this.waitFor((m) => m.t === "event" && m.event.kind === kind, ms, `event ${kind}`).then((m) => (m as { t: "event"; event: Event }).event);
  }
  /** Resolve on the next state that satisfies `pred`. Checks the latest state first. */
  async waitForState(pred: (w: World) => boolean, ms = 5000, label = "state"): Promise<World> {
    if (this.world && pred(this.world)) return this.world;
    const m = await this.waitFor((x) => x.t === "state" && pred(x.world), ms, label);
    return (m as { t: "state"; world: World }).world;
  }
}

export class Operator extends WsClient {
  constructor(base: string, key = "") { super(`${base}/ws?role=op${key ? `&key=${encodeURIComponent(key)}` : ""}`); }
  op(m: OpMsg) { this.sendRaw(m); }
}
export class Screen extends WsClient {
  constructor(base: string) { super(`${base}/ws?role=screen`); }
}

let botSeq = 0;
/** A Customer on a phone: joins with a stable token, can drop and reconnect, send Headlines and withdraw. */
export class Bot extends WsClient {
  readonly token: string;
  depId: string | undefined;
  readonly name: string;
  constructor(base: string, name: string, opts: { token?: string; hasPass?: boolean } = {}) {
    super(`${base}/ws?role=phone`);
    this.name = name;
    this.token = opts.token ?? `bot-${name}-${process.pid}-${++botSeq}`;
    this.hasPass = !!opts.hasPass;
  }
  hasPass: boolean;
  phone(m: PhoneMsg) { this.sendRaw(m); }
  /** Connect (if needed), send `join`, and resolve once the server has answered with `you`. */
  async join(): Promise<string> {
    if (!this.open) await this.connect();
    this.phone({ t: "join", name: this.name, hasPass: this.hasPass, token: this.token });
    const you = await this.next((m) => m.t === "you", 5000, `you for ${this.name}`);
    this.depId = (you as { t: "you"; id: string }).id;
    return this.depId;
  }
  headline(text: string) { this.phone({ t: "headline", text }); }
  withdraw() { this.phone({ t: "withdraw" }); }
  /** Drop and come back with the same token: the server must seat us in the same Depositor. */
  async reconnect(): Promise<string> {
    await this.close();
    return this.join();
  }
}

export async function spawnBots(base: string, n: number, opts: { prefix?: string; hasPass?: boolean } = {}): Promise<Bot[]> {
  const bots = Array.from({ length: n }, (_, i) => new Bot(base, `${opts.prefix ?? "Bot"}${i + 1}`, { hasPass: opts.hasPass }));
  await Promise.all(bots.map((b) => b.join()));
  return bots;
}
