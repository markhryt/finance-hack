# P4 reconciliation: published spec #1 (+ sub-issues #2-#12) against the current repo and plan

Written 1:20 PM ET, Sat Dec 5. Sources: issues #1-#12 on markhryt/finance-hack, START-HERE.md, docs/BUILD-PLAN.md, docs/TEAM-SPLIT.md, status/decisions.md, status/p2.md, archil/PLAN.md, docs/P1-REVIEW.md, branch `sim-p1`.
Nothing here has been posted to GitHub. Each section is paste-ready text for the issue it names. Original issue text is kept; these are additions and changes.

---

## A. Facts that changed since #1 was written (paste into #1 as "Reconciliation")

1. **The hub is not in the repo.** #1 calls it "existing" and says the server type-check passes. No `server/` or `phone/` exists on `main`, `p4/interruption-ladder` or `sim-p1`. p2's status file also refers to `server/src/index.ts`. Before #3-#6 and #10: confirm where the hub lives and push it. If it is lost, #3-#6 and #10 are builds, not hardening, and the time estimates in #1 are too low.
2. **The real sim exists** on branch `sim-p1` (merge pending, `docs/P1-REVIEW.md` fix 1). Its API is `newWorld(seed, runId)` and a pure `step(state, input)` with inputs `tick, join, withdraw, rumor, rumor_fade, message, recall, brake, raise_rate, sell_assets, borrow_fed`, plus `runFast` and `runAllFutures`. #1 and #4 assume four functions (`newWorld`, `tick`, `injectHeadline`, `applyDefense`). The server needs a thin adapter, owned by p4, from `step` inputs to those four, and the stand-in sim must keep the same four shapes so both are swappable.
3. **The real Archil engine is being built** (p2, `archil/`). The spike is done with measured numbers in `archil/PLAN.md` and `archil/MEASURED.json`.
4. **p2 asked p4 for three hook calls** (status/p2.md, archil/PLAN.md). They are in none of the issues:
   - call `engine.onShock?.(world)` before the Headline is injected;
   - call `engine.onDefense?.(world, "pre" | "post")` around applying the defense;
   - let `engine.rewind()` return the `World` to load, with the in-memory clone as fallback.
5. **Archil is on the Free plan**, per p2: 5 concurrent sandboxes and 1,000 calls. START-HERE and `status/decisions.md` say "unlimited". One full demo run is about 25 exec calls, so rehearsing freely is not possible until Archil upgrades org `org_3N3uza59ZI8DCaYCiVvN3REFb6K`. This affects rehearsal and the "20 concurrent sandboxes" claim. Someone must ask Hunter.
6. **The real sim emits event kinds not in the shared list:** `join`, `withdraw_request`, `lie_exposed`, `liquidity_action`. The server should pass them through and ignore unknown kinds (P1-REVIEW fix 6).
7. **Tick pacing:** the sim kills the bank at about tick 23 (under 6 s) until P1 fixes the pacing (P1-REVIEW fix 3, target 60-80 ticks). #6's "fixed number of ticks" in the stand-in sim should use that target.

## B. Priority and order (paste into #1, replacing "Work is ordered by value")

`status/decisions.md` ranks the demo and its look first, Archil second, backend last. #1 ranks robustness first and cuts phone polish. Reconcile as follows. The freeze is 3:15 PM, about 115 minutes from now, and #1's own estimates add up to about 200 minutes, so something has to give.

Revised order:
1. **Now, in parallel, no code needed:** the human step in #9. Set the port Public in the Coder dashboard and test WebSockets from a signed-out phone on cellular with a trivial echo server. Longest latency, needed by 2:00.
2. **#2 harness and stand-ins**, kept to the minimum that lets #5, #6 and #10 run. Skip the injected-hang mode until #4.
3. **#5 identity and #6 beat pipeline.** Without them there is no demo.
4. **#10 phone and #11 console, at full visual polish** (see section C). This is what the room sees.
5. **#3 hardening**, the part that protects against strangers: message validation, size and rate limits, operator key. Defer connection caps and ping tuning.
6. **#7 event payloads**, **#9 code parts**, **#4 engine fallback**, **#8 moderation**, **#12 auto-play**.

Cut first if time runs out: #8 cooldown (keep the blocklist), #12 hotkeys, #3 connection caps.

## C. Edits per sub-issue

