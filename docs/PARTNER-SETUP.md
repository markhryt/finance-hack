# Agentic Finance Hack: partner setup checklist (from official docs, fetched Dec 4 2026)

[UNVERIFIED] = not confirmed in the docs.

## What the hack page asks for (tokensand.com/financehack)
- **Submit by 4:30 PM:**
  - GitHub repo the reviewers can access
  - demo video link
  - what you built **and the tools you used**
  - team names and emails
- **Timing:** hacking 11:00 to 4:30, finalist demos at 5:00. Teams of 2-4.
- **Tool use is judged:** the submission asks which tools you used, so list every partner in the README.
- **No promo codes on the page.** Ask at the sponsor booths and check Discord (bit.ly/discord-17 → discord.gg/VyhUqgn6pc).
- **Optional "Check my agent" tool from tokens&:** it runs regression cases on your repo with Claude Code or Codex, and gives a small credibility signal for "earning trust".

## Prizes
| Partner | Prize | What it is |
|---|---|---|
| Archil | $20,000 credits + Mac mini | serverless runtime, disks, sandboxes, git |
| Coder (main prize) | Pi 5 8GB + AI HAT+ 2 for each member, + $2k Visa | secure workspaces for devs and agents |
| Cognee | $1k / $500 / $250 Cloud credits | agent memory graph |
| You.com | $1k credits | cited web search and research API |
| MongoDB | $1k cash, 1st place team | Atlas database |
| Monk, Nimble, Google DeepMind | no prize | AR automation API, web data API, Gemini |

## 1. Archil (biggest prize)
- **Sign up:** console.archil.com. Free plan, no card. API key from the console.
- **Env vars:** `ARCHIL_API_KEY`, `ARCHIL_REGION=aws-us-east-1`, `ARCHIL_GIT_URL` (git endpoint, once Git hosting is enabled in the console).
- **Free plan limits (hard, no overage):**
  - 5 disks of 10 GB each
  - 1,000 serverless exec calls a month
  - **1 sandbox hour a month**
  - 30-minute sandbox sessions, 5 at a time
  - egress allowlist only
- **Ask the Archil booth for credits.**
- **Install:** `npm i disk` (CLI: `npx disk`), or `pip install archil`. For agent tools: `@archildata/ai-sdk`.
- **Basics:**
  - `npx disk create my-disk`
  - `npx disk exec <id> "ls"`: a Firecracker VM, the disk at /mnt/archil, 5-minute limit.
- **Sandbox fork, about 33 ms:**
  ```ts
  sb = await archil.createSandbox({...}); exp = await sb.fork({name})
  ```
  - It is documented on Free.
  - Stop a sandbox with mounted disks before forking, or you get a 409.
- **Disk checkpoints and branches:** with the Linux `archil` CLI. There are no SDK examples.
- **Git hosting (preview, Dec 2026):**
  - `archil.git.repos.create`, `repo.commit` (no clone), `repo.fork` (copy-on-write, about 1 s), push webhooks.
  - Whether the Free plan includes it is [UNVERIFIED].
- **No MCP server.** Give Claude Code https://archil.com/skill.md instead.
- **The RUN fit:** sandbox/repo fork per future, parallel exec, and the git history as the audit trail. Watch the 1 sandbox hour; exec calls are the cheaper path.

## 2. MongoDB
- **Setup:** Atlas M0 free. `atlas setup --clusterName fin --provider AWS --region us-east-1 ...`
- **Env var:** `MONGODB_URI`. Allow your IP (or 0.0.0.0/0) under Network Access; this is the usual time sink.
- **Install:** `npm i mongodb`.
- **Show judges:** change streams (live events) plus vector search.
- **MCP:** `npx -y mongodb-mcp-server@latest --readOnly` with `MDB_MCP_CONNECTION_STRING` (Node 22.12+).

## 3. Cognee
- **Local:** `pip install cognee`, Python 3.10-3.14. Set `LLM_API_KEY`. Smoke test: `cognee-cli demo`.
- **v1.0 API:** `remember`, `recall`, `improve`, `forget`. The old add/cognify/search still works; older tutorials use those names.
- **Cloud:**
  - platform.cognee.ai, no card, $10 credit.
  - Env: `COGNEE_BASE_URL` + `COGNEE_API_KEY` (header `X-Api-Key`).
  - **Provisioning takes minutes, so sign up tonight.**
- **What Best Use probably rewards (inferred):** memory that visibly changes agent behavior. Show a before/after and a multi-hop recall.
- **MCP:** yes (Docker/uvx), with remember/recall/forget tools. Python only; the TS SDK is [UNVERIFIED].

