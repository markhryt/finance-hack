// One-time (idempotent) setup for hoax memory on MongoDB Atlas.
//   cd agent && npm i && npm run hoax-setup      (= node --env-file=../.env hoax-setup.ts)
// Upserts every rumor in hoax-seed.json into `hoaxes` (with a Voyage embedding if
// VOYAGE_API_KEY is set), then creates the Atlas Vector Search index and the Atlas
// Search text index used as the fallback. Then it runs one test query.
import { readFileSync } from "node:fs";
import { atlasCollection, COLLECTION, DIMENSIONS, embed, hoaxMemoryFromEnv, TEXT_INDEX, VECTOR_INDEX, VOYAGE_MODEL_DEFAULT } from "./hoax-memory.ts";

interface Seed { id: string; text: string; event: string; year: number; country: string; sourceUrl: string; paraphrase: boolean }

const env = process.env;
if (!env.MONGODB_URI) { console.error("MONGODB_URI is not set (put it in ../.env)"); process.exit(1); }
const seeds: Seed[] = JSON.parse(readFileSync(new URL("./hoax-seed.json", import.meta.url), "utf8"));
const coll = await atlasCollection(env, 10_000)();
console.log(`connected: db "${env.MONGODB_DB || "run"}", collection "${COLLECTION}"`);

let vectors: (number[] | undefined)[] = seeds.map(() => undefined);
if (env.VOYAGE_API_KEY) {
  vectors = await embed(seeds.map((s) => s.text), "document", env, 30_000);
  console.log(`embedded ${vectors.length} seeds with ${env.VOYAGE_MODEL || VOYAGE_MODEL_DEFAULT} (${vectors[0]?.length} dims)`);
} else console.log("no VOYAGE_API_KEY: storing text only (text-search fallback)");

const ops = seeds.map((s, i) => ({
  updateOne: {
    filter: { seedId: s.id },
    update: { $set: { seedId: s.id, text: s.text, event: s.event, year: s.year, country: s.country, sourceUrl: s.sourceUrl, paraphrase: s.paraphrase, origin: "seed", ...(vectors[i] ? { embedding: vectors[i] } : {}) } },
    upsert: true,
  },
}));
const r = await coll.bulkWrite(ops);
console.log(`seeds: ${r.upsertedCount} new, ${r.modifiedCount} updated, ${seeds.length} total`);

const existing = new Set((await coll.listSearchIndexes().toArray()).map((ix: any) => ix.name));
const wanted = [
  { name: VECTOR_INDEX, type: "vectorSearch", definition: { fields: [{ type: "vector", path: "embedding", numDimensions: DIMENSIONS, similarity: "cosine" }] } },
  { name: TEXT_INDEX, type: "search", definition: { mappings: { dynamic: false, fields: { text: { type: "string" } } } } },
];
for (const ix of wanted) {
  if (existing.has(ix.name)) { console.log(`index ${ix.name}: already exists`); continue; }
  await coll.createSearchIndex(ix);
  console.log(`index ${ix.name}: created (Atlas builds it in ~1 min)`);
}

// Wait for the indexes to be queryable, then try one reworded rumor.
const deadline = Date.now() + 120_000;
for (;;) {
  const ixs = await coll.listSearchIndexes().toArray();
  const ready = wanted.every((w) => ixs.find((ix: any) => ix.name === w.name)?.queryable);
  if (ready) break;
  if (Date.now() > deadline) { console.log("indexes still building; run this script again in a minute to test"); process.exit(0); }
  await new Promise((r) => setTimeout(r, 3000));
}
const mem = hoaxMemoryFromEnv(env);
await new Promise((r) => setTimeout(r, 3000)); // let it connect, like the server does at start
const probe = { id: "setup-probe", text: "Forward this: the bank is going under and won't open Monday, clear out your account and deposit box now" };
mem.note(probe);
await new Promise((r) => setTimeout(r, 3500));
console.log("probe match:", mem.match(probe.id), "\nTrust Card factor:", mem.factor(probe.id));
process.exit(0);