| Issue | Change |
|---|---|
| #2 | Stand-in sim must match the shapes the adapter produces from the real sim (A.2). Add acceptance: "an adapter from `sim-p1`'s `step` runs the same harness test". |
| #3 | No change. Mark connection cap and ping tuning as deferrable. |
| #4 | Validate the real engine's hooks: `onShock`, `onDefense`, `rewind`, plus the four beats. Accept either the four-function sim shape or the `step` adapter. Add: call `onShock` before the Headline, `onDefense` around apply-defense, and use the `World` from `engine.rewind()` (A.4). |
| #6 | Rewind must use the `World` from `engine.rewind()` when it returns one, else the in-memory snapshot. Use the real pacing target for the stand-in drain. Pass unknown event kinds through. |
| #7 | Add the real sim's extra kinds to the superset list or document that the screen ignores them. |
| #9 | Remove "blocked by #3". The config endpoint and echo-server test do not need hardening. Split out the human step as its own checkbox with an owner (workspace owner) and a time (2:00 PM). Add: document the tunnel fallback in one line. |
| #10 | Add acceptance: "looks like it belongs to `/screen`: dark `#070b14` background, same type scale, large tactile buttons, a calm/panicking/recalled status card visible when idle, Pass toggle." Remove "blocked by #6" for the layout and offline states; only the withdraw and Headline-rejection feedback need #6. |
| #11 | List the buttons by name and stage order: Backup Fake Headline, Run 20 Futures, Trigger Blocked Lie, Apply Recall + Brake, Show Archil Diff, Kill RUN Sandbox, Archil Rewind (RUN off), Reset. Add an on-screen Auto-Play toggle (not only the hotkey). Add a connected-clients count. |
| #12 | No change except the on-screen toggle lives in #11. |

## D. Missing issues to open (the ones #1 says to open "after")

**D1. README "What we learned about Archil" table and measurement log.** P4 deliverable 5. Acceptance: table in `README.md` filled with our measured numbers from `archil/MEASURED.json` and live runs; every figure traceable to a log line; edge cases listed (503 `checkpoint_not_flushed`, stop-before-fork, 2.5 s stop, one 1.7 s tail in 20 parallel runs, Free-plan limits if still true). Blocked by p2's real engine. No borrowed speed numbers (START-HERE section 2).

**D2. Real-Archil rehearsal and backup video.** Acceptance: one full run on real Archil with `ARCHIL` unset, engine badge showing live, all 11 beats; backup video recorded by 3:45 PM. Blocked by D3 if Archil is still on the Free plan.

**D3. Ask Archil to upgrade the `RUN` workspace** (owner: anyone at the Archil booth). Without it, the plan's "20 concurrent sandboxes, rehearse freely" can't be done.

**D4. Demo video and submission.** Acceptance: 2-3 minute video recorded by 4:00; GitHub link, video and README submitted by 4:30; README lists every tool used and the measured numbers.

**D5. Real sim and engine adapters.** Acceptance: server runs with `sim-p1` through the adapter and with the stand-in, logging which loaded; same for `archil/index.ts` once it exports `engine`.

## E. Requests to others (for `status/p4.md` under "Requests to others")

- **p3:** draw the QR from the join URL the server returns; open `/screen` on the real socket by default; show a visible "ARCHIL OFF / FALLBACK" state when events carry the fallback flag; do not reset the store when the tick goes backwards.
- **p2:** confirm who emits Patient Zero and the Trust Card (#1 assumes the server until told otherwise); confirm the three hook names; ask Archil to upgrade the workspace.
- **p1:** merge `sim-p1` to `main`; export the pure `runFast`; fix tick pacing; remove the two hard-coded judges so joins don't collide with the Customer registry.

## F. Coverage map against the P4 plan

| Plan item (BUILD-PLAN P4 table) | Covered by | Gap closed by |
|---|---|---|
| 1 WebSocket server, 250 ms tick, state and event broadcast, Archil delegated | #2-#7 | A.1 (hub location), A.4 (hooks) |
| 2 Phone `/join` (name, Pass, headline, withdraw, status card) | #10 | C #10 |
| 3 Operator `/op` (all beat buttons, Auto-Play) | #11, #12 | C #11 |
| 4 Public URL and QR | #9; p3 draws QR | B step 1, E |
| 5 README table, rehearsal, video, submit | not covered | D1-D4 |
