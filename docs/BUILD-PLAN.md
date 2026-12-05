# RUN: Demo-First Build Plan (Every Person and Every Claude Follows This)

## Non-Negotiable Priority Order
1. **#1 — The Demo + A Banger Look** (`screen/`, `phone/`, `/op` choreography). Visual spectacle is the product. No "2D fallback" — build the 3D screen to look awesome from minute 1.
2. **#2 — Deep, Real Archil Incorporation (UNLIMITED USAGE)** (`archil/`, `agent/`). We have **unlimited Archil usage** — no 5-sandbox cap, no 1,000-call cap, no sandbox-hour cap. Run 20 real parallel Archil futures, real checkpoints, real diff, live sandbox kill-and-recover, and real rewind branch. Rehearse freely on real Archil!
3. **#3 (LAST PRIORITY) — Backend Functionality** (`sim/`, extra sponsors). Keep all sim/rule logic dead simple, fast, deterministic, and tuned for maximum stage drama. Cut any heavy backend feature immediately if it slows down look, demo flow, or Archil.

---

## How Everything Connects
```
 Phone (/join) ──join / headline / withdraw──▶ SERVER (P4, Node 22 + TS, WS) ──state + events──▶ 3D BIG SCREEN (/screen, P3)
 Operator (/op) ──1-click demo beats─────────▶            │
                                                          ├──▶ THIN SIM (P1): 40+ agents, deterministic panic & recall beats
                                                          └──▶ ARCHIL ENGINE + THIN RUN (P2, UNLIMITED USAGE):
                                                                 • Shared Archil disk (bank state)
                                                                 • Checkpoints (pre-headline, pre-brake, post-brake)
                                                                 • 20 REAL parallel Archil futures (sandbox.fork / disk.exec)
                                                                 • Real Archil diff (same-branch checkpoint diff)
                                                                 • Live Kill-the-Bodyguard sandbox kill + zero-loss recovery
                                                                 • Real Archil rewind branch (RUN off -> lights out)
```

## Shared Contract (`shared/types.ts`, 10 min at 12:00, everyone together)
```ts
export interface Depositor {
  id: string;
  name: string;
  balance: number;
  fear: number; // 0..1
  status: "calm" | "worried" | "queued" | "gone";
  hasPass: boolean;
  isJudge: boolean;
  friends: string[];
  readPostIds: string[];
}

export interface Post {
  id: string;
  text: string;
  poster: string;
  claimsSource?: string;
  postedAt: number;
  copiedBy: string[];
}

export interface Bank {
  cash: number;
  startCash: number;
  rate: number;
  insuredLimit: number;
  message: string;
  credibility: number; // 0..1
  brakeOn: boolean;
  failed: boolean;
}

export interface ArchilTelemetry {
  mode: "live" | "fallback";
  diskId: string;
  branch: string;
  lastCheckpoint: string;
  sandboxesKilled: number;
  decisionsLost: number;
  lastFuturesMedianMs?: number;
  lastFuturesP95Ms?: number;
}

export interface World {
  tick: number;
  seed: number;
  runId: string;
  phase: "idle" | "panic" | "tracing" | "futures" | "defending" | "saved" | "rewinding" | "dead";
  bank: Bank;
  depositors: Depositor[];
  posts: Post[];
  safety: boolean;
  archil: ArchilTelemetry;
}

export interface Event {
  tick: number;
  kind:
    | "withdrawal"
    | "post"
    | "spike"
    | "trace"
    | "trust"
    | "futures_start"
    | "future_done"
    | "futures_complete"
    | "blocked"
    | "recall"
    | "brake"
    | "archil_diff"
    | "archil_kill"
    | "rewind"
    | "bank_failed";
  data: Record<string, unknown>;
}
```
WebSocket messages:
- **Server → Clients:** `{ t: "state", world }` (4×/sec) + `{ t: "event", event }`
- **Phone → Server:** `{ t: "join", name, hasPass }`, `{ t: "withdraw" }`, `{ t: "headline", text }`
- **Operator (`/op`) → Server:** `{ t: "shock", text? }`, `{ t: "run_futures" }`, `{ t: "trigger_blocked" }`, `{ t: "apply_defense" }`, `{ t: "show_diff" }`, `{ t: "kill_sandbox" }`, `{ t: "rewind", safetyOn }`, `{ t: "reset", seed }`

---

## PRIORITY #1 — PERSON 3: The Big 3D Screen (`screen/`)
**What wins the room. Start at 12:00 with a local built-in Demo Mock Driver so you NEVER wait on the server.**

