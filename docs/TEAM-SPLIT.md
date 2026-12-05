# RUN: Who Builds What (Demo-First Edition)

## Priority Order Everyone Works By
1. **#1 — Banger Demo & Visual Look** (3D screen, cinematic transitions, slick phone UI, tight choreography).
2. **#2 — Deep, Real Archil Incorporation** (**real Archil on the Free plan** — shared disk, checkpoints, 20 real parallel futures, real diff, live Kill Sandbox test, real rewind branch).
3. **#3 (Last Priority) — Backend Functionality** (keep sim/rules thin, deterministic, and purely in service of the demo beats).

---

## Person 3: The Big 3D Screen (`screen/`) — TOP VISUAL PRIORITY
**What judges remember. Start immediately at 12:00 with a local mock driver — never wait on backend!**
- **Dark institutional war-room aesthetic** in `react-three-fiber`: stylized street, illuminated glass `"FIRST CITY BANK"`, and a **glowing cash vault** that visibly drains as money flies out.
- **40+ expressive agents:** smooth green → amber → neon red transitions, floating judge nameplates, cyan Pass halos, animated queue + flying cash particles.
- **Breaking news ticker** + **red 3D Patient Zero outbreak lasers** tracing panicking agents back to Post #7 + animated **Trust Score** countdown (`4/100`).
- **The Showstopper:** smooth camera pullback into a **5×4 holographic grid of 20 mini-banks** showing real live Archil latency (`ms`) per tile. Dying futures go dark; the winning `Recall + Brake` row glows emerald.
- **Honesty Gate:** big angled red **`BLOCKED`** stamp slams onto the fake guarantee marquee, then flips to the verified honest statement.
- **Green Recall wave** sweeping over Pass holders + **physical glowing Brake gate** dropping across the door.
- **Archil Command HUD:** live disk/branch/checkpoint bar, slide-in **real Archil Diff drawer**, and **Kill Sandbox counter** (`SANDBOXES KILLED: 1 · LOST: 0`).
- **Finale:** Archil Rewind replay with RUN off → cash hits `$0` → **the bank's lights shut off into darkness**.
- **No "2D fallback" mindset:** keep geometry clean/stylized so 3D runs silky-smooth 60fps and looks awesome.

---

## Person 2: Archil Engine + Thin RUN (`archil/`, `agent/`) — ARCHIL PRIORITY
**We are on the Free plan (5 sandboxes, 1,000 calls); "unlimited" was never confirmed. Rehearse on real Archil but count calls.**
- **First 15 min (done, `archil/PLAN.md`):** benchmarked 20 parallel `disk.exec`, checkpoint, branch, diff, sandbox stop/replace. `sandbox.fork()` was not benchmarked.
- **Shared Archil Disk:** bank state (`world.json`, `accounts.json`, `feed.json`, `decisions.json`) lives on one Archil disk.
- **Real Checkpoints:** `pre-headline-<runId>`, `pre-brake-<runId>`, `post-brake-<runId>`.
- **20 Real Parallel Futures:** run all 20 (5 moves × 4 worlds) in parallel on Archil, streaming each future's real measured ms to the 3D grid as it completes.
- **Real Archil Diff:** call the same-branch checkpoint diff API (`pre-brake` vs `post-brake`, retry on `503 checkpoint_not_flushed`) and send real diff output to the screen.
- **Live Kill-the-Bodyguard Test:** kill RUN's live Archil sandbox on button click, spin up a fresh one mounted to the same disk, prove `0 decisions lost`.
- **Real Archil Rewind Branch:** branch from `pre-headline-<runId>` and replay with RUN off until lights go out.
- **Thin RUN rules:** dead-simple spike detector, Patient Zero count, Trust Score card, and plain-code Honesty Gate check (no over-engineering!).

---

## Person 4: Server, Slick Phone UI, Demo Director, Deploy & Video (`server/`, `phone/`)
- **WebSocket server:** 250ms state broadcast + instant event broadcast to `/screen` and `/join`.
- **Slick Mobile Phone Page (`/join`):** dark-mode fintech UI matching `/screen` — name input, Verified Pass switch, big **"LAUNCH FAKE HEADLINE (30 words)"** box, big **"WITHDRAW"** button, live agent status.
- **One-Click Demo Director (`/op`):** buttons for every beat (Backup Fake Headline, Run 20 Futures, Trigger Blocked Lie, Apply Defense, Show Archil Diff, Kill RUN Sandbox, Archil Rewind, Reset) so the live demo NEVER stalls.
- **Public URL + QR code** online by 2:15 so judges' phones scan and join immediately.
- **Wrap-up:** populate README's **"What we learned about Archil"** table with real measured numbers, rehearse live on real Archil, record a crisp 2–3 min demo video by 4:00, submit by 4:30.

---

## Person 1: Thin Deterministic Sim (`sim/`) → Visual / Archil Support
- Build a **super simple, deterministic, tuned-for-drama** sim (`newWorld`, `tick`, `injectHeadline`, `applyDefense`, `runFast`) by **1:15**.
- Tune numbers purely so the stage demo pops visually: fake headline causes dramatic panic within ~10–15 seconds, 20 futures clearly separate `Recall + Brake` (4/4 alive) from dying rows (including the dying `Lie` row), and RUN-off rewind kills the bank dramatically.
- **At 1:15, pivot immediately to help Person 3 (3D screen / HUD polish) or Person 2 (Archil wiring)** — don't over-build backend sim mechanics!

---

## Timeline (12:00 → 4:30)
| Time | Milestone |
|---|---|
| 12:00 | Lock `shared/types.ts` (10 min). Everyone launches in parallel. |
| 12:45 | 3D street + vault rendering; real Archil disk/checkpoint/20-run spike proven with real ms; thin sim running. |
| 1:45 | End-to-end demo beats live: QR join → fake headline → red lasers → Trust Card → 20 real Archil futures grid → BLOCKED stamp → Recall + Brake. |
| 2:30 | Archil Diff drawer + live Kill Sandbox test + Archil Rewind lights-out finale + public QR URL live. |
| 3:15 | **FEATURE FREEZE:** visual polish, camera smoothness, lighting, timing, bug fixes only. |
| 3:45 | Full dress rehearsals on **REAL Archil** + record killer demo video. |
| 4:30 | Submit GitHub + video + README. |
