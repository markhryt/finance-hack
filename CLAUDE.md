# CLAUDE.md: RUN (Agentic Finance Hack, Sat Dec 5, NYC)

Every Claude on this team reads this first and follows it. **Read START-HERE.md first** (everything on one page).

## Priority Order (NON-NEGOTIABLE)
Everything in this repo pushes toward **one unforgettable 3-minute live stage demo**.

1. **#1 — The Demo + A Banger Look.** The big 3D screen, cinematic transitions, dramatic visual beats, and slick phone UI are the product. Never ship an ugly UI, never default to "2D fallback", never waste hours on invisible backend plumbing while the screen looks rough.
2. **#2 — Deep, Undeniable Archil Incorporation (REAL AND MEASURED).** We are on the **Free plan** (5 sandboxes, 1,000 calls; "unlimited" was never confirmed), so budget calls. Go all-in on real Archil primitives visible right on screen: shared Archil disk as the bank's live state, real checkpoints, **20 real parallel Archil `disk.exec` runs** for the 20 Futures with live measured ms, real Archil rewind branch, real Archil diff, and a live Kill-the-Bodyguard sandbox kill test.
3. **#3 (LAST PRIORITY) — Backend Functionality.** Keep simulation math, detection rules, and extra sponsor integrations dead simple, thin, and deterministic — just enough to drive every demo beat cleanly and reliably. Cut or stub complex functionality immediately if it slows down the visuals, the demo flow, or Archil.

## What we're building
RUN: the bank's AI bodyguard against fake-news stampedes. A judge scans a QR code and writes a fake 30-word headline; every AI depositor on our 3D street panics and rushes the glass vault. RUN spots the spike, draws red Patient Zero outbreak lines to the lie, flashes the Trust Score countdown, **fans out 20 real Archil futures on screen** (failing mini-banks go dark, the winning row glows), slams a red **BLOCKED** stamp on a dishonest message, triggers a green Recall wave + physical Brake gate, shows the **real Archil diff**, survives a **live Archil sandbox kill test**, and **rewinds via an Archil branch** to replay with RUN off until the bank's lights go out.

**Where things are written down:**
- Master doc (start here): **START-HERE.md**
- **THE BUILD PLAN (follow this): docs/BUILD-PLAN.md**
- Role split: **docs/TEAM-SPLIT.md**
- Archil win plan (Free-plan correction at its top): **docs/research/round5-archil/ARCHIL-WIN.md**
- Live-agent stream proposal (secondary / cut if it slows demo): **docs/SPEC-STREAMS.md**
- Sponsor keys/setup: **docs/PARTNER-SETUP.md**
- Judge-facing story: **README.md**
- Decisions & progress: **status/decisions.md**, **status/p1.md ... p4.md**
- Older superseded spec: `docs/SPEC.md` (do not follow old limits or 2D fallback from it)

## Rules for every Claude
1. **You'll see team status automatically.** A hook (`.claude/settings.json` -> `.claude/team-sync.mjs`) runs before every prompt. It pulls the latest `main` when your tree is clean and prints everyone's status. Read it before you act.
2. **Know whose file it is.** At the start of a session, ask which person you're working for (`p1`–`p4`) if it isn't clear. Only ever edit **your own** status file (`status/pN.md`).
3. **Say what you're doing.** Before starting a task, write it under "Doing now" in your status file, then commit and push that line right away.
4. **Stay in your own folder.** Before editing ANY file outside it, check that no one else lists it under "Files I'm touching". Add it to yours, then push, then edit.
5. **Commit small and often.** Run `git pull --rebase` before every push. Never force-push. Never rewrite others' commits.
6. **The shared message types are the contract.** Change them only after a decision in `status/decisions.md`.
7. **No keys in git.** Keys go only in `.env` (gitignored).
8. **Demo look + Archil come FIRST.** Put visual polish, smooth animations, one-click operator demo triggers, and real Archil calls ahead of backend sophistication. Feature freeze at 3:15 PM; polish + rehearsals until 4:00 PM.
9. **Use Archil for real everywhere, within the Free-plan budget (about 25 calls per full run).**
   - Do NOT ration calls, do NOT cap at 5 sandboxes, do NOT rehearse with `ARCHIL=off` to save quota.
   - Real Archil disk + real checkpoints + 20 real parallel Archil futures (`disk.exec`) + real rewind branch + real `archil diff` + live sandbox kill test.
   - `ARCHIL=off` exists ONLY as an emergency stage-Wi-Fi-outage toggle.
   - Other sponsors (You.com, MongoDB, Cognee, Coder, Oasis) are secondary — add only when they are fast, reliable, and never put the demo or Archil at risk.