| # | Visual Deliverable | Polish Target | By |
|---|---|---|---|
| 1 | **Atmospheric 3D Bank Street + Glowing Glass Vault** | Dark obsidian war-room mood (`#070b14`), crisp lighting + subtle bloom, `"FIRST CITY BANK"` illuminated marquee, transparent vault full of glowing green/gold cash stacks that smoothly shrink with `bank.cash` | 12:45 |
| 2 | **40+ Expressive Agents + Floating Judge Tags + Pass Halos** | Sleek stylized figures smoothly lerping emerald → amber → neon crimson; floating nameplates + balances for judges; subtle cyan halo/shield for `hasPass`; animated walk into the queue + cash bills flying out of the vault | 1:20 |
| 3 | **Broadcast Breaking Ticker + Patient Zero Outbreak Lasers + Trust Card** | Top broadcast ticker where the judge's headline slams in with a crimson pulse; glowing red 3D arcs from queued agents straight to the headline card; animated Trust Score gauge dropping to `4/100` | 1:55 |
| 4 | **SHOWSTOPPER: 5×4 20-Futures Grid + Live Archil Telemetry** | Smooth camera pullback revealing 20 mini-bank tiles running in parallel; live Archil badge (`20 REAL ARCHIL RUNS · median X ms`); each tile shows its real Archil ms; dying tiles go dark with red `INSOLVENT`; winning `Recall + Brake` row glows electric emerald; camera zooms back in | 2:30 |
| 5 | **Honesty Gate Stamp + Green Recall Wave + Physical Brake Gate** | Bank marquee flashes `"ALL DEPOSITS GUARANTEED!"` → angled red **`BLOCKED`** stamp slams onto the sign with subtle shake → flips to verified honest statement; translucent green shockwave calms Pass holders; glowing security gate drops across bank doors | 2:50 |
| 6 | **Archil Command HUD + Diff Drawer + Kill Sandbox + Lights-Out Finale** | Persistent sleek Archil status bar (disk ID, branch, checkpoint, `SANDBOXES KILLED / LOST: 0`); slide-in syntax-highlighted real Archil Diff panel; red flash + instant green recovery on `archil_kill`; VHS/timeline rewind banner + full bank blackout (`lights out`) when `bank.failed` | 3:15 |

*Tip for P3: Invest in typography, contrast, smooth easing, and dark glassmorphism HUD panels. When P1 finishes the thin sim (~1:15), pull P1 in to help polish HUD panels or animations!*

---

## PRIORITY #2 — PERSON 2: Unlimited Archil Engine + Thin RUN (`archil/`, `agent/`)
**We have UNLIMITED Archil usage. No 5-sandbox cap, no 1,000-call cap, no quota rationing. Make every Archil beat 100% real and visibly measured.**

| # | Deliverable | How | Done When | By |
|---|---|---|---|---|
| 1 | **15-min Unlimited Archil Spike** | Create bank disk; test `sandbox.fork()` × 20 AND `disk.exec` × 20 in parallel; verify Linux sandbox mount + `archil checkpoints create` + `archil branches create --from-checkpoint` + REST diff; log exact ms | We know exact latency of forks vs exec and pick the snappiest real path | 12:20 |
| 2 | **Bank Disk + Checkpoints** | Write `world.json`, `accounts.json`, `feed.json`, `decisions.json` to the shared Archil disk off the 250ms hot path. Helper `checkpoint(name)` with unique per-run names (`pre-headline-<runId>`, `pre-brake-<runId>`, `post-brake-<runId>`) | Real checkpoints created on demand with logged ms | 12:55 |
| 3 | **20 Real Parallel Archil Futures (5 moves × 4 worlds)** | Fan out 20 real parallel Archil runs (`sandbox.fork()` or parallel `disk.exec`, whichever was faster/cleaner in spike) running P1's `runFast` against the bank disk; stream `future_done` events to the screen as each finishes with its **real measured ms** | 20 tiles light up and resolve live on screen with real Archil ms | 1:50 |
| 4 | **Real Archil Diff** | Call `GET /api/disks/{id}/checkpoints/{preBrake}/diff/{postBrake}?branch=` (with retry loop on `503 checkpoint_not_flushed`), fetch changed file preview via S3/disk, emit `archil_diff` event | Real diff output displays cleanly in the big screen Diff Drawer | 2:15 |
| 5 | **Live Kill-the-Bodyguard Test** | Keep a live RUN worker sandbox mounted to the bank disk. On `kill_sandbox`, kill it for real, boot a replacement attached to the same disk, verify state intact, emit `archil_kill` (`sandboxesKilled++`, `decisionsLost: 0`) | Judge/operator clicks Kill -> live kill + zero-loss recovery on screen | 2:35 |
| 6 | **Real Archil Rewind Branch** | On `rewind`, run `archil branches create <diskId> rewind-<runId> --from-checkpoint pre-headline-<runId>`, load exact pre-headline state from that branch/checkpoint, emit `rewind` event and replay with `safety=false` | Rewind loads real pre-headline state and bank lights go out | 2:55 |
| 7 | **Thin RUN Triggers (Keep Dead Simple!)** | Plain-code spike check, simple Patient Zero count (`readPostIds`), Trust Score breakdown card (optional single fast You.com call with 2s timeout fallback), plain-code Honesty Gate check (`"ALL DEPOSITS GUARANTEED"` -> `blocked` event -> clean honest rewrite) | Every beat triggers reliably in <200ms with zero flakiness | 1:30 |

