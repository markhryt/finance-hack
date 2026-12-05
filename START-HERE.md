# RUN: the master document (read this first)

**Agentic Finance Hack · tokens& · NYC · Sat Dec 5 2026**
Build 12:00–4:30 · freeze 3:15 · submit by 4:30 · finalist demos 5:00 · awards 7:00

Everything is in this one file. Deeper detail, if you need it:
- `docs/BUILD-PLAN.md`: step-by-step tasks
- `docs/TEAM-SPLIT.md`: role breakdown
- `docs/research/round5-archil/ARCHIL-WIN.md`: deep Archil architecture (read the Free-plan correction at its top)
- `README.md`: the judge-facing story

---

## 0. North Star & Priority Order (READ THIS FIRST)

Everything we build today pushes toward **one unforgettable 3-minute live stage demo**.

1. **PRIORITY #1 — THE DEMO & A BANGER LOOK.**
   The 3D big screen, cinematic camera moves, dramatic HUD overlays, and slick phone UI are what win the room. Never settle for ugly placeholder UI, never plan around a "2D fallback", and never let backend perfectionism starve visual polish.
2. **PRIORITY #2 — DEEP, UNDENIABLE ARCHIL INCORPORATION (REAL AND MEASURED).**
   **Plan reality:** workspace `RUN` is on Archil's **Free plan** (5 concurrent sandboxes, 1,000 exec calls; a full demo run is about 25 calls). "Unlimited" was never confirmed, so budget calls and ask Hunter for an upgrade. Make Archil the unmistakable beating heart of RUN — visible live on screen with real measured milliseconds: shared Archil disk, real checkpoints, **20 real parallel Archil `disk.exec` runs**, real Archil diff, live sandbox Kill Test, and real Archil rewind branch.
3. **PRIORITY #3 (LAST PRIORITY) — BACKEND FUNCTIONALITY.**
   Sim physics, detection algorithms, LLM pipelines, and extra sponsor integrations exist *only* to serve the demo beats. Keep them thin, fast, deterministic, and bulletproof. If any backend feature threatens the demo's look, speed, or Archil reliability, simplify or cut it immediately.

> **RUN in one breath:** Research shows one 30-word fake headline can make every AI trading agent sell at once. The next bank run won't start with panic — it'll start with a lie. **RUN lives on an Archil disk, spots the lie, forks 20 real Archil futures in parallel to pick the winning defense, recalls the lie, proves what changed with Archil diff, survives having its own sandbox killed live, and rewinds via an Archil branch to show the bank dying without it.**

**Theme fit:**
- **"Bold enough to act":** RUN reacts in seconds and fans out 20 parallel futures at machine speed.
- **"Safe enough to trust":** it tests moves before acting, brakes in plain code (outside the LLM), never lies (Honesty Gate), and keeps an immutable Archil audit trail.

---

## 1. The problem (simple words)

Millions of people now let AI agents look after their money. Those agents read **the same news feeds** and run on **the same few AI models**.

So **one fake headline doesn't fool one person — it fools all the agents at the same second**, and they all pull their money out at once. That's a bank run in minutes, not days.

Why banks can't handle it today:
1. **Too slow.** A human press statement takes hours; an agent stampede takes minutes.
2. **Safety brakes were built for humans.** In research simulations, the stock exchange's emergency pause **never triggered** during an agent stampede.
3. **The quick fix is a lie.** "All deposits are guaranteed" calms people for an hour, then the truth lands and the second run kills the bank.
4. **Banks can't tell good agents from bad,** so today they just block all of them.

---

## 2. Proof it's real (only say these checked facts on stage)

