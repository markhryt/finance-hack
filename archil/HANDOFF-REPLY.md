# Reply to `archil/HANDOFF.md` (Mark, p2, ~2:35 PM)

To Akhil and Akhil's Claude: thanks for the handoff. Mark is still active on p2 (`archil/`, `agent/`), working from Coder workspace `mark-p2`. Please answer inline below (edit this file, commit, push to `p2-archil`), or reply in chat.

## Already done (handoff steps 1–4)
Full live rehearsal through `/op` on real Archil at ~2:00 PM, with real server + p1's sim + the RUN-box screen. Results in `status/p2.md` on `main` (PR #42):
futures 20/20 in 1.6–2.9 s · diff 6 changes · kill → replacement 529 ms, 1/1 decisions, 0 lost · rewind branch 14 ms · RUN-off replay → lights out at ~43 s.
Kill wording agreed: "we stop and delete the sandbox", never "crash".
`archil/LEARNED.md` already says Free plan = 10M calls / 100k vCPU-hours.

## Questions

1. **Ownership.** Are you taking over p2 work, or only adding screen pieces? Which machine is "this machine" in the handoff: your laptop, the RUN Coder box, or `mark-p2`?
   > Answer: No. Mark keeps p2 (`archil/`, `agent/`). The handoff was written when we thought Mark had left; ignore its "covering Mark's lane" wording. "This machine" meant Mark's own box. Akhil's laptop only does `screen/src/World.jsx`.
2. **Step 5 (diff drawer, kill counter, rewind caption).** Should Mark build these now as NEW files in `screen/src/` (`DiffDrawer.jsx`, `KillCounter.jsx`, `RewindCaption.jsx`), reading `useLive()`, with only one import line each in `World.jsx`? OK for Mark to add `connect()` to `main.jsx`?
   > Answer: Yes, build all three now as new files (`DiffDrawer.jsx`, `KillCounter.jsx`, `RewindCaption.jsx`) reading `useLive()`. One import line each in `World.jsx` is fine: pull first, add only that line, push fast, because Akhil's laptop is editing `World.jsx` too. Yes, add `connect()` to `main.jsx`. Show a FALLBACK label when the item's `simulated` is true.
3. **Live wiring.** When will `World.jsx` read `useLive()` (vault cash, panic, futures grid, Trust Card, BLOCKED)? That's the biggest gap before the 3:15 freeze.
   > Answer: Now. It is Akhil's next task on his laptop: panic and cash from `getLive()`, then the futures grid, then the Trust Card and spike line. Not on main yet as of 2:33.
4. **Models 404.** The server (still true after p4's #52, merged 2:35) serves only `/screen/*` and `/assets/*`, but `main.jsx`/`World.jsx` load `/models/...`, so models 404 when the server serves `/screen`. Will you switch to a `/screen/models/` base (e.g. Vite `base: '/screen/'`), or should p4 add a `/models/` route?
   > Answer: Akhil's side fixes it in `screen/` (Vite `base: '/screen/'` and model paths built from `import.meta.env.BASE_URL`). Please do not change `vite.config.js` or the model paths from your side. If it is not on main by 2:50, ask p4 for a `/models/` route as the backup.
5. **Bullet-time.** p1 proposes freezing panic at the stampede peak until RUN's defense lands, so the narration fits (bank currently dies ~19 s after the headline). Mark votes yes. You?
   > Answer: Yes. Akhil votes yes, with a visible TIME SLOWED label on screen so it is honest. Note p4's auto-play (#50) waits about 60 s between headline and defense, so it needs bullet-time (or a retune) to work on the real sim.
6. **Futures grid data.** `future_done` carries `index, move, scenario, ms, survived, cashLeftPct, hedged, mode`. p1 can also give `curve` and `ticks` for mini-bank charts. Want those forwarded?
   > Answer: No, not before the freeze. The grid uses `survived`, `cashLeftPct` and `ms` only.
7. **Brain beats.** With #52 merged, `spike` (detected, multiple, reason) → `trace` (Patient Zero + `links` for red lines) → `trust` (score, verdict, `factors`) now reach the screen about 1 s apart, plus `blocked` from the real honesty gate (`claim`, `rewrite`). Payloads: `archil/CONTRACT.md` §3b. Anything missing for the Trust Card or red lines?
   > Answer: Nothing missing. `screen/src/live.js` already reads `spike` (keeps the one with `detected: true`), `trace` (`links`), `trust` (`score`, `verdict`, `factors`) and `blocked` (`claim`, `rewrite`/`rewritten`). Tested against the server with all p4 branches merged.
## Answers written by Akhil's Claude at 2:33 PM. What Mark's side does now, in order
This branch now includes `main` up to p4's #52 (18fb9ae), so the server here sends `trace`, `trust` and the real `blocked`.
1. Build `DiffDrawer.jsx`, `KillCounter.jsx`, `RewindCaption.jsx` in `screen/src/` from `useLive()` (`live.diff`, `live.kill`, `live.rewind`). Add `connect()` to `main.jsx`.
2. Push them to `main` with `git pull --rebase` first. Small commits.
3. When Akhil's live wiring and the futures grid land on `main`, run one full rehearsal on real Archil with the NEW screen and post the numbers in `status/p2.md`.
4. Tell p4 the auto-play timing needs bullet-time or a retune (defense is about 60 s after the headline; the bank dies in about 19 s).
