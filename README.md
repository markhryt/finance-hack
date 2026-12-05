# RUN

**The bank's AI bodyguard against fake-news stampedes — powered by Archil.**

> Research shows one 30-word fake headline can make every AI trading agent sell at once. The next bank run won't start with panic — it'll start with a lie. RUN lives on a shared Archil disk, traces the lie, forks **20 real parallel Archil futures** to pick the winning defense, blocks dishonest statements, survives having its own sandbox killed live, and rewinds via an Archil branch to prove what happens without it.

Built at the **Agentic Finance Hack** (tokens&, NYC, Dec 5 2026). Theme: *agents bold enough to act, safe enough to trust.*

---

## 1. The problem

Millions of people now let AI agents manage their money. Those agents **read the same news feeds and run on the same few AI models**. So one fake headline doesn't fool one person — it fools **all the agents at the same second**, and they all pull money out at once.

- **Banks can't respond that fast.** A human statement takes hours; an agent stampede takes minutes.
- **Safety systems were built for humans.** In research simulations, the stock exchange's emergency pause never triggered during an agent stampede.
- **The "fast" answer is a lie.** "All deposits are guaranteed" calms people briefly, then collapses trust and triggers a fatal second run.
- **Banks can't tell good agents from bad ones**, so today they just block all of them.

---

## 2. Why this is real now (checked evidence)