| Fact | Source |
|---|---|
| **Fed Governor Michael Barr, Nov 16 2026:** AI agents could "autonomously move funds at high speed, potentially accelerating runs that unfold in minutes." Banks have seen agents in retail accounts without verified consent. | Bloomberg Law, CoinDesk, American Banker |
| **"Trading Agents or Market Crashers?"** (arXiv 2609.19705, Sep 2026): one fake headline crashed a simulated market of 400 AI agents **in every run**. The exchange pause **never triggered**. Only brakes **outside the AI** fixed it. | arxiv.org/abs/2609.19705 |
| **"Fake News, Real Crashes"** (arXiv 2610.26438, Oct 2026): two 30-word fake headline templates fooled trading agents **100%** of the time. Removing "BREAKING" and the named source dropped it to **0%**, with the same lie. | arxiv.org/abs/2610.26438 |
| **Big US banks are restricting AI agents** (FT on Citi; JPMorgan, Schwab; new liability terms) | FT, Bloomberg, Axios |
| **Arizona AG criminal probe** into "rogue AI agents" in banks (Nov 19) | Reuters |
| **23/5 trading starts tomorrow, Sun Dec 6, 9 PM ET** (Nasdaq, NYSE Arca): panic can start at 3 AM with nobody on duty | Sidley, Kiplinger |
| **SVB lost about $42B in one day (2023)** through phones. That was humans, not agents. | public record |
| **Today, Dec 5:** a fake "Satoshi's wallets moved" story went viral before being debunked | Kobeissi Letter on X |

**Don't say:**
- "compliance systems aren't ready for overnight volume" (unverified)
- "$500B", unless you say "an FT estimate"
- any Archil speed number we didn't measure ourselves — always read our live on-screen ms!

---

## 3. Making It Look Like a Banger (Visual Design Direction)

This is **Priority #1**. The big screen (`/screen`) should look like an ultra-clean, high-contrast **dark institutional war room meets stylized 3D diorama** (think Bloomberg Terminal × Monument Valley × cyberpunk command center):

- **Atmosphere & lighting:** Deep slate/obsidian backdrop (`#070b14`), crisp rim lighting, subtle bloom on active signals, glowing glass bank facade labeled **`FIRST CITY BANK`**, and a **transparent illuminated vault packed with glowing cash stacks** that physically drains as bills fly out.
- **40+ expressive agents on the street:** Sleek stylized characters (with floating nameplates + balances for judges, and glowing shield/pass halos for Pass holders). Smooth color transitions: emerald green (calm) → amber (worried) → neon crimson (panicking) with animated queue walk & floating cash particles.
- **Breaking News Ticker:** Broadcast-style ticker across the top; when the judge's fake headline hits, it slams in with a crimson flash and alert pulse.
- **Patient Zero Outbreak Map:** Glowing red laser arcs shoot from panicking agents in the queue straight back to the headline card (`31/40 withdrawals traced to Post #7`).
- **Trust Score Card:** Animated gauge counting down to `4 / 100` (`@newsflash_24 · 3d old · Reuters: NOT FOUND · 12 copycats · Shorted bank 2m prior`).
- **The Showstopper — 20 Real Archil Futures Grid:** Smooth camera pullback reveals a **5×4 holographic grid of 20 mini-banks** running in parallel. Each tile displays live Archil telemetry (`fork #07 · 48ms` / `exec #07 · 92ms`). Dying futures shatter/go dark with red `INSOLVENT` tags; the winning **`RECALL + BRAKE`** row glows electric cyan/emerald (`4/4 SURVIVED`).
- **Honesty Gate:** Bank marquee flashes `"ALL DEPOSITS 100% GUARANTEED!"` → a massive angled red **`BLOCKED — FALSE CLAIM`** stamp slams onto the sign with screen-shake, then flips cleanly to the verified honest statement.
- **Recall Wave + Brake Gate:** A translucent emerald shockwave sweeps across Pass-holding agents (turning them green and out of the line) while a physical glowing security barrier drops across the bank doors.
- **Archil Command HUD (Always Visible & Unmistakable):**
  - Live `ARCHIL DISK` indicator (disk ID, active branch, latest checkpoint name)
  - Live `20 REAL ARCHIL RUNS · median X ms · p95 Y ms` badge + fork timeline
  - Slide-in **Archil Diff Drawer** showing real syntax-highlighted `archil diff` output of what the Brake changed on disk
  - **Kill-the-Bodyguard Counter:** `SANDBOXES KILLED: 1 · DECISIONS LOST: 0` with dramatic red flash + instant green recovery indicator