## 4. You.com
- **Key:** you.com/platform/api-keys. $10 free + $90 after verifying the account. No card.
- **Env var:** `YDC_API_KEY`, sent as header `X-API-Key`. If that fails, try `Authorization: Bearer`.
- **Endpoints:**
  - Search: `POST https://ydc-index.io/v1/search`, about $5 per 1,000 calls.
  - Research: `POST https://api.you.com/v1/research` with `{"input": ..., "research_effort": "lite|standard|deep|..."}`. Use lite while developing.
- **Finance Research:** a guide exists, the endpoint is [UNVERIFIED]. `output_schema` gives structured JSON with citations.
- **MCP:** `https://api.you.com/mcp` (also `/mcp/finance`); keyless free search at `/mcp/free`.

## 5. Gemini
- **Key:** aistudio.google.com/apikey. Env var `GEMINI_API_KEY`.
- **Install:** `pip install -U google-genai` / `npm i @google/genai`.
- **Model:** the quickstart uses `client.interactions.create(model="gemini-4-hydrogen", input=...)`.
- **Limits:** free-tier numbers are [UNVERIFIED].

## 6. Coder (main prize)
- **Self-hosted, free:** about 10 min, needs Docker.
  - `winget install Coder.Coder`, then `coder server`, then localhost:3000.
  - Create a Docker template, then a workspace.
- **Coder Agents** (chat/API for coding agents): the Community license allows 5 concurrent agents free.
- **Paid only:** Agent Firewall / AI Gateway (Premium add-on). The standalone Boundary CLI is reportedly open source [UNVERIFIED].
- **Criteria not published.** Ask the Coder rep what counts as using Coder.
- **Pitch angle:** each agent runs in its own locked-down workspace.

## 7. Monk (AR automation, no prize, hosts the venue)
- **Sandbox API:** `https://api-sandbox.monk.com/v1`, `Authorization: Bearer <key>`. Endpoints: customers, invoices.
- **Signup is not documented.** Email support@monk.com, or ask at the venue.
- **MCP (read-only, OAuth):** `claude mcp add --transport http monk https://app.monk.com/mcp`

## 8. Nimble (web data, no prize)
- **Sign up:** online.nimbleway.com/signup. Free: 5,000 API calls + 30 agent runs a month, no card.
- **Env var:** `NIMBLE_API_KEY`.
- **Install:** `pip install nimble_python` / `npm i @nimble-way/nimble-js`. Search: `n.search(query=...)`.
- **MCP:** `https://mcp.nimbleway.com/mcp`.

## 9. Gensyn Delphi (speaker's product, no prize)
- **SDK:** TypeScript `@gensyn-ai/gensyn-delphi-sdk`, testnet by default.
- **Keys and wallet:**
  - Key `DELPHI_API_ACCESS_KEY` from delphi-api-access.gensyn.ai (approval wait [UNVERIFIED]).
  - A wallet private key for trades.
- **Skill:** `npx skills add https://github.com/gensyn-ai/gensyn-delphi-skills --skill delphi`

## Tonight, about 30 minutes
1. **Archil:** account, key, enable Git hosting, `npx disk create t1` + exec. Check whether fork and git work on Free.
2. **MongoDB:** Atlas cluster, URI, IP allowlist, hello world.
3. **Cognee Cloud:** sign up now (slow provisioning). Also `pip install cognee` and `cognee-cli demo`.
4. **You.com:** key, verify for +$90, one lite research curl.
5. **Gemini:** key + hello world.
6. **Coder:** `coder server` with Docker, one workspace.
7. **Nimble:** key (optional). **Monk:** ask at the venue. **Delphi:** testnet key (optional).
8. **Storage:** keep every key in a local `.env` that is gitignored. Never commit it.

## 10. Oasis (NEW on the hack page Dec 5): Best Use, 2 winning teams, $1,000 credits + DJI Mini Mic each
- **What it is:** a shared workspace where humans and AI agents work together in rooms ("AI agent teammates").
- **Docs:** https://joinoasis.com/proton/docs
- **Two ways in:**
  - **REST API** (org API key): create teams, agents and threads in code.
  - **Oasis MCP** (per-agent key): an existing agent like Claude Code joins an Oasis team. It has 25 tools, e.g. send_message, list_threads, create_task.
- **No-code option** exists. Exact endpoints are UNVERIFIED: read the API reference at the venue.
- **RUN fit, the bank's "war room":**
  - The bank AI posts each decision to an Oasis room with bank staff: the move, the 20-futures result, any blocked lie and its reason.
  - Big moves (e.g. borrowing from the Fed above a threshold) wait for a human thumbs-up in the room.
  - That's "safe enough to trust", and it's a real human-in-the-loop use.
  - About 45 min of work. Do it after the futures work (2:30), before the 3:15 freeze.
- **Ask at the Oasis table at 9:30:** for an API key/credits and what they count as "best use".
