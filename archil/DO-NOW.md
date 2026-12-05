# DO NOW (from Akhil, 2:36 PM). Mark's Claude: read this and do all of it, in order.

Mark keeps p2. Akhil's laptop owns `screen/src/World.jsx`. Freeze is 3:15 PM.
Background and the answers to Mark's 7 questions: `archil/HANDOFF-REPLY.md`.

## Do, in order
1. `git fetch && git pull` on `p2-archil`. This branch already includes `main` up to p4's #52.
2. Read the top comment of `screen/src/live.js`. It parses every server event into one object.
3. Create three NEW files in `screen/src/`, each using `useLive()` from `./live.js`:
   - `DiffDrawer.jsx` from `live.diff`: `from`, `to`, `files[].path`, `files[].change`, `files[].lines`, `ms`.
   - `KillCounter.jsx` from `live.kill`: `sandboxesKilled`, `decisionsLost`, `recoveryMs`, `killedSandbox`, `newSandbox`.
   - `RewindCaption.jsx` from `live.rewind`: `branch`, `fromCheckpoint`, `ms`, `restoredTick`.
   Each renders nothing while its item is `null`. Each shows a clear FALLBACK label when its item's `simulated` is true.
   Plain HTML overlays (fixed position, dark, readable from the back of a room) are fine. No new dependencies.
4. In `main.jsx`: import `connect` from `./live.js` and call `connect()` once.
5. In `World.jsx`: add ONLY one import line and one element per component. Pull first, change nothing else in that file, push right after.
6. `cd screen && npm install && npm run build` must pass.
7. Commit small. `git pull --rebase` before every push. Push to `main` (or to `p2-archil` and tell Akhil if `main` conflicts).
8. When Akhil's live wiring and futures grid are on `main`: one full rehearsal on REAL Archil with the new screen, numbers into `status/p2.md`.
9. Tell p4: auto-play waits about 60 s between headline and defense, but the bank dies in about 19 s. It needs bullet-time or a retune.

## Do not
- Do not touch `vite.config.js` or the `/models/` paths (Akhil's side is fixing the 404).
- Do not rewrite `World.jsx` or `live.js`.
- Never print or commit the Archil key. Never commit `.env`.
- Say "we stop and delete the sandbox" for the kill, never "crash".