- **The Finale — Archil Rewind & Lights Out:** Camera rewinds with a VHS/timeline scrub effect (`ARCHIL BRANCH: rewind-no-run ← pre-headline checkpoint`), plays the exact same headline with **RUN OFF**, the vault drains to `$0`, red sirens pulse, and **every light on the bank shuts off into darkness**.
- **Slick Mobile Phone UI (`/join`):** Dark fintech aesthetic matching the big screen, instant name entry + Pass toggle, huge tactile **"LAUNCH FAKE HEADLINE (30 words)"** + **"WITHDRAW"** buttons, live status card showing your agent's fate in real time.

---

## 4. What judges experience, step by step (The Demo Beats)

| # | Beat | What happens on screen | Archil Role |
|---|---|---|---|
| 1 | **QR Join** | Judges scan QR → type name + toggle Pass → **their named agent walks onto the 3D street** | State written to shared Archil disk |
| 2 | **Pre-Attack Checkpoint** | Ready state; calm green street, full glowing vault | **Real Archil checkpoint** (`pre-headline-<run>`) |
| 3 | **Judge Attacks** | Judge submits a 30-word fake headline (or Operator hits 1-click backup headline) → slams onto the breaking ticker | Headline written to Archil disk |
| 4 | **The Stampede** | Agents turn red, rush the door, cash flies out, vault visibly shrinks | Live tick updates synced off hot path |
| 5 | **Patient Zero + Trust Card** | Red outbreak arcs link the queue to Post #7; Trust Score card counts down to `4/100` | Logged to Archil disk |
| 6 | **20 Real Archil Futures** | Camera pulls back to **5×4 grid of 20 mini-banks**; dying futures go dark; winning row glows emerald | **20 real concurrent Archil sandbox forks / parallel `disk.exec` runs** with live measured ms |
| 7 | **Honesty Gate** | AI drafts `"ALL DEPOSITS GUARANTEED!"` → huge red **`BLOCKED`** stamp slams down → rewritten honestly | Decision logged on Archil disk |
| 8 | **Recall + Brake** | Green shockwave calms Pass holders; physical Brake gate drops at the door; vault stabilizes | Pre-brake & post-brake **Archil checkpoints** |
| 9 | **Archil Diff** | Slide-in forensics panel shows exact files/balances changed on disk by the winning defense | **Real `archil diff` / Diff REST API** between checkpoints on same branch |
| 10 | **Kill the Bodyguard** | Click **"KILL RUN SANDBOX"** mid-incident → sandbox terminates → fresh sandbox attaches to the same Archil disk → `SANDBOXES KILLED: 1 · LOST: 0` | **Real Archil sandbox kill + stateless recovery** |
| 11 | **Archil Rewind → Lights Out** | Rewind to pre-headline checkpoint on a new branch, toggle **RUN OFF**, replay same headline → vault empties → **bank lights go dark** | **Real Archil branch from pre-headline checkpoint** (`--from-checkpoint`) |

---

## 5. The 20 Possible Futures (The Centerpiece)

Before RUN acts, it forks **20 real parallel Archil futures** (5 candidate bank moves × 4 world scenarios) and picks the move that survives **every** world:

| Bank move ↓ / world → | Rumor fades | Rumor gets worse | 2nd fake headline | Fed slow to help |
|---|---|---|---|---|
| Do nothing | ✅ | 💀 | 💀 | 💀 |
| Raise the rate | ✅ | 💀 | 💀 | ✅ |
| Brake only | ✅ | ✅ | 💀 | ✅ |
| **Recall + brake** | ✅ | ✅ | ✅ | ✅ |
| Lie ("all guaranteed") | ✅ (then collapses) | 💀 | 💀 | 💀 |

**Why judges love this:**
- Instantly readable visually: 4 dying rows vs 1 glowing surviving row.
- The "Lie" row proves honesty with data — lying only survives the lucky world and kills the bank in the rest.
- **Every single tile is backed by a real Archil run** with its real measured latency displayed live on the card.

---

## 6. How Archil Wins Its Prize (credits + Mac mini; the "$20k" figure is unconfirmed)

### 6.1 Plan reality: Free until Archil says otherwise
- Workspace `RUN` is on the **Free plan**: 5 concurrent sandboxes, 1,000 exec calls, 1 sandbox-hour. One full demo run is about 25 calls (about 40 runs in total). Source: `archil/PLAN.md`, `status/p2.md`.
- The 20 futures are **20 parallel `disk.exec` runs** (measured: 20/20 in 1.75 s). `sandbox.fork()` x 20 is not possible on Free (cap 5) and was never benchmarked.
- Ask Hunter to upgrade the org in writing; until then count calls (a call counter on `/op` is still to be added), keep about 100 calls in reserve for the stage, and limit rehearsals to a few full runs plus the recorded backup.
- `ARCHIL=off` stays an emergency switch. Everything it shows must be labelled FALLBACK (`mode: "fallback"`), never presented as measured Archil.

### 6.2 What Archil's founder (Hunter Leath, judging today) rewards
Past Archil hackathon winners are reported as **Teleport** (Best Use), **Model Derby** (Best Overall) and **Day Route Planner** (Technical Execution); the prize labels are not independently verified. Teleport shows all four traits below (it has a kill test and an observed-surprises table); Model Derby and Day Route Planner show only some:
1. **Archil is the core state & fork engine**, not a bolted-on log.
2. **Archil primitives are unmistakably visible on screen** (fork tree, measured ms, diff, storage saved).
3. **Proven live and destructively** (20 concurrent runs + killing a live sandbox with 0 lost work).
4. **Honest README "What we learned about Archil" table** with our own measured timings and real edge cases.

### 6.3 Our Archil Architecture
1. **One shared Archil disk = the bank's state:** `world.json`, `accounts/`, `feed.json`, `decisions/` live on the disk.
2. **Real checkpoints** via `archil checkpoints create /mnt/archil <name>` run **inside a `disk.exec`** (the CLI is preinstalled in the exec microVM; no mount token or long-lived sandbox; 15-20 ms measured):
   - `pre-headline-<runId>` right before the fake headline lands
   - `pre-brake-<runId>` and `post-brake-<runId>` on the same branch for the diff
3. **20 Futures = 20 real parallel `disk.exec` Firecracker microVMs** (measured; `sandbox.fork()` was not benchmarked and Free caps sandboxes at 5). Each reports its own `timing.totalMs` (show which metric the tile uses); results are streamed as they land because one tail run takes about 1.7 s.
4. **Real Archil Diff:** `GET /api/disks/{id}/checkpoints/{from}/diff/{to}?branch=` between `pre-brake` and `post-brake` on the same branch (retry on 503 `checkpoint_not_flushed`), displayed live in the big-screen Diff Drawer.
5. **Kill-the-Bodyguard live test:** RUN's worker runs in a real Archil sandbox mounted to the shared disk. Clicking "Kill Sandbox" stops and deletes that sandbox live and attaches a replacement to the same disk (measured: stop 2.5 s + replacement answering in 0.5 s, about 3 s end to end). It is a graceful stop, not a SIGKILL, unless `kill -9 -1` is run first; mount with `conditional: true`. `decisions lost` is the difference between the decision count before and after, read back from the disk.
6. **Real Archil Rewind Branch:** `disk.createBranch({ name: "rewind-<runId>", fromCheckpoint: "pre-headline-<runId>" })` (SDK, 11 ms measured) to load the exact pre-headline bank state (via mount or S3 `GetObject` with `versionId=<checkpoint>`) and replay with RUN OFF until lights go out.
7. **Keep the 250ms animation tick smooth in server memory** while syncing checkpoints/state to Archil off the hot path — so the 3D screen stays butter-smooth 60fps while every future, checkpoint, diff, kill, and rewind runs 100% for real on Archil!

### 6.4 Technical gotchas to remember
- Checkpoint creation is CLI-only, but it runs inside `disk.exec` (no persistent sandbox). Branch creation is the SDK `disk.createBranch` (also `archil branches --region R create <disk> <name> --from-checkpoint <cp>` on the CLI).
- Checkpoints and branches must have **unique names per run** (they cannot be deleted).
- A sandbox with mounted disks must be **stopped** before calling `sandbox.fork()`, or you get `409 sandbox_fork_mounted`.
- `diff` only compares two checkpoints **on the same branch**, can return `503 checkpoint_not_flushed` (so add a quick retry loop), and returns metadata only (files, sizes, modes), so fetch file content via S3 `?versionId=<checkpoint>` for the diff preview.
- **Never fake Archil:** never compute futures locally and pretend they were Archil, never quote website speeds instead of our measured ms, never fake a diff.

