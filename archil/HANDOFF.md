# P2 handoff (2:25 PM): Akhil is covering Mark's lane from this machine

This branch = `main` as of 2:25 PM + this file. It has the new 3D screen (`screen/`) and `screen/src/live.js`.

## Where things stand
- Sim, Archil engine and RUN brain are on `main` and tested.
- The new screen is on `main` but only has a panic slider. `screen/src/live.js` already parses every server event (tested against the real server); nothing uses it yet.
- AJ's server fixes are on `p4/stage-glue` (not on `main` yet). Until that merges, the server does not send `trace` (Patient Zero) or `trust` (Trust Card), and `blocked` is a fixed text.
- Archil Free plan: 10M serverless calls (not 1,000). Rehearse on real Archil freely.

## Work for this machine, in order
1. Check `.env` has `ARCHIL_API_KEY` (do not print it).
2. Build the screen: `cd screen && npm install && npm run build`.
3. Start the server with real Archil (no `ARCHIL=off`) and an `OP_KEY`. `/health` must show archil mode `live`.
4. One full run through `/op`: headline, 20 futures, blocked, defense, show diff, kill sandbox, rewind with RUN off. Write down each step's real result and time, and anything that failed.
5. Add three components as NEW files in `screen/src/` (import them from `World.jsx`, do not rewrite it; Akhil's laptop is editing `World.jsx`):
   - Diff drawer from `live.diff`: `files[].path`, `files[].lines`, `ms`.
   - Kill counter from `live.kill`: `sandboxesKilled`, `decisionsLost`, `recoveryMs`.
   - Rewind caption from `live.rewind`: `branch`, `fromCheckpoint`, `ms`.
   Use `useLive()` from `live.js`. Show a FALLBACK label whenever the item's `simulated` is true. Call `connect()` once in `main.jsx` if nobody has yet.
6. Say "we stop and delete the sandbox" for the kill beat, never "crash": it is a graceful stop.
7. Fix any doc that still says the Free plan is 1,000 calls (see `archil/LEARNED.md`).
8. Update `status/p2.md`, commit small, `git pull --rebase`, push. Never commit `.env`.

## Rules for two machines on `screen/src/`
- Akhil's laptop owns `World.jsx` (live data, futures grid, trust card).
- This machine only adds new files, plus one import line each.
- Pull before every push on both.

## Prompt to paste into Claude on this machine
> I'm on p2's machine, covering Mark's lane. Read `CLAUDE.md`, `archil/HANDOFF.md`, `archil/CONTRACT.md` and the top comment of `screen/src/live.js`, then do the numbered work in `archil/HANDOFF.md` in order. Tell me the real Archil result and timing of each demo step. Never print or commit the key.
