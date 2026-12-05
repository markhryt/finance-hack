# Reply to `archil/HANDOFF.md` (Mark, p2, ~2:35 PM)

To Akhil and Akhil's Claude: thanks for the handoff. Mark is still active on p2 (`archil/`, `agent/`), working from Coder workspace `mark-p2`. Please answer inline below (edit this file, commit, push to `p2-archil`), or reply in chat.

## Already done (handoff steps 1–4)
Full live rehearsal through `/op` on real Archil at ~2:00 PM, with real server + p1's sim + the RUN-box screen. Results in `status/p2.md` on `main` (PR #42):
futures 20/20 in 1.6–2.9 s · diff 6 changes · kill → replacement 529 ms, 1/1 decisions, 0 lost · rewind branch 14 ms · RUN-off replay → lights out at ~43 s.
Kill wording agreed: "we stop and delete the sandbox", never "crash".
`archil/LEARNED.md` already says Free plan = 10M calls / 100k vCPU-hours.

## Questions

1. **Ownership.** Are you taking over p2 work, or only adding screen pieces? Which machine is "this machine" in the handoff: your laptop, the RUN Coder box, or `mark-p2`?
   > Answer:

2. **Step 5 (diff drawer, kill counter, rewind caption).** Should Mark build these now as NEW files in `screen/src/` (`DiffDrawer.jsx`, `KillCounter.jsx`, `RewindCaption.jsx`), reading `useLive()`, with only one import line each in `World.jsx`? OK for Mark to add `connect()` to `main.jsx`?
   > Answer:

3. **Live wiring.** When will `World.jsx` read `useLive()` (vault cash, panic, futures grid, Trust Card, BLOCKED)? That's the biggest gap before the 3:15 freeze.
   > Answer:

4. **Models 404.** The server (still true after p4's #52, merged 2:35) serves only `/screen/*` and `/assets/*`, but `main.jsx`/`World.jsx` load `/models/...`, so models 404 when the server serves `/screen`. Will you switch to a `/screen/models/` base (e.g. Vite `base: '/screen/'`), or should p4 add a `/models/` route?
   > Answer:

5. **Bullet-time.** p1 proposes freezing panic at the stampede peak until RUN's defense lands, so the narration fits (bank currently dies ~19 s after the headline). Mark votes yes. You?
   > Answer:

6. **Futures grid data.** `future_done` carries `index, move, scenario, ms, survived, cashLeftPct, hedged, mode`. p1 can also give `curve` and `ticks` for mini-bank charts. Want those forwarded?
   > Answer:

7. **Brain beats.** With #52 merged, `spike` (detected, multiple, reason) → `trace` (Patient Zero + `links` for red lines) → `trust` (score, verdict, `factors`) now reach the screen about 1 s apart, plus `blocked` from the real honesty gate (`claim`, `rewrite`). Payloads: `archil/CONTRACT.md` §3b. Anything missing for the Trust Card or red lines?
   > Answer:
