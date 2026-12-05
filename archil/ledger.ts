// RUN's decision ledger on MongoDB Atlas: the independent auditor.
//
// Archil is the source of truth (decisions live on the disk and in the worker sandbox).
// Every RUN beat is ALSO written here as { runId, attack, seq, kind, data, tick, at }, so at the
// kill beat we can count this attack's decisions in a second, independent store.
//
// Rules: never awaited on the demo path, never throws. Writes are buffered and sent with one
// insertMany every ~500 ms (the free cluster caps at 100 ops/s).
// Env: MONGODB_URI, MONGODB_DB (default "run"), MONGO=off. Missing URI, MONGO=off or no
// `mongodb` package → disabled: logs once, every call is a no-op.

export interface LedgerDoc {
  runId: string;
  attack: string;
  seq: number;
  kind: string;
  data: Record<string, unknown>;
  tick: number;
  at: Date;
}

/** The slice of a MongoDB collection we use, so tests can pass a fake. */
export interface LedgerCollection {
  insertMany(docs: LedgerDoc[], opts?: { ordered?: boolean }): Promise<unknown>;
  countDocuments(filter: Record<string, unknown>, opts?: { maxTimeMS?: number }): Promise<number>;
  createIndex?(spec: Record<string, 1 | -1>): Promise<unknown>;
}

export type LedgerMode = "live" | "off" | "timeout";
export interface LedgerCheck { ledgerMode: LedgerMode; ledgerCount?: number; ledgerExpected?: number }

const MAX_BUFFER = 2000; // Atlas unreachable for a long time: drop the oldest instead of growing forever
const log = (...a: unknown[]) => console.log("[ledger]", ...a);

export class Ledger {
  readonly enabled: boolean;
  private coll: Promise<LedgerCollection | null>;
  private buf: LedgerDoc[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inflight: Promise<void> = Promise.resolve();
  private seqs = new Map<string, number>();
  private warned = false;
  private flushMs: number;

  constructor(opts: { collection?: LedgerCollection | Promise<LedgerCollection | null> | null; flushMs?: number } = {}) {
    this.enabled = !!opts.collection;
    this.coll = Promise.resolve(opts.collection ?? null).catch(() => null);
    this.flushMs = opts.flushMs ?? 500;
  }

  /** Queue one ledger entry. Sync, never throws, never blocks. */
  record(runId: string, attack: string, kind: string, data: Record<string, unknown> = {}, tick = 0) {
    if (!this.enabled) return;
    try {
      const key = `${runId}|${attack}`;
      const seq = (this.seqs.get(key) ?? 0) + 1;
      this.seqs.set(key, seq);
      this.buf.push({ runId, attack, seq, kind, data: plain(data), tick, at: new Date() });
      if (this.buf.length > MAX_BUFFER) this.buf.splice(0, this.buf.length - MAX_BUFFER);
      if (!this.timer) {
        this.timer = setTimeout(() => { this.timer = null; void this.flush(); }, this.flushMs);
        this.timer.unref?.();
      }
    } catch (e) {
      this.warn("record", e);
    }
  }

  /** Send everything buffered now. Resolves when sent (or failed); never rejects. */
  flush(): Promise<void> {
    if (!this.enabled) return Promise.resolve();
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    const docs = this.buf.splice(0);
    // Chain so batches land in order and a count after flush() sees every earlier write.
    this.inflight = this.inflight.then(async () => {
      if (!docs.length) return;
      try {
        const c = await this.coll;
        if (!c) return;
        await c.insertMany(docs, { ordered: false });
      } catch (e) {
        this.warn(`insertMany (${docs.length} docs dropped)`, e);
      }
    });
    return this.inflight;
  }

  /**
   * The kill-beat check: how many `kind` entries the ledger holds for this attack.
   * Flushes first, then counts, all inside `timeoutMs`. Never rejects.
   */
  async check(runId: string, attack: string, kind: string, expected: number, timeoutMs = 1500): Promise<LedgerCheck> {
    if (!this.enabled) return { ledgerMode: "off" };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<LedgerCheck>((r) => { timer = setTimeout(() => r({ ledgerMode: "timeout" }), timeoutMs); });
    const work = (async (): Promise<LedgerCheck> => {
      await this.flush();
      const c = await this.coll;
      if (!c) return { ledgerMode: "off" };
      const n = await c.countDocuments({ runId, attack, kind }, { maxTimeMS: timeoutMs });
      return { ledgerMode: "live", ledgerCount: n, ledgerExpected: expected };
    })().catch((e): LedgerCheck => { this.warn("countDocuments", e); return { ledgerMode: "timeout" }; });
    try {
      return await Promise.race([work, timeout]);
    } finally {
      clearTimeout(timer);
    }
  }

  private warn(what: string, e: unknown) {
    // One line per failure kind is enough; the demo must not drown in logs.
    if (this.warned && what.startsWith("insertMany")) return;
    if (what.startsWith("insertMany")) this.warned = true;
    log(`${what} failed:`, String(e).slice(0, 200));
  }
}

/** JSON-safe copy (drops functions/undefined, cuts cycles). */
function plain(d: Record<string, unknown>): Record<string, unknown> {
  try { return JSON.parse(JSON.stringify(d)) ?? {}; } catch { return {}; }
}

/** Connect to Atlas from env. Returns null (disabled) when not configured or the driver is missing. */
export async function connectFromEnv(env: NodeJS.ProcessEnv = process.env): Promise<{ coll: LedgerCollection; close: () => Promise<void> } | null> {
  if (env.MONGO === "off" || !env.MONGODB_URI) return null;
  let mongo: typeof import("mongodb");
  try {
    mongo = await import("mongodb");
  } catch {
    log("`mongodb` package not installed: ledger disabled");
    return null;
  }
  const client = new mongo.MongoClient(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000, appName: "run-ledger" });
  await client.connect();
  const coll = client.db(env.MONGODB_DB || "run").collection<LedgerDoc>("ledger");
  return { coll: coll as unknown as LedgerCollection, close: () => client.close() };
}

/** The engine's ledger: connects lazily in the background, disabled when not configured. */
export function openLedger(env: NodeJS.ProcessEnv = process.env): Ledger {
  if (env.MONGO === "off" || !env.MONGODB_URI) {
    log(env.MONGO === "off" ? "MONGO=off: ledger disabled" : "no MONGODB_URI: ledger disabled");
    return new Ledger();
  }
  const coll = connectFromEnv(env)
    .then((c) => {
      if (!c) return null;
      log(`connected (db ${env.MONGODB_DB || "run"}, collection ledger)`);
      c.coll.createIndex?.({ runId: 1, attack: 1 })?.catch((e) => log("createIndex:", String(e).slice(0, 200)));
      return c.coll;
    })
    .catch((e) => { log("connect failed, ledger off:", String(e).slice(0, 200)); return null; });
  return new Ledger({ collection: coll });
}
