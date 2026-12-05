# Team decisions (LOCKED — Dec 5, 12:00 PM)

## Decided (EVERYONE FOLLOWS THESE)

1. **Priority order is locked:**
   - **#1: The Live Demo + A Banger Look.** Cinema-grade 3D big screen, slick phone UI, tight choreography, one-click operator triggers. **NO "2D fallback" mindset** — invest upfront in making the 3D scene and HUD look incredible.
   - **#2: Deep, Undeniable Archil Incorporation (REAL AND MEASURED; Free plan, see Corrections below).** Use real Archil primitives visibly on stage:
     - Shared Archil disk as the bank's live state
     - Real checkpoints (pre-headline, pre-brake, post-brake)
     - **20 real parallel `disk.exec` runs** for the 20 Futures, displaying real measured ms on screen
     - Real Archil rewind branch (`disk.createBranch({ fromCheckpoint })`) for the RUN-off lights-out replay
     - Real Archil diff (`GET /api/disks/{id}/checkpoints/{from}/diff/{to}` / `archil diff`) shown in the UI
     - Live Kill Test ("You can't kill the bodyguard": kill a sandbox live, recover from the Archil disk with 0 lost)
     - Real "What we learned about Archil" table in README with our measured numbers
     - Rehearse on REAL Archil, counting calls (Free plan). Keep `ARCHIL=off` strictly as an emergency stage-Wi-Fi fallback.
   - **#3 (Last Priority): Complex Backend Functionality.** Keep the sim, spike detector, trust score, honesty gate, and candidate logic dead simple, deterministic, and demo-tuned.

2. **Stack:**
   - Big screen (`/screen`): React + Three.js (`react-three-fiber` + `@react-three/drei` + bloom/postprocessing if smooth) — dark institutional war-room aesthetic, glowing cash vault, smooth camera choreography.
   - Phone (`/join`) + Operator Director (`/op`): Clean, fast dark-mode web UI served by the same Node/TS server (or Next.js / Vite static bundle).
   - Server + Sim + Archil Engine: Node 22 + TypeScript + WebSocket + `disk` SDK (`npm i disk`).
   - LLM: Single tiny helper (`llm()`) using whatever key is fastest (Claude or Gemini), only where needed — never let an LLM latency spike stall a demo beat.

3. **Explicitly DEMOTED to Last Priority / Cut Immediately if Behind:**
   - Complex economic simulation math or 30-run statistical benchmark harnesses
   - Live Bedrock MCP Depositor Agents (`docs/SPEC-STREAMS.md`) — only add if demo visuals + Archil are already 100% locked
   - Cognee memory graph
   - Oasis war room / fraud report
   - Karpathy self-improving autoresearch loop
   - Heavy MongoDB Atlas change-stream plumbing (Archil disk is the real source of truth; MongoDB optional only if trivial)
   - Complex You.com web verification (1 quick call with instant clean fallback if slow/offline)
   - Disaster Shock / `deposit` flow

4. **Demo Safety Net:**
   - Operator console (`/op`) has one-click buttons for every single demo beat + a backup fake headline so the stage demo can NEVER stall.
   - Record a crisp backup video on REAL Archil by 3:45 PM.

## Proposed (not yet locked; reply in the PR)

5. **Player agents.** Each QR joiner gets a named agent with a stance (trusting / skeptic / herd) that changes how the sim's fear loop treats it, plus a templated "your agent says" log line. Needs `Depositor.persona`, `Depositor.agentLog`, a `persona` sim input and a `playerId` on `join`. Spec: `docs/PLAYER-AGENTS.md`. Proposed by p4.

## Still to fill in (names only)
- Assign `p1`, `p2`, `p3`, `p4` in `status/p1.md`..`status/p4.md`.

## p4 additive contract changes (Dec 5, ~1:30 PM)
- `PhoneMsg.join` gets optional `token` (stable per phone) so a reconnect reuses its depositor instead of adding a ghost.
- `ServerMsg` gets `{ t: "notice", text }` (one phone: rate limited, bank full). Existing clients ignore unknown message types.
- `Engine` (server/src/engine.ts) gets the optional hooks from `archil/CONTRACT.md`: `init(world)`, `onTick(world)`, `onShock(world, headline)`, `onDefense(world, "pre"|"post", decision?)`, `onReset(world)`; `rewind()` may return the `World` it loaded. Every awaited hook has a 2.5 s timeout (init 20 s) so Archil can never stall a beat. `apply_defense` is queued with the other Archil beats; `kill_sandbox` is not.
- `world.runId` is now `<bootId>-<seed>` so Archil checkpoint/branch names never repeat after a server restart.

## Corrections (p4, Dec 5, after p2's spike; supersede the numbered text above)

6. **Archil plan is Free, not unlimited.** Workspace `RUN`: 5 concurrent sandboxes, 1,000 exec calls, about 25 calls per full demo run (`archil/PLAN.md`, `status/p2.md`). "Unlimited" had no source. Count calls, keep about 100 in reserve for the stage, and ask Hunter to upgrade in writing.
7. **The 20 futures are 20 parallel `disk.exec` runs.** `sandbox.fork()` was never benchmarked and is capped at 5 on Free. Say "disk.exec" on screen and in the README, not "forks".
8. **Primitive wording.** Checkpoint = `archil checkpoints create` inside a `disk.exec`. Branch = SDK `disk.createBranch`. Diff = REST, metadata only. Kill = graceful `stop()` + `delete()` (about 3 s to recovered) unless `kill -9 -1` is run first; do not say SIGKILL otherwise.
9. **Provenance.** Anything not produced by a live Archil call must be labelled (`mode: "fallback"`), and no on-screen ms may come from the fallback engine. Details: `docs/research/round8-archil-coder-audit/AUDIT.md`.