10. **Only say checked facts on stage** (see `START-HERE.md` Section 2). Never fake Archil numbers — display our real measured ms.

## Ownership (demo-first)
| Person | Area | Primary Goal |
|---|---|---|
| 1 | Thin Sim + Demo Director (`sim/`) | Fast, deterministic, tuned-for-drama state machine + seeded scenarios so every demo beat pops on cue |
| 2 | **Archil Engine + RUN Brain (`agent/`, `archil/`)** | **Archil (Free plan):** shared disk, checkpoints, 20 real parallel `disk.exec` runs, rewind branch, real diff, kill-and-resume test, plus thin RUN trigger/gate logic |
| 3 | **Big 3D Screen (`screen/`) — TOP VISUAL PRIORITY** | Banger 3D bank street, glowing shrinking glass vault, 40+ expressive agents, red outbreak lasers, Trust Card, cinematic 5×4 20-Futures grid with live Archil ms, BLOCKED stamp, green Recall wave, Brake gate, Archil diff & kill-test HUD, lights-out ending |
| 4 | Server, Slick Phone UI, Operator Console, Deploy, Video (`server/`, `phone/`) | Live WebSocket pipe, slick dark-mode `/join` phone app + QR, one-click `/op` Demo Director console, public URL, README "What we learned about Archil", banger demo video, submission |

## Message contract (summary; `docs/BUILD-PLAN.md` wins on conflicts)
- **server -> clients:**
  - `{t:"state", world}` (4x/sec)
  - `{t:"event", event}` where `kind` is `withdrawal | post | spike | trace | trust | recall | brake | blocked | decision | futures_start | future_done | futures_complete | archil_diff | archil_kill | rewind | bank_failed`
- **phone -> server:** `{t:"join", name, hasPass}`, `{t:"withdraw"}`, `{t:"headline", text}`
- **operator -> server:** `{t:"shock", headline}`, `{t:"run_futures"}`, `{t:"trigger_blocked"}`, `{t:"kill_sandbox"}`, `{t:"rewind", safetyOn}`, `{t:"reset", seed}`

## Timeline
| Time | Milestone |
|---|---|
| 12:00 | Lock `shared/types.ts` (10 min) + immediately start 3D Screen + Archil spike + Server skeleton in parallel |
| 12:45 | **Visual walking skeleton live:** 3D bank street rendering + phone QR join + real Archil disk/checkpoint/fork working |
| 1:45 | **All visual demo beats wired:** headline attack -> red Patient Zero lines -> Trust Card -> 20 real Archil futures grid -> BLOCKED stamp -> green Recall + Brake gate |
| 2:30 | **Archil showstoppers wired:** real Archil diff panel + live Kill-the-Bodyguard sandbox test + Archil Rewind lights-out replay + public URL live |
| 3:15 | **FEATURE FREEZE:** visual polish, timing tweaks, camera smoothness, bug fixes only |
| 3:45 | Full dress rehearsals on REAL Archil + record banger 2–3 min demo video |
| 4:30 | Submit GitHub + video + README (with measured Archil timings & learnings) |
