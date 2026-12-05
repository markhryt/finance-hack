// Hoax memory: "have we seen this rumor before?"
//
// A MongoDB Atlas collection (`hoaxes`) holds past bank-run rumors (agent/hoax-seed.json,
// each with a checked source) plus every fake headline RUN has caught on this stage.
// When a new post shows up, the Brain calls note(post): one fire-and-forget lookup
// (Voyage embedding -> Atlas $vectorSearch, or Atlas Search moreLikeThis without a
// Voyage key). The result lands in a cache keyed by post id; trustScore() only reads
// that cache, so it stays synchronous. If the lookup is slow, fails, or the feature is
// off, the "Matches known hoax" factor is simply absent. Nothing here throws or blocks.
//
// Env: MONGODB_URI, MONGODB_DB (default "run"), VOYAGE_API_KEY, VOYAGE_MODEL,
//      MONGO=off (disable), HOAX_MIN (vector score, default 0.80), HOAX_TEXT_MIN (Atlas Search score, default 3).

import { fileURLToPath } from "node:url";

export interface HoaxMatch {
  similarity: number;           // vector: Atlas vectorSearchScore 0..1; text: Atlas searchScore (unbounded)
  mode: "vector" | "text";
  text: string;
  event: string;
  year?: number;
  country?: string;
  sourceUrl?: string;
  origin?: "seed" | "stage";
}
export type LookupFn = (text: string) => Promise<HoaxMatch | null>;
export type LearnFn = (text: string, source: string) => Promise<void>;
export interface HoaxFactor { label: string; delta: number; detail: string }
interface PostLike { id: string; text: string; poster?: string }

export const HOAX_DELTA = -35;
export const VOYAGE_MODEL_DEFAULT = "voyage-4-lite"; // 1024 dims by default
export const DIMENSIONS = 1024;
export const COLLECTION = "hoaxes";
export const VECTOR_INDEX = "hoax_vector";
export const TEXT_INDEX = "hoax_text";
const MAX_LOOKUPS_PER_INCIDENT = 12; // caps Voyage/Atlas calls if the sim posts a lot of news

const log = (...a: unknown[]) => console.log("[hoax-memory]", ...a);
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const num = (v: string | undefined, d: number) => (v && Number.isFinite(Number(v)) ? Number(v) : d);

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let t: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, rej) => { t = setTimeout(() => rej(new Error(`timeout ${ms} ms`)), ms); t.unref?.(); });
  return Promise.race([p, timeout]).finally(() => clearTimeout(t));
}

export interface HoaxMemoryOptions {
  lookup?: LookupFn | null;   // null/undefined = disabled
  learn?: LearnFn | null;
  timeoutMs?: number;         // overall lookup budget (default 3000)
  minVector?: number;
  minText?: number;
}

export class HoaxMemory {
  private init: (() => HoaxMemoryOptions) | null;
  private lookupFn: LookupFn | null = null;
  private learnFn: LearnFn | null = null;
  private timeoutMs = 3000;
  private minVector = 0.8;
  private minText = 3;
  private cache = new Map<string, HoaxMatch | null>();
  private pending = new Set<string>();
  private learned = new Set<string>();
  private started = 0;
  private generation = 0;

  /** Pass options, or a function that builds them on first use (so env is read after .env has loaded). */
  constructor(opts: HoaxMemoryOptions | (() => HoaxMemoryOptions) = {}) {
    this.init = typeof opts === "function" ? opts : () => opts;
  }

  private ready(): void {
    if (!this.init) return;
    const make = this.init;
    this.init = null;
    let o: HoaxMemoryOptions = {};
    try { o = make(); } catch (e) { log(`off (setup failed: ${String((e as Error)?.message ?? e).slice(0, 120)})`); }
    this.lookupFn = o.lookup ?? null;
    this.learnFn = o.learn ?? null;
    this.timeoutMs = o.timeoutMs ?? 3000;
    this.minVector = o.minVector ?? 0.8;
    this.minText = o.minText ?? 3;
  }

  get enabled(): boolean { this.ready(); return !!this.lookupFn; }

