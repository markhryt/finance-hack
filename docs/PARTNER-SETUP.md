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

## 1. Archil (PRIMARY SPONSOR — Free plan until upgraded)
- **Plan / Usage:** **Free plan (measured):** 5 concurrent sandboxes, 1,000 exec calls, 1 sandbox-hour; "unlimited" was never confirmed. Ask Hunter for an upgrade, count calls, and keep about 100 in reserve for the stage.
- **Env vars:** `ARCHIL_API_KEY`, `ARCHIL_REGION=aws-us-east-1` (optional: `ARCHIL_GIT_URL` if Git hosting is enabled).
- **Install:** `npm i disk` (Node 22.19+, CLI: `npx disk`), or `pip install archil`. For agent tools: `@archildata/ai-sdk`.
- **Core primitives we use for real in RUN:**
  - **Shared bank disk:** `npx disk create bank-disk` / `archil.getDisk(id)` — stores bank state, accounts, news feed, and decisions.
  - **20 real parallel futures:**
    - Sandbox forks (`sb.fork({name})`) are NOT what we use: a mounted sandbox must be stopped first (`409 sandbox_fork_mounted`), forks re-mount the same bank disk, Free caps sandboxes at 5, and it was never benchmarked.
    - Parallel serverless Firecracker exec: `disk.exec("...")` / `npx disk exec <id> "..."` (disk mounted at `/mnt/archil`, returns measured `timing`).
    - Measured path for the live 3D 5×4 grid: 20 parallel `disk.exec` (see `archil/PLAN.md`).
  - **Real checkpoints & rewind branches:** checkpoint = `archil checkpoints create /mnt/archil <name>` run inside a `disk.exec` (no persistent sandbox); branch = SDK `disk.createBranch({ name, fromCheckpoint })`. Use unique names per run (cannot be deleted).
  - **Real checkpoint diff:** `GET /api/disks/{id}/checkpoints/{from}/diff/{to}?branch=` (same branch only; retry on `503 checkpoint_not_flushed`; fetch file contents via S3 `GetObject` / disk read).
  - **Live Kill Test:** kill RUN's mounted Archil sandbox mid-crisis and boot a fresh sandbox on the same disk -> `0 decisions lost`.
- **No MCP server.** Give Claude Code https://archil.com/skill.md instead.

---

> **NOTE ON SPONSORS 2–10 BELOW (PRIORITY ORDER):**
> Per `START-HERE.md` and `status/decisions.md`, **#1 is the Live Demo + Banger 3D Look**, **#2 is real Archil (Free plan)**, and **#3 (LAST) is extra backend functionality / extra sponsors**. Only wire You.com / LLM / MongoDB / Cognee / Coder / Oasis if they take minutes and NEVER risk slowing down the 3D screen or Archil!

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

## Quick Setup Checklist (Demo-First)
1. **Archil (REQUIRED — Free plan):** put `ARCHIL_API_KEY` + `ARCHIL_REGION=aws-us-east-1` in `.env`, run `npm i disk`, test `npx disk create bank-disk`, 20 parallel `disk.exec`, checkpoint inside an exec, `disk.createBranch`, REST diff.
2. **Optional / Last Priority only:** You.com (`YDC_API_KEY`) or Gemini/Claude key if used for optional polish — never block the 3D screen or Archil on them.
3. **Storage:** keep every key in a local `.env` that is gitignored. Never commit it.

## 10. Oasis (OPTIONAL / DEFERRED — not on critical path)
- **Note:** Oasis is not listed on the public Luma sponsor page and is **cut/deferred** under our demo-first priority order unless the 3D screen + all 6 Archil beats are 100% locked early.
- **Docs:** https://joinoasis.com/proton/docs
