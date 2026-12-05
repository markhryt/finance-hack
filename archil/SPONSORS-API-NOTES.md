# Sponsor API notes (collected by Akhil's Claude, 3:36 PM)

Read from the official docs today by research agents. **Nothing here was run against a live API** (we had no keys). Lines marked UNCONFIRMED were not found stated on an official page. Test with a real key before relying on any of it.

## What has won these sponsor prizes before
Found real winners for You.com and Cognee only. Nothing found for MongoDB vector search or Archil.

- **You.com Agentic Hackathon 2025** ([source](https://you.com/resources/the-winners-of-the-you-com-agentic-hackathon-2025)): RAG Pipeline V2 (answers with citations for finance and legal teams), MINA (startup research assistant, Web Search central), Hacksmith (CLI feeding context to coding agents, Search + Contents), YouCredit (tax-credit claims, compliance checks).
- **Cognee, WeMakeDevs hackathon** ([source](https://archive.wemakedevs.org/hackathons/cognee/projects)): Lethe (on-call incident assistant; turns runbooks into a knowledge graph, then deletes a retired system and re-queries to prove it is gone), Classroom Memory (per-student memory, with a script proving the live Cloud calls), RealtyRecall (voice receptionist that remembers returning callers).

**The pattern (from two events, so a pattern, not proof):**
1. The sponsor's product is on the critical path. Remove it and the project breaks.
2. They use a distinctive feature, not the generic one.
3. They prove the usage live. Both Cognee winners showed a verification step.
4. A narrow, real user.
5. The sponsor's value is visible in the output itself: citations, a recalled caller.

For us that means: show the You.com citations or the memory match **on the Trust Card**, with the real milliseconds, and have it change the score.

---

## You.com Search API
- Key: sign up at https://you.com/platform, create keys at https://you.com/platform/api-keys. New accounts get $10 free credit, no card ([billing](https://you.com/docs/administration/billing.md)). Keys are scoped per product; a wrong scope returns `403 {"detail":"Missing required scopes"}`.
- Endpoint: `POST https://ydc-index.io/v1/search`, header `X-API-Key`, JSON body ([guide](https://you.com/docs/guides/search.md)).
- Body: `query` (required, supports `site:`), `count` (default 10, max 100), `freshness` (`day|week|month|year`), `country` (`US`), `include_domains` / `exclude_domains`.
- Response: results in `results.web[]`, each with `url`, `title`, `description`, `snippets[]`, `page_age`. Top-level `metadata.latency`.
- News: no separate endpoint. Same search with `"freshness":"day"`.
- Rate limit: 10 requests per second. Price $5 per 1,000 calls.
- Answer API (`POST https://api.you.com/v1/answer`, returns an answer with citations) has a median latency of 2.67 s: too slow for a 2 s timeout. Use Search on the hot path.
- UNCONFIRMED: one changelog line suggests some routes are GET-only. If POST returns 401, try GET with query-string parameters.

```js
// node 22, no SDK. Key in .env as YDC_API_KEY. Returns [] on timeout or any error: never blocks the demo.
export async function youSearch(query, { count = 5, freshness } = {}) {
  if (!process.env.YDC_API_KEY) return { results: [], ms: 0, skipped: true }
  const ctrl = new AbortController(), t0 = Date.now()
  const timer = setTimeout(() => ctrl.abort(), 2000)
  try {
    const res = await fetch('https://ydc-index.io/v1/search', {
      method: 'POST',
      headers: { 'X-API-Key': process.env.YDC_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, count, freshness }),
      signal: ctrl.signal,
    })
    if (!res.ok) return { results: [], ms: Date.now() - t0, error: res.status }
    const data = await res.json()
    const results = (data.results?.web ?? []).map((r) => ({ title: r.title, url: r.url, snippet: r.snippets?.[0] ?? r.description ?? '' }))
    return { results, ms: Date.now() - t0 }
  } catch { return { results: [], ms: Date.now() - t0, error: 'timeout' } }
  finally { clearTimeout(timer) }
}
```

**How to use it in the trust score:** search the headline's key claim (bank name + the claim). Count results whose title or snippet mentions the bank name. Add a factor like `{ label: "Web search: 0 of 5 results mention this bank", delta: -10, detail: "<top domains>, 412 ms via You.com" }`. If `skipped` or `error`, add nothing. Never invent a source.

---

## MongoDB Atlas Vector Search
The good news: **Atlas now makes the embeddings itself, on the free M0 tier**, so no model key is needed ([automated embedding](https://www.mongodb.com/docs/vector-search/crud-embeddings/automated-embedding.md), stated as generally available on Atlas).

- Free M0 cluster, then Connect > Drivers for the connection string. Add a database user and put the machine's IP on the access list ([quick start](https://www.mongodb.com/docs/vector-search/tutorials/quick-start.md)).
- Index definition: `{ fields: [{ type: "autoEmbed", modality: "text", path: "text", model: "voyage-4" }] }`.
- A new index takes about a minute to become queryable. Poll `listSearchIndexes` for `queryable: true`. **Create it before the rehearsal, not during the demo.**
- **Big gotcha: an M0 with no payment method allows only 3 auto-embedded queries per minute** ([models and limits](https://www.mongodb.com/docs/vector-search/crud-embeddings/automated-embedding/models.md)). Adding a card raises it to 2,000 per minute. With 3 per minute: one query per headline, cache the result, never query in a loop.
- `$vectorSearch` must be the first stage. A misspelled index name returns no results and no error.
- UNCONFIRMED: whether `queryable: true` means every document is already embedded; the exact query form (`query: { text: "..." }` in one page, `query: "..."` in another: try both).

```js
import { MongoClient } from 'mongodb'   // npm i mongodb ; MONGODB_URI in .env
const client = new MongoClient(process.env.MONGODB_URI)
const col = client.db('run').collection('rumors')

// One-time setup (run before the rehearsal):
await col.insertMany(KNOWN_RUMORS.map((text) => ({ text, seenAt: null })))
await col.createSearchIndex({ name: 'rumor_index', type: 'vectorSearch',
  definition: { fields: [{ type: 'autoEmbed', modality: 'text', path: 'text', model: 'voyage-4' }] } })

// Per headline (one call, wrap in a 2 s timeout, fall back to no factor):
const [top] = await col.aggregate([
  { $vectorSearch: { index: 'rumor_index', path: 'text', query: { text: headline }, numCandidates: 20, limit: 1 } },
  { $project: { _id: 0, text: 1, score: { $meta: 'vectorSearchScore' } } },
]).toArray()
// top = { text, score }  score is between 0 and 1
```

**How to use it:** if `top.score` is high (pick the cut-off by trying a few headlines), add a factor `{ label: "Matches a known rumor (0.91)", delta: -15, detail: top.text + ", 180 ms via Atlas Vector Search" }`. After the incident, insert the new headline so the replay after the rewind finds it (a newly inserted document is embedded asynchronously, so it may take some seconds to be findable: test this).

---

## Cognee Cloud (agent memory)
- Hosted, plain HTTP, no Python needed. Base URL is per tenant: `https://tenant-<id>.aws.cognee.ai` (copy the exact host from the API Keys page). Header `X-Api-Key` (docs also list `X-Tenant-Id`). [HTTP API](https://docs.cognee.ai/cognee-cloud/http-api)
- Sign up: https://platform.cognee.ai/sign-up. Free Standard plan, 100M tokens, no card ([pricing](https://www.cognee.ai/pricing)). A new workspace takes a couple of minutes; a waitlist can appear.
- Calls:
  - Add: `POST /api/v1/add`, multipart, `datasetName=rumors` and repeated `raw_data=<text>` fields.
  - Cognify: `POST /api/v1/cognify`, JSON `{"datasets":["rumors"]}`. Runs in the background by default; `run_in_background=false` blocks until done.
  - Search: `POST /api/v1/search`, JSON `{"query":"...","search_type":"CHUNKS"}` (also `GRAPH_COMPLETION`, `RAG_COMPLETION`, `SUMMARIES`).
  - Shortcuts: `POST /api/v1/remember` (add + cognify in one), `POST /api/v1/recall` with `{"query":"...","datasets":[...]}`.
- UNCONFIRMED: the response shapes (the docs show no success examples: log one real response first), how long cognify takes, whether search returns a similarity score, whether the LLM and embeddings are bundled.
- No JS SDK. Hosted MCP at `https://mcp.aws.cognee.ai/mcp` (account sign-in).
- Fit for us: `remember` each incident (headline, trust score, what RUN did, outcome), `recall` on the next headline. Because the timing and the response shape are unknown, Atlas is the safer pick for the hot path. Cognee suits the after-incident memory.

## Oasis
- Most likely Oasis HQ (https://joinoasis.com): a workspace where people and AI teammates work in rooms, with approvals and shared memory. UNCONFIRMED that this is the sponsor: check the link on the hackathon page.
- Docs: https://joinoasis.com/docs/llms-full.txt, OpenAPI at https://api.joinoasis.com/openapi.json.
- Smallest real integration (REST): key from https://joinoasis.com/settings/api, header `X-API-Key`, base `https://api.joinoasis.com/api/v1`. `GET /me/organization`, `GET /organizations/{org_id}/rooms`, then `POST /rooms/{room_id}/messages` with `{"content":"...","mentions":[...],"idempotency_key":"..."}`. The `mentions` format is UNCONFIRMED (see `RoomMessageCreate` in the OpenAPI file).
- Fit for us: after each incident RUN posts the incident report (headline, trust score, the move chosen, cash saved, the Archil checkpoint names) to a bank "risk desk" room, where a human or an AI teammate approves lifting the limits. That is the ladder's step 5 with a human in the loop. Needs a workspace, a room and a teammate set up by hand first.

## If there is time for only one
You.com Search. One fetch, a documented response shape, a free key with no card, and it lands on the Trust Card that is already on screen. Atlas vectors second (needs a cluster and an index built before the demo, and watch the 3 queries per minute limit).