  /** Start a lookup for this post if we haven't yet. Never awaits, never throws. */
  note(post: PostLike): void {
    this.ready();
    if (!this.lookupFn || !post?.id || !post.text) return;
    if (this.cache.has(post.id) || this.pending.has(post.id) || this.started >= MAX_LOOKUPS_PER_INCIDENT) return;
    this.pending.add(post.id);
    this.started++;
    const gen = this.generation;
    const t0 = Date.now();
    const lookup = this.lookupFn;
    // Start on the next turn of the event loop so even the lookup's synchronous setup stays out of the tick.
    const p = new Promise<void>((r) => setImmediate(r)).then(() => lookup(post.text));
    withTimeout(p, this.timeoutMs)
      .then((m) => {
        if (gen !== this.generation) return;
        this.cache.set(post.id, m ?? null);
        if (m) log(`${post.id}: ${m.mode} ${m.similarity.toFixed(2)} vs "${clip(m.text, 50)}" (${Date.now() - t0} ms)`);
      })
      .catch((e) => {
        if (gen !== this.generation) return;
        this.cache.set(post.id, null);
        log(`${post.id}: lookup failed (${String(e?.message ?? e).slice(0, 120)})`);
      })
      .finally(() => { if (gen === this.generation) this.pending.delete(post.id); });
  }

  /** Raw cached result for a post (null if none or not back yet). No threshold applied. */
  match(postId: string): HoaxMatch | null {
    return this.cache.get(postId) ?? null;
  }

  /** The Trust Card factor, or null. Synchronous: reads the cache only. */
  factor(postId: string): HoaxFactor | null {
    const m = this.match(postId);
    if (!m) return null;
    const min = m.mode === "vector" ? this.minVector : this.minText;
    if (!(m.similarity >= min)) return null;
    const where = m.origin === "stage" ? m.event : `${m.event}${m.year ? `, ${m.year}` : ""}`;
    const how = m.mode === "vector" ? (m.similarity >= 0.99 ? "same as" : m.similarity >= 0.9 ? "reworded from" : "like") : "reworded from";
    const score = m.mode === "vector" ? `${m.similarity.toFixed(2)} match` : "text match";
    return { label: "Matches known hoax", delta: HOAX_DELTA, detail: `${score}: ${how} "${clip(m.text, 80)}" (${where})` };
  }

  /** Remember a caught fake headline so a reworded retry or a rewind replay matches it. Fire-and-forget. */
  learn(text: string, source: string): void {
    this.ready();
    if (!this.learnFn || !text || this.learned.has(text)) return;
    this.learned.add(text);
    const learn = this.learnFn;
    const p = new Promise<void>((r) => setImmediate(r)).then(() => learn(text, source));
    withTimeout(p, 5000)
      .then(() => log(`learned "${clip(text, 50)}" (${source})`))
      .catch((e) => { this.learned.delete(text); log(`learn failed (${String(e?.message ?? e).slice(0, 120)})`); });
  }

  /** New attack / reset: forget per-post results (in-flight lookups are ignored when they land). */
  clear(): void {
    this.generation++;
    this.cache.clear();
    this.pending.clear();
    this.started = 0;
  }
}

// ── Voyage embeddings (also used by hoax-setup.ts) ───────────────────────────

export async function embed(texts: string[], inputType: "query" | "document", env: NodeJS.ProcessEnv = process.env, timeoutMs = 2000): Promise<number[][]> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch("https://api.voyageai.com/v1/embeddings", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.VOYAGE_API_KEY}` },
      body: JSON.stringify({ input: texts, model: env.VOYAGE_MODEL || VOYAGE_MODEL_DEFAULT, input_type: inputType, output_dimension: DIMENSIONS }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`voyage ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const body = (await res.json()) as { data: { embedding: number[]; index: number }[] };
    return body.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
  } finally {
    clearTimeout(t);
  }
}

// ── Atlas backend ────────────────────────────────────────────────────────────

/** Connect lazily to the `hoaxes` collection. Rejects if the driver is missing or Atlas is unreachable. */
export function atlasCollection(env: NodeJS.ProcessEnv = process.env, timeoutMs = 2500) {
  let p: Promise<any> | null = null;
  return (): Promise<any> => {
    p ??= (async () => {
      const { MongoClient } = await import("mongodb");
      const client = new MongoClient(env.MONGODB_URI!, { serverSelectionTimeoutMS: timeoutMs, connectTimeoutMS: timeoutMs, appName: "run-hoax-memory" });
      await client.connect();
      return client.db(env.MONGODB_DB || "run").collection(COLLECTION);
    })().catch((e) => { p = null; throw e; });
    return p;
  };
}

