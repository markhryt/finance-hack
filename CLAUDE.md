# CLAUDE.md: RUN (Agentic Finance Hack, Sat Dec 5, NYC)

Every Claude on this team reads this first and follows it. **Read START-HERE.md first** (everything on one page).

## What we're building
RUN: the bank's AI bodyguard against fake-news stampedes. A judge writes a fake 30-word headline; every AI depositor reads it at once and pulls money. RUN spots the spike, traces Patient Zero, scores the source's trust (You.com + Cognee), recalls the lie from agents with a verified pass, brakes in plain code, picks moves by testing 20 futures (Archil), never lies (honesty gate), and flags who profited (Oasis). Full story + evidence: README.md. Build steps: docs/BUILD-PLAN.md.

**Where things are written down:**
- Idea, evidence, architecture: **README.md** (updated Dec 5 with the upgrade; Mark's first version in docs/README-v1-original.md)
- **THE BUILD PLAN (follow this): docs/BUILD-PLAN.md** (upgraded: fake-headline attack, Patient Zero, trust score, recall, brake, futures, honesty gate, fraud report)
- Older detailed plan: docs/SPEC.md
- Who does what: docs/TEAM-SPLIT.md
- Sponsor keys/setup: docs/PARTNER-SETUP.md
- Progress: **status/p1.md ... p4.md** (one file per person, so no conflicts) + status/decisions.md

## Rules for every Claude
1. **You'll see team status automatically.** A hook (.claude/settings.json -> .claude/team-sync.mjs) runs before every prompt. It pulls the latest main when your tree is clean and prints everyone's status. Read it before you act.
2. **Know whose file it is.** At the start of a session, ask which person you're working for (p1-p4) if it isn't clear. Only ever edit **your own** status file (status/pN.md).
3. **Say what you're doing.** Before starting a task, write it under "Doing now" in your status file, then commit and push that line right away. Others' Claudes then know.
4. **Stay in your own folder.** Before editing ANY file outside it, check that no one else lists it under "Files I'm touching". Add it to yours, then push, then edit. If someone else lists it, don't edit it: put a request in your status file instead.
5. **Commit small and often.** Run `git pull --rebase` before every push. Never force-push. Never rewrite others' commits.
6. **The shared message types are the contract.** Change them only after a decision in status/decisions.md.
7. **No keys in git.** Keys go only in `.env` (gitignored).
8. **Keep it simple. Working beats fancy.** Feature freeze at 3:15 PM.
9. **Sponsor tools must do real work:**
   - Archil (forks + git history of decisions, the $20k prize)
   - MongoDB (event log + change stream)
   - Cognee (forecaster memory)
   - You.com (cited rumor/facts)
   - Oasis (if adopted: bank war room + human OK for big moves)
   - The README lists each one.
10. **Only say checked facts on stage** (docs/SPEC.md, "Checked stage facts"). The hack rules say to build during the event: no project code existed before 11:00.

## Ownership (confirm at 11:00)
| Person | Area |
|---|---|
| 1 | Sim engine: `step(state, action, seed) -> state`, depositors, panic spread, credibility, seeded |
| 2 | Bank AI: candidates, futures runner + scoring, honesty gate, safety-off replay, Archil |
| 3 | Big screen: 3D street, futures grid, camera (react-three-fiber). 2D fallback if not ready by 3:00 |
| 4 | Server/WebSocket, MongoDB events + change stream, phone page, You.com, hosting, the 30-run number, README tools list, video, submit |

## Message contract (summary; the up-to-date version is in docs/BUILD-PLAN.md, which wins on conflicts)
- **server -> clients:**
  - `{t:"state", tick, bank:{cash,rate,message,credibility}, depositors:[{id,fear,status,hasPass,name}]}`, 4 times a second
  - `{t:"event", kind, data}`, where kind is `withdrawal | rumor | blocked | decision | forks | bank_failed`
- **phone -> server:** `{t:"join", name, hasPass}`, `{t:"withdraw"}`
- **operator -> server:** `{t:"rumor"}`, `{t:"safety", on}`, `{t:"reset", seed}`

## Timeline
| Time | Milestone |
|---|---|
| 11:00 | Agree on decisions + contract |
| 12:30 | Sim works in text: the run kills the bank with no help, and an honest message slows it |
| 1:30 | Bank AI + gate working; phone page works |
| 2:00 | Online |
| 2:30 | Futures working; 30-run number done |
| 3:00 | 3D live |
| 3:15 | Freeze |
| 4:00 | Video |
| 4:30 | Submit |