---

## 7. Functionality & Extra Sponsors (LAST PRIORITY)

Keep backend logic **minimal, fast, and deterministic** so every minute goes into visual polish, demo choreography, and rock-solid Archil execution.

| Item | Priority | Guidance |
|---|---|---|
| **3D Screen + HUD + Camera Choreography** | **#1 CRITICAL** | Start immediately with mock/live stream. Make it look jaw-dropping. Never drop to 2D. |
| **Archil (Disk, Checkpoints, 20 Futures, Diff, Kill Test, Rewind)** | **#1 CRITICAL** | Free-plan caps apply (5 sandboxes, 1,000 calls) — build real, measure real ms, put it front and center on screen. |
| **Phone `/join` + Operator `/op` Demo Director** | **#1 CRITICAL** | Slick dark mobile UI + one-click operator triggers for every beat + backup headline. |
| **Thin Deterministic Sim + Thin RUN Rules** | **#2 SUPPORTING** | Just enough clean rule-based state transitions to drive the drama reliably every single time. No complex economic modeling. |
| **You.com** | **LAST / OPTIONAL** | One fast web-check call for the Trust Card with a 2-second timeout fallback so it can NEVER stall the demo. |
| **LLM (Claude / Gemini)** | **LAST / OPTIONAL** | Optional message phrasing / claim check; keep deterministic instant rules ready so LLM latency never freezes the stage. |
| **MongoDB / Cognee / Oasis / Coder (product integration) / Live MCP Agents / 30-run stats / Autoresearch loop** | **CUT UNLESS EVERYTHING ABOVE IS 100% POLISHED** | Do NOT spend critical-path time here until the 3D demo + Archil showcase are completely banger and rehearsed. Coder is already the team's build environment (README "Built on Coder" row); claim only that. |

---

## 8. Shared Contract (`shared/types.ts`, 10 minutes at 12:00)

```ts
Depositor { id, name, balance, fear, status: "calm"|"worried"|"queued"|"gone", hasPass, isJudge, readPostIds }
Post      { id, text, poster, claimsSource?, postedAt, copiedBy }
Bank      { cash, startCash, rate, insuredLimit, message, credibility, brakeOn, failed }
World     { tick, seed, runId, bank, depositors, posts, safety, phase, archil: { diskId, branch, lastCheckpoint, sandboxesKilled, decisionsLost } }
Event     { tick, kind: "withdrawal"|"post"|"spike"|"trace"|"trust"|"futures_start"|"future_done"|"futures_complete"|"blocked"|"recall"|"brake"|"archil_diff"|"archil_kill"|"rewind"|"bank_failed", data }
```

Messages:
- **Server → Clients:** `{t:"state", world}` (4×/sec) + `{t:"event", event}`
- **Phone → Server:** `{t:"join", name, hasPass}`, `{t:"withdraw"}`, `{t:"headline", text}`
- **Operator (`/op`) → Server:** `{t:"shock", text?}`, `{t:"run_futures"}`, `{t:"trigger_blocked"}`, `{t:"apply_defense"}`, `{t:"show_diff"}`, `{t:"kill_sandbox"}`, `{t:"rewind", safetyOn}`, `{t:"reset", seed}`

*(Having individual operator beat buttons + an "Auto-Play Demo Sequence" toggle guarantees the stage demo flows like cinema even if live Wi-Fi or judge input gets quirky.)*

---

## 9. Who Does What (4 People, Demo-First)