*Fallback note: Keep `ARCHIL=off` strictly as an emergency stage-Wi-Fi-outage switch. Never use it for normal rehearsals — we have unlimited Archil usage!*

---

## PRIORITY #3 — PERSON 4: Server, Slick Phone UI, Operator Director, Deploy & Video (`server/`, `phone/`)
**Make the stage experience effortless, gorgeous on mobile, and impossible to stall.**

| # | Deliverable | Details | By |
|---|---|---|---|
| 1 | **WebSocket Server** | Holds live `World`, runs 250ms tick loop, broadcasts `state` + `event` to `/screen` and `/join`, delegates Archil calls to P2 off the hot path | 12:40 |
| 2 | **Slick Mobile Phone UI (`/join`)** | Matches the dark war-room aesthetic of `/screen`: big clean name input, Verified Pass toggle, live agent status card (`Calm / Panicking / Recalled`), big **"SEND FAKE HEADLINE (30 words)"** input + **"WITHDRAW $10,000"** button | 1:30 |
| 3 | **One-Click Demo Director (`/op`)** | Operator control deck: Start/Reset, Backup Fake Headline button, manual beat triggers (`Run 20 Futures`, `Trigger Blocked Lie`, `Apply Recall + Brake`, `Show Archil Diff`, `Kill RUN Sandbox`, `Archil Rewind (RUN Off)`), plus `Auto-Play` toggle | 1:50 |
| 4 | **Public URL + QR Code** | Live public URL (tunnel or AWS/Coder port) so phones on venue Wi-Fi scan QR and join instantaneously; QR displayed cleanly on `/screen` idle state | 2:15 |
| 5 | **README "What We Learned About Archil" + Banger Video + Submit** | Populate README with P2's real measured ms & Archil surprises; rehearse live on REAL Archil; record crisp 2–3 min demo video by 4:00; submit by 4:30 | 4:30 |

---

## PRIORITY #4 (THIN & FAST) — PERSON 1: Thin Sim & Demo Pacing (`sim/`)
**Functionality is the last priority — make the sim dead simple, rock-solid, and tuned purely for dramatic visual pacing. Finish by 1:15, then help P3 on visuals or P2 on Archil!**

| # | Deliverable | Details | By |
|---|---|---|---|
| 1 | `newWorld(seed)` + `tick()` | Bank + 40 depositors (~35% with `hasPass`), simple fear/spread/queue rules tuned so a fake headline drains the bank dramatically in ~15–20 seconds with RUN off, and visibly recovers with Recall + Brake | 12:45 |
| 2 | `injectHeadline()` + `applyDefense()` + `runFast()` | Standalone deterministic `runFast(world, move, scenario)` script that P2 executes inside the 20 Archil futures so the 5×4 grid reliably produces the dramatic winning `Recall + Brake` row vs dying rows (including the dying `Lie` row) | 1:15 |
| 3 | **Pivot to Visual / Archil Support** | Once sim is rock-solid at 1:15, immediately help P3 polish 3D visuals/HUD animations OR help P2 wire Archil diff/kill/rewind | 1:15–3:15 |

---

## Explicitly Cut / Last-Priority Backlog (DO NOT TOUCH BEFORE 3:15 FREEZE)
Only consider these if the 3D screen looks like a movie, all 6 Archil beats are 100% live and fast, and the demo has been rehearsed cleanly:
- Live Bedrock MCP Depositor Agents (`docs/SPEC-STREAMS.md`)
- Cognee memory graph
- MongoDB Atlas change streams
- Oasis war room / suspicious activity report
- 30-run statistical benchmark harness
- Karpathy self-improving autoresearch loop
- Disaster Shock / `deposit` flow

---

## Rules
- Pull before work. Write "Doing now" in `status/pN.md` and push.
- Stay in your own folder; coordinate changes to `shared/types.ts` via `status/decisions.md`.
- **Feature freeze at 3:15 PM** — after 3:15, only visual polish, choreography timing, and bug fixes.
- **Keys only in `.env`** (gitignored).
- Rehearse on **REAL Archil** — unlimited usage!
