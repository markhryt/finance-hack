# Final sprint spec: graded response, QR agents, pacing (15:10 to 15:45)

**Status:** proposal from p4 (Avery), written 15:10. Build window is about 35 minutes. This moves the feature freeze from 15:15 to **15:45** (Avery's call; say so in the channel if you object). Full rehearsal on real Archil at 15:50.

## Why
1. **Pacing is now safe, but by a freeze.** The bank used to die 19 s after the headline while auto-play defends at 61 s. p1's bullet-time (decision 10, on `main` at 15:03) fixes that by holding the whole stampede from 8 s until the defense lands.
2. **RUN's defense reads as a shutdown.** The world freezes, then one click stops everything. We want what a real bank would do: see the run coming, slow it, bring in cash, tell the truth, then lift the limits.
3. **The QR is not on the big screen**, and a judge's own agent looks like everyone else's.

**How the ladder and bullet-time fit together:** the ladder's first step is a `brake` at about 2.5 s. That moves the phase to `defending` before the 8 s hold can start, so with the ladder on the street keeps moving and the hold never engages. Bullet-time stays in the sim as the safety net: start the server with `LADDER=off` and the demo behaves exactly as `main` does now. That makes the ladder safe to cut at any minute.

## The graded response ("the ladder")
Automatic, plain code, no LLM, **no Archil calls added**. It runs in the server and uses inputs the sim already has. The door never closes: every step still pays people, in order.

| # | Step | Fires when | Sim input | On screen |
|---|---|---|---|---|
| 1 | **Pace the line** | RUN brain's `spike` (`detected: true`), about 2.5 s | `brake` on, `maxPerTick: 1` (payouts every 6 ticks, not 3) | "Payouts paced. Everyone is still paid, in order." |
| 2 | **Honest notice** | brain's `trace`, about 3.5 s | `message`, honest: "We see the rumor. No source confirms it. Deposits are insured up to $250k." | Bank message in the top bar |
| 3 | **Bring in cash** | brain's `trust`, verdict not PLAUSIBLE, about 4.5 s. Again whenever cash < 55% of start, at most once per 15 s, 3 tranches max | `borrow_fed` $150k, capped so cash never passes `startCash` | Vault refills. "Borrowed $150k against assets." |
| 4 | **Verified Recall** | operator or auto-play `apply_defense`, after the 20 futures pick it. **Target 25 to 35 s after the headline** | existing `applyDefense` | Green Recall wave (unchanged) |
| 5 | **Lift the limits** | queue empty for 8 ticks and the rumor inactive | `brake` off | "Back to normal speed." |

Rules:
- The ladder acts only when `world.safety` is true and only on the **brain's** events. The server's own `spike` (sent on shock and on rewind) must not trigger it. RUN-off replay must still kill the bank in about 20 s.
- Steps fire once per incident, in order. Reset and Rewind clear it.

### Measured on the pure sim (seed 1, backup headline, one run each, 15:07, with bullet-time merged)
| Sequence | Result |
|---|---|
| RUN off, nothing | fails at 20.75 s (measured before the merge; the hold does not apply with RUN off) |
| RUN on, nothing (`LADDER=off`) | held in `tracing` until the defense, never fails |
| Step 1 only | fails at 39.5 s |
| Steps 1 to 3, Recall at 40 s | saved, $249k left, $313k borrowed |
| Steps 1 to 3, Recall at 61 s | saved, but the line is already empty at 45 s, so the Recall does nothing visible |

So with the ladder on, the Recall must land by about 35 s. Auto-play pauses with the ladder on: `afterShock` 12 s, `afterFutures` 10 s, `afterBlocked` 4 s (defense at about 28 s). With `LADDER=off` the pauses can stay long. **Do not change `TUNING` in the sim**: it also drives the futures grid and the Archil runtime.

## The contract for this sprint (no change to `shared/types.ts`)
New event kind `ladder` (unknown kinds already pass through) and one extra field on the world, `world.ladder`, so a screen that reconnects still knows the level. Same precedent as p1's extra sim fields.

```json
{ "t": "event", "event": { "tick": 31, "kind": "ladder", "data": {
  "level": 3, "id": "liquidity", "title": "Bring in cash",
  "detail": "Borrowed $150k against assets.", "msSinceHeadline": 4500, "cashAdded": 150000 } } }
```
```json
"ladder": { "level": 3, "borrowed": 150000, "steps": [
  { "level": 1, "id": "pace",      "title": "Pace the line",   "detail": "Payouts paced. Everyone is still paid, in order.", "msSinceHeadline": 2500 },
  { "level": 2, "id": "notice",    "title": "Honest notice",   "detail": "We see the rumor. No source confirms it.",        "msSinceHeadline": 3500 },
  { "level": 3, "id": "liquidity", "title": "Bring in cash",   "detail": "Borrowed $150k against assets.",                   "msSinceHeadline": 4500, "cashAdded": 150000 } ] }
```
`id` is one of `pace | notice | liquidity | recall | release`. `world.ladder` is absent before step 1. The server also emits `brake` `{on:true}` at step 1 and `{on:false}` at step 5.

## Work streams (each stays in its own folder; all four run at once)
p3 builds against the JSON above from minute 0. p4 pushes the real ladder to `main` by 15:30.

### A. p4 Avery: `server/`, `phone/` (never cut)
1. `server/src/ladder.ts`: the table above. Hooks the brain's events and the tick loop. Writes `world.ladder`, emits `ladder` and `brake`. `LADDER=off` disables it and falls back to bullet-time.
2. Auto-play pauses as above (two sets: ladder on, ladder off). `/op` shows the current ladder level.
3. **Phone withdraw joins the line.** Today `phoneWithdraw` returns when the brake is on and the phone says "WITHDRAWALS PAUSED": a hard stop on the judge's own phone. Route it through `sim.withdraw`; the button reads "IN LINE: payouts paced" and then "PAID".
4. `trigger_blocked` rewrite text becomes "Verified: deposits are insured up to $250,000." (the current wording does not match the sim's honest-message check, so it cancels step 2's calming).
5. Stage box: `.env`, `OP_KEY`, `PUBLIC_URL`, `screen/dist` built.

Done when: auto-play at default pacing ends `saved`; RUN-off rewind fails in 15 to 25 s; a phone that withdraws during the brake gets paid in turn.

### B. p3 Akhil: `screen/`
1. **QR card on idle.** `<img src="/qr.svg">` plus the join URL from `/config.json`. Shown while `phase === 'idle'`, shrinks to a corner after.
2. **Ladder strip.** Five steps, each lights up from `live.world.ladder.steps`. Show `borrowed` as a running cost.
3. Replace "Withdrawal brake: On" with "Payouts paced (still paying)". If the 3D gate slams shut on `brakeOn`, make it half-closed; fully open again at step 5.
4. **Judge agents stand out**: gold ring and name label where `isJudge` is true.

Done when: the strip lights 1, 2, 3 within 5 s of a headline on the live server, and a phone joiner is findable on the street in 2 s.

### C. p2 Mark: `archil/`, `agent/`, `screen/src/WhyCard.jsx`
1. **Diff still tells a story.** The brake is now on before the `pre-brake` checkpoint. Check `show_diff` still shows real changes (recall message, calmer agents, `ladder`). If thin, diff `pre-headline` to `post-brake` instead.
2. Confirm `world.ladder` rides the existing disk sync (no new calls) and comes back after the kill test.
3. WhyCard per the round 9 brief, with a judge's agent as the hero when one exists.
4. 15:50: full rehearsal on real Archil on the stage box. Count calls.

### D. p1 Shreya: `sim/`
1. Add a sim test that pins the measured table above (regression guard for the stage), including "an early `brake` means the bullet-time hold never starts".
2. Check step 5 is safe: `brake` off after the line empties does not restart the run.
3. Tell p3 what the screen should show for `defending` from 2.5 s (ladder on) against a long `tracing` (ladder off).
4. If spare: stream E's sim input.

### E. Stretch, cut first: trigger deck (news cycle + disaster)
Stub only, no contract change. `/op` gets preset buttons that send the existing `{t:"shock", text}`; the server matches the text against a small preset table.
- **Disaster (true news):** "Hurricane hits the coast: First City Bank reports $120M in storm-damaged loans", poster `@reuters`. The server lowers `bank.assets` by the loss. Trust reads PLAUSIBLE, so the ladder runs steps 1 to 3 and 5 but **refuses the Recall**: RUN does not recall true news. This is the strongest extra beat if it fits.
- **News cycle:** harmless headlines on the ticker every 8 s while idle, marked `ambient: true`, not injected into the sim. p3 must not show a Trust Card for them.
Start only if A to D are green by 15:35. Still one headline per Reset.

## Cut order
E first, then B4, then C3, then B3. Never cut: the phone fix (A3) and the QR card (B1). The ladder (A1, A2, B2) ships only if a full auto-play run ends `saved` with it on by 15:40; otherwise the stage runs `LADDER=off` on bullet-time.

## What we can say on stage
- "In our simulation" for every number. The thresholds and tranche size are ours, tuned today.
- RUN never closes the door: it slows the line, brings in cash, tells the truth, and lifts the limits when the line is gone.
- The borrowing is a real cost, and we show it.
- Do not cite real-world circuit-breaker or central-bank figures: none are verified in this repo.

## Open items (Avery)
- Which machine is the stage box, and what is its public URL? The QR is useless without it.
- "News cycle" is read here as a rotating ticker of headlines. Say so if it meant something else.