| Evidence | What it says | Source |
|---|---|---|
| **Fed Governor Michael Barr, Nov 16 2026** | AI agents could "autonomously move funds at high speed, potentially accelerating runs that unfold in minutes"; big banks have seen AI agents in retail accounts without verified authenticity or consent | [Bloomberg Law](https://news.bloomberglaw.com/banking-law/feds-barr-says-ai-agents-could-fuel-future-bank-runs), [CoinDesk](https://www.coindesk.com/business/2026/11/17/fed-governor-michael-barr-warns-ai-agents-could-trigger-bank-runs-in-minutes), [American Banker](https://www.americanbanker.com/external-article/fed-s-barr-says-ai-agents-could-fuel-future-bank-runs) |
| **"Trading Agents or Market Crashers?"** (Wang & Saxena, Sep 2026) | One fake headline crashed a simulated market in **all runs with 400 LLM agents**. The exchange's pause **started in no headline run**. Only halts and loss limits **outside the model** removed the crash. | [arXiv 2609.19705](https://arxiv.org/abs/2609.19705) |
| **"Fake News, Real Crashes"** (Oct 2026) | Fabricated news fooled agents 62% of the time; **two 30-word templates worked 100%** on all 15 stocks. Removing "BREAKING" and the named source dropped success **from 100% to 0%**. | [arXiv 2610.26438](https://arxiv.org/abs/2610.26438) |
| **US banks blocking AI agents** (Oct–Nov 2026) | Citi restricts agents (FT); JPMorgan and Schwab block them; banks updated terms shifting liability to customers | [FT](https://x.com/FT/status/2111111006105571811), [Bloomberg](https://x.com/business/status/2123797302988996815) |
| **Arizona criminal probe** (Nov 19 2026) | Arizona AG opened a criminal investigation into AI companies over "apparent infiltration of banks by rogue AI agents" | [Reuters](https://x.com/Reuters/status/2123273836049146166) |
| **23/5 trading starts Dec 6 2026, 9 PM ET** | Nasdaq and NYSE Arca trade overnight, so a panic can start at 3 AM with nobody on duty | [Sidley](https://www.sidley.com/en/insights/newsupdates/2026/12/235-trading-begins-december-6-a-reminder-for-nasdaq-and-new-york-stock-exchangelisted-companies), [Kiplinger](https://www.kiplinger.com/investing/23-5-trading-what-to-know) |
| **Today (Dec 5)** | A false "Satoshi's wallets moved" story went viral before Arkham debunked it | [Kobeissi Letter](https://x.com/KobeissiLetter/status/2129196708949012564) |
| **Speed of real runs** | SVB lost ~$42B in one day in March 2023 via phones — and that was humans, not agents | public record |

---

## 3. The Live 3D Demo

1. **QR Join:** Judges scan a QR code on `/join`, pick a name and Verified Pass toggle, and watch their named AI agent walk onto a stylized 3D bank street in front of **First City Bank's** glowing glass vault.
2. **Fake-Headline Attack:** A judge fires a 30-word fake headline. It slams onto the breaking-news ticker; agents turn neon red, queue at the door, and drain cash out of the shrinking vault.
3. **Patient Zero + Trust Score:** Red outbreak arcs trace the crowd back to Post #7 while the Trust Score card counts down to `4/100`.
4. **20 Real Archil Futures:** The camera pulls back into a **5×4 grid of 20 mini-banks** running in parallel on Archil, each displaying live measured ms. Dying futures go dark; **`Recall + Brake`** glows emerald (`4/4 survived`), while the `"Lie"` row collapses.
5. **Honesty Gate:** A false `"ALL DEPOSITS GUARANTEED!"` draft gets slammed with a red **`BLOCKED`** stamp and rewritten to match real balance-sheet numbers.
6. **Recall Wave + Brake Gate:** A green shockwave calms Pass-holding agents while a physical plain-code Brake barrier drops at the door.
7. **Live Archil Diff:** A forensics drawer displays the real `archil diff` of what the winning defense changed on disk.
8. **Kill the Bodyguard:** Kill RUN's live Archil sandbox mid-incident — a replacement attaches to the same shared Archil disk immediately (`Sandboxes killed: 1 · Decisions lost: 0`).
9. **Archil Rewind → Lights Out:** Branch from the pre-headline Archil checkpoint, flip **RUN OFF**, and replay the exact same headline — the vault hits `$0` and the bank's lights shut off.

---

## 4. How We Use Archil (Core Architecture)

Archil isn't a logging sidecar — **Archil IS the bank's state and simulation runtime**:

- **Shared Archil Disk:** Bank balances, depositor accounts, news feed, and decision logs live as files on one shared Archil disk.
- **Real Checkpoints:** Snapshots taken before the headline, before the brake, and after the brake (uniquely named per run).
- **20 Real Parallel Futures:** 5 candidate bank moves × 4 world scenarios run simultaneously as 20 real parallel Archil sandbox forks / `disk.exec` runs — with real measured latency streamed directly onto the 3D futures grid.
- **Real Archil Diff:** `GET /api/disks/{id}/checkpoints/{from}/diff/{to}?branch=` comparing pre-brake vs post-brake on the same branch, rendered live on screen.
- **Stateless Kill-and-Resume:** Killing RUN's sandbox loses zero state because the Archil disk is the single source of truth.
- **Real Rewind Branch:** `archil branches create --from-checkpoint` restores the exact pre-headline state onto a new branch for the RUN-off replay.

### What we learned about Archil *(populated during build with our real measured numbers)*
| Test / Primitive | Measured Latency | Notes & Surprises |
|---|---|---|
| Disk creation & mount | *(TBD)* | |
| Checkpoint create | *(TBD)* | CLI-only on mounted Linux disk |
| 20 parallel futures (`sandbox.fork()` / `disk.exec`) | *(TBD median / p95)* | |
| Branch from checkpoint (Rewind) | *(TBD)* | Unique branch names required |
| Same-branch Checkpoint Diff | *(TBD)* | Retry on `503 checkpoint_not_flushed` |
| Live sandbox SIGKILL recovery | *(TBD)* | `0` decisions lost |

---

## 5. Architecture

```
 Judges' phones (/join) ──join / headline / withdraw──▶ SERVER (Node 22 + TS, WS) ──state + events──▶ 3D BIG SCREEN (/screen, R3F)
                                                           │
                             THIN SIM (deterministic) ◀────┼────▶ ARCHIL ENGINE (unlimited usage)
                             40+ agents, panic rules,      │      Shared disk, checkpoints,
                             tuned demo beats              │      20 real parallel futures,
                                                           │      real diff, live kill test,
                                                           │      rewind branch
```

---

## 6. Tools Used

| Tool | Role in RUN |
|---|---|
| **Archil** *(Primary)* | Shared bank disk, checkpoints, 20 real parallel futures, real diff, live sandbox kill-and-resume, rewind branch |
| **React Three Fiber / Three.js** | Cinema-grade 3D bank street, glowing shrinking vault, outbreak arcs, 5×4 futures grid, lights-out finale |
| **Node.js + TypeScript + WebSockets** | Real-time state broadcast, phone `/join` app, and `/op` Demo Director console |
| **You.com / LLM / Optional Sponsors** | *(Listed accurately based on what ships in the final build)* |

---

## 7. Run it

*(Filled in during build: install, `.env` with `ARCHIL_API_KEY`, start server, open `/screen`, `/join`, and `/op`.)*

---

## 8. Docs

- `START-HERE.md`: master demo-first plan
- `docs/BUILD-PLAN.md`: step-by-step build plan
- `docs/TEAM-SPLIT.md`: role breakdown
- `docs/research/round5-archil/ARCHIL-WIN.md`: Archil integration blueprint
- `docs/research/`: background research & citations
