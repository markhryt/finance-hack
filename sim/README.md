# sim: the rules of the fake bank world

No AI, no graphics, no npm packages. Needs **Node 22.18 or newer** (it runs `.ts` files directly).
`cd sim && npm test` runs the tests. `npm run sim` prints a demo run.

## Use it (server, P4)
The server loads **`sim/index.ts`**, four functions that change the world in place:
`newWorld(seed)`, `tick(world)`, `injectHeadline(world, text, poster)`, `applyDefense(world)`.
`applyDefense` does nothing when `world.safety === false` (the RUN-off rewind replay). Extras: `join(world, who)`,
`withdraw(world, id)`, and `drainEvents()`, which returns the sim's own events with exact withdrawal amounts
(use these instead of working out amounts from balances). A paid depositor's `balance` drops to 0.
Checked against the real server on `main`: it logs `sim: loaded sim/index.ts`, and a headline fills the line
and fails the bank about 70 ticks later.

Or call the pure `step` directly:
```ts
import { newWorld, step } from '../sim/src/index.ts';
let state = newWorld(seed, runId);                       // 40 depositors, $600k cash, no judges yet
({ state, events } = step(state, { kind: 'join', name: "Dana's agent", id: 'dana', hasPass: true }));
({ state, events } = step(state, { kind: 'rumor', text, claimsSource: 'Reuters' }));   // judge headline
({ state, events } = step(state, { kind: 'tick' }));     // every 250 ms
({ state, events } = step(state, { kind: 'brake', on: true }));
({ state, events } = step(state, { kind: 'recall' }));
```
`step` is pure: it never changes the state you pass in.

**Time model: only `tick` moves the clock.** Joins, headlines, brake, recall, withdraw and the rest are
instant actions at the current tick. Phones joining never speed up the panic.

Inputs: `tick`, `join`, `withdraw`, `rumor`, `rumor_fade`, `message`, `recall`, `brake`, `raise_rate`,
`sell_assets`, `borrow_fed`. `World` is an alias of `WorldState`.

Posts are kept oldest first, so the newest headline is `posts.at(-1)` (same as the server's stand-in sim).

Events: `withdrawal`, `post`, `spike`, `recall`, `brake`, `bank_failed`, plus `join`, `withdraw_request`,
`lie_exposed`, `liquidity_action`. **Ignore event kinds you don't know.** The sim sets the phases
`panic`, `tracing` (bullet-time, below), `defending`, `saved`, `dead`. The server / RUN sets `idle`, `futures`, `rewinding`.

## Bullet-time (RUN on only)
An undefended bank dies about 19 s after the headline, but the stage script needs about 85 s before RUN acts.
So with `world.safety === true`, `TUNING.bulletTimeAfterTicks` (32 ticks = 8 s, bank at about 50-65% cash) after the
headline the sim moves `panic` to `tracing` and **holds**: fear, the line, the teller and the rumor stop and no payouts
happen, but `tick` keeps counting. Phase `futures` (set by the engine) holds the same way. `recall` or `brake`
moves the phase to `defending` and time runs again, however long the hold lasted. **A world whose brake is already on
never holds**, even if the engine sets phase `futures` on top of `defending` (this is what keeps the street moving when
the server's graded ladder brakes at about 2.5 s). With `safety === false` (the
rewind replay) there is no hold, so the bank still dies in about 19 s. `runFast` always plays in real time (it
ignores the hold), so the 20 futures give the same grid whether the live world is held or not.
For tests and headless runs that want the old "no defense, bank dies" behaviour, set `safety: false`.

## The 20 futures (P2)
One future = one command. It reads a saved `WorldState` and writes one result:
```
node sim/src/run-future.ts --world world.json --index 7 --out result.json
node sim/src/run-future.ts --world world.json --move recall_brake --scenario fed_slow --out result.json
```
`--index N` (0 to 19) uses the big screen's grid numbering (`archil/CONTRACT.md`): `index = world * 5 + column`, so
scenario = `WORLD_SCENARIOS[floor(N/5)]` and move = `BANK_MOVES[N % 5]`. The result's `index` is the same number.
The result has `index, move, scenario, survived, failedAtTick, finalCash, cashLeft, ticks, curve, finalCashPct,
withdrawalsTotal, fedBorrowed, panickedEndCount, settled, ms` (`ms` is the run's own time).
`cashLeft` = `finalCash`; `ticks` = ticks simulated; `curve` = bank cash as % of start at every tick
(length `ticks + 1`), for drawing each mini-bank. `step.ts`, `futures.ts` and friends use no Node APIs, so they
can be bundled; only `run-future.ts` uses Node. The Archil sandbox image needs Node 22.18+.

Fork from the **live** world (tick 15 to 40, when the panic is on screen). A world with no headline yet is
a degenerate fork: a recall at tick 0 stops everyone reading.

**Fairness.** A scenario does the same thing to every move; the move is the only difference:
`rumor_fades` (headline loses its audience at tick 4), `rumor_worse` (one stronger follow-up at tick 12),
`second_headline` (fake headlines at ticks 10 and 24), `fed_slow` (no Fed loan; in the other three worlds
every move may take one $140k loan once cash is under 40%). `recall_brake` is defined as "brake now, recall
now, and keep recalling each new fake headline within 2 ticks"; no other move recalls anything.
`survived` means the bank is open **and calm** at the end (at most 2 agents in line), so a slow death is not
survival. Results do not change with a longer horizon.

Typical grid, forked at tick 25 (same shape on seeds 1 to 40):
| Move | fades | worse | 2nd headline | Fed slow |
|---|---|---|---|---|
| Do nothing | alive | dead t84 | dead t84 | dead t69 |
| Raise rate | alive | dead t84 | dead t84 | dead t69 |
| Brake only | alive | dead t144 | dead t144 | dead t114 |
| **Recall + brake** | alive | alive | alive | alive |
| Lie | dead | dead | dead | dead |

## Tuning
All pacing numbers are in `TUNING` at the top of `src/step.ts`. No defense: first agents queue around tick 5,
most are in line by tick 20, the bank dies at tick 60 to 80 (15 to 20 s). `insuredLimit` is display-only.