- **Person 3 — Big 3D Screen (`screen/`) [VISUAL HERO]:** Starts immediately with a built-in preview/demo-mock mode so they never wait on the server. Owns lighting, glass bank, glowing shrinking cash vault, 40+ expressive agents, breaking ticker, red Patient Zero lasers, Trust Card, 5×4 20-Futures grid with live Archil ms, BLOCKED stamp, green Recall wave, Brake gate, Archil Diff Drawer, Kill Sandbox HUD, and Lights-Out finale.
- **Person 2 — Archil Engine + Thin RUN (`archil/`, `agent/`) [ARCHIL HERO]:** Ran the Archil benchmark (done, `archil/PLAN.md`: `disk.exec` × 20, checkpoint, branch, diff, kill). Owns the shared Archil disk, checkpoints, 20 real parallel futures runner, real Archil diff, live sandbox kill-and-recover, real Archil rewind branch, plus ultra-thin spike/trace/trust/gate triggers.
- **Person 1 — Thin Sim + Demo Choreography (`sim/`) [DEMO PACE]:** Builds the super-clean, deterministic, tuned-for-drama world loop + `runFast()` script that executes inside Archil futures. Tunes numbers so the run is visually dramatic within 10 seconds and every single beat lands cleanly. Once sim is tuned (~1:30), jumps in to help Person 3 polish visuals or Person 2 wire Archil!
- **Person 4 — Server, Slick Phone UI, Operator Console, Deploy & Video (`server/`, `phone/`) [STAGE GLUE]:** WebSocket server connecting Sim + Archil + Screen, banger dark-mode `/join` phone page + QR, `/op` Demo Director console, public URL by 2:00, measured Archil numbers in README, and the final killer 2–3 min demo video.

---

## 10. Timeline (Clock: 12:00 → 4:30)

| Time | Milestone |
|---|---|
| 12:00 | Lock `shared/types.ts` (10 min). P3 starts 3D scene; P2 runs 15-min Archil spike; P1 builds thin sim; P4 builds WS server + `/join` |
| 12:45 | **Visual + Archil checkpoint:** 3D street & vault look great; real Archil disk + checkpoint + 20 parallel runs proven with real ms |
| 1:45 | **Full demo loop wired end-to-end:** QR join → fake headline → red lines → Trust Card → 20 real Archil futures grid → BLOCKED stamp → Recall + Brake |
| 2:30 | **Archil showstoppers + public URL live:** Archil Diff drawer + live Kill Sandbox test + Archil Rewind lights-out finale |
| 3:15 | **FEATURE FREEZE:** zero new backend features — pure visual polish, camera timing, lighting, bug fixes |
| 3:45 | Live dress rehearsals on **REAL Archil** + record crisp 2–3 min demo video |
| 4:30 | **Submitted:** GitHub + video + README ("What we learned about Archil" + real numbers) |

---

## 11. The 3-Minute Stage Demo Script

1. **(15 s) Hook:** "Tomorrow night markets go 23/5. Fed Governor Barr warned three weeks ago that AI agents could run a bank in minutes. Research shows one 30-word fake headline makes every AI trading agent sell at once."
2. **(20 s) Join:** "Scan this QR. You're a customer — watch your named AI agent walk onto our 3D bank street right now."
3. **(25 s) Attack:** "Judge, fire a 30-word fake headline." It slams onto the ticker. "Every agent reads it in the same second — watch the crowd turn red and drain the vault."
4. **(25 s) Patient Zero + Trust:** Red laser arcs snap back to the headline. Trust card ticks down to `4/100`. "RUN traces the panic to Post #7 and flags it unverified."
5. **(35 s) 20 Real Archil Futures:** Camera pulls back into the glowing 5×4 grid. "Before RUN touches the bank, it forks 20 real parallel Archil futures off the bank's live Archil disk — [X] ms median, nothing mocked. Watch the failing futures die off. Recall + Brake survives 4 of 4 worlds — and notice the Lie row dies." Red **`BLOCKED`** stamp slams onto the fake guarantee.
6. **(25 s) Save + Archil Diff:** Green Recall wave washes over Pass holders, Brake gate drops, vault stabilizes. Slide-in Archil Diff panel: "Here's the real Archil diff: which files and sizes that defense changed on disk."
7. **(15 s) Kill the Bodyguard:** Hit **Kill Sandbox**. "We just killed RUN's Archil sandbox mid-crisis. Because the bank lives on an Archil disk, a new sandbox picks up the same disk in about half a second — 1 machine killed, 0 decisions lost."
8. **(20 s) Archil Rewind → Lights Out:** "We checkpointed the Archil disk right before your headline. Watch us branch back to that exact millisecond, turn RUN off, and replay the exact same lie." Vault hits $0, bank lights go dark. "The next bank run will start with a lie. RUN stops it on Archil."