const PROJECT = { _id: 0, text: 1, event: 1, year: 1, country: 1, sourceUrl: 1, origin: 1 };

function atlasBackend(env: NodeJS.ProcessEnv): { lookup: LookupFn; learn: LearnFn; warm: () => void } {
  const coll = atlasCollection(env);
  const hasVoyage = !!env.VOYAGE_API_KEY;

  const textLookup = async (text: string): Promise<HoaxMatch | null> => {
    const [doc] = await (await coll())
      .aggregate([
        { $search: { index: TEXT_INDEX, moreLikeThis: { like: { text } } } },
        { $limit: 1 },
        { $project: { ...PROJECT, score: { $meta: "searchScore" } } },
      ])
      .toArray();
    return doc ? { ...doc, similarity: doc.score, mode: "text" } : null;
  };

  const vectorLookup = async (text: string): Promise<HoaxMatch | null> => {
    const [queryVector] = await embed([text], "query", env);
    const [doc] = await (await coll())
      .aggregate([
        { $vectorSearch: { index: VECTOR_INDEX, path: "embedding", queryVector, numCandidates: 50, limit: 1 } },
        { $project: { ...PROJECT, score: { $meta: "vectorSearchScore" } } },
      ])
      .toArray();
    return doc ? { ...doc, similarity: doc.score, mode: "vector" } : null;
  };

  return {
    // Connect at server start so the first headline doesn't pay the cold Atlas handshake.
    warm: () => { coll().then(() => log("Atlas connected"), (e) => log(`Atlas not reachable yet (${String(e?.message ?? e).slice(0, 120)})`)); },
    lookup: async (text) => {
      if (!hasVoyage) return textLookup(text);
      try { return await vectorLookup(text); } catch (e) {
        log(`vector lookup failed, trying text match (${String((e as Error)?.message ?? e).slice(0, 100)})`);
        return textLookup(text);
      }
    },
    learn: async (text, source) => {
      const embedding = hasVoyage ? (await embed([text], "document", env).catch(() => [undefined]))[0] : undefined;
      await (await coll()).updateOne(
        { text },
        { $set: { text, event: source, year: new Date().getFullYear(), origin: "stage", ...(embedding ? { embedding } : {}) } },
        { upsert: true },
      );
    },
  };
}

function optionsFromEnv(env: NodeJS.ProcessEnv): HoaxMemoryOptions {
  if (env.MONGO === "off" || !env.MONGODB_URI) {
    log(`off (${env.MONGO === "off" ? "MONGO=off" : "no MONGODB_URI"}); Trust Card runs without "Matches known hoax"`);
    return {};
  }
  const { lookup, learn, warm } = atlasBackend(env);
  warm();
  log(`on: Atlas db "${env.MONGODB_DB || "run"}", ${env.VOYAGE_API_KEY ? `vector search (${env.VOYAGE_MODEL || VOYAGE_MODEL_DEFAULT})` : "text search (no VOYAGE_API_KEY)"}`);
  return { lookup, learn, minVector: num(env.HOAX_MIN, 0.8), minText: num(env.HOAX_TEXT_MIN, 3) };
}

/** Build the memory from env. Disabled (and says so once) when MONGO=off or MONGODB_URI is missing. */
export function hoaxMemoryFromEnv(env: NodeJS.ProcessEnv = process.env): HoaxMemory {
  return new HoaxMemory(optionsFromEnv(env));
}

/** Fill unset vars from the repo's .env (same rule as archil/config.ts), in case the server didn't load it. */
function loadDotEnv() {
  try { process.loadEnvFile(fileURLToPath(new URL("../.env", import.meta.url))); } catch { /* no .env: fine */ }
}

/**
 * The shared instance the Brain and trustScore use by default. Built on first use (the
 * first tick), not at import: the server imports agent/ before archil/config.ts loads .env.
 */
export const hoaxMemory: HoaxMemory = new HoaxMemory(() => {
  loadDotEnv();
  // Under `node --test` stay off unless asked (MONGO=on), so no test opens an Atlas connection that keeps it alive.
  if (process.env.NODE_TEST_CONTEXT && process.env.MONGO !== "on") return optionsFromEnv({ MONGO: "off" });
  return optionsFromEnv(process.env);
});
