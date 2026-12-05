# P1 review: the sim on branch `sim-p1` (reviewed 1:00 PM, commit f6b93f3)

**Owner:** kali-flower (P1). **Verdict: good, it works, merge it. Six things to fix, in the order below.**

## 1. What P1 is
The rules of the fake world, with no AI and no graphics. Three other people depend on it:
- **P4 (server)** calls it every 250 ms and sends the result to the screen and phones.
- **P2 (Archil)** runs its futures script 20 times in parallel on Archil. This is the centre of the Archil prize.
- **P3 (screen)** draws whatever it outputs.

## 2. What she built
| File | What it does |
|---|---|
| `sim/src/world.ts` | `newWorld(seed, runId)`: bank ($600k cash) + 40 depositor agents (14 with a pass, 3 friends each) + 2 placeholder judges + starter posts |
| `sim/src/step.ts` | `step(state, input, seed)` returns `{state, events}`. Inputs: `tick`, `rumor`, `join`, `withdraw`, `message`, `recall`, `brake`, `raise_rate`, `sell_assets`, `borrow_fed`. Pure: it never changes the state passed in. |
| `sim/src/futures.ts` | `runFast(world, move, scenario, horizonTicks)` and `runAllFutures(world)`: the 5 moves x 4 worlds grid |
| `sim/src/prng.ts` | seeded random (`createRng`, `hashMix`) |
| `sim/src/runner.ts`, `sim.test.ts` | a printed demo and 4 tests |

## 3. What I checked (ran it myself, Node 24)
- `npm test`: **4 of 4 pass.** Same seed gives the same result.
- No defense: **bank fails at tick 23.** Recall + brake: **survives with $385,500.** Honest message + recall: survives with $193,000.
- Phases are set correctly (`panic`, `defending`, `saved`, `dead`), which the screen needs.
- No npm packages needed. The branch **merges into main with no conflicts**.

The grid it produces today:
| Move | Rumor fades | Rumor worse | 2nd headline | Fed slow |
|---|---|---|---|---|
| Do nothing | dead | dead | dead | dead |
| Raise rate | alive 24% | dead | dead | dead |
| Brake only | alive 26% | alive 26% | alive 26% | alive 7% |
| Recall + brake | alive 64% | alive 44% | alive 30% | alive 64% |
| Lie | dead | dead | dead | dead |

## 4. What she needs to do, in order

### Fix 1 (now, 2 min): merge `sim-p1` into main
Nobody else can use the sim until it is on main, and `status/p1.md` on main is still empty, so teammates' status view shows P1 as unclaimed.
```
git checkout main && git pull --rebase && git merge sim-p1 && git push
```

### Fix 2 (most important, 20 min): the one-future command for Archil
P2 needs one command that plays one future and writes a file. That command is what runs 20 times on Archil. It does not exist yet.
- New file `sim/src/run-future.ts`:
  ```
  node sim/src/run-future.ts --world world.json --move recall_brake --scenario fed_slow --out result.json
  ```
- It reads `world.json` (a saved `WorldState`), calls `runFast`, and writes `{index, move, scenario, survived, failedAtTick, finalCash, finalCashPct, ms}` where `ms` is its own run time.
- Add `--index N` (0 to 19) as a shortcut so P2 can loop: move = `BANK_MOVES[floor(N/4)]`, scenario = `WORLD_SCENARIOS[N % 4]`.
- It must run with only Node installed. The code runs `.ts` files directly, so **the Archil sandbox image needs Node 22.18 or newer** (tell P2: use `node:22` or `node:24`).
- Add a test that writes a world, runs the command, and reads the result back.

### Fix 3 (15 min): the run is too fast for the stage
The bank dies at tick 23, which is under 6 seconds at 250 ms per tick. The demo needs time for the panic, the trace, the trust card and the 20 futures before RUN acts. Target from the build plan: **no defense = dead in 60 to 80 ticks (15 to 20 s)**, with most agents red and queued by tick 20. Slow the drain (fewer withdrawals per tick, or fear rising more gradually) and keep "recall + brake at tick 20 to 30 still saves the bank" as a test.

### Fix 4 (15 min): make the futures honest
`runFast` currently gives different worlds to different moves, so the grid is partly decided by hand:
- `fed_slow` posts an extra scary headline **only** for "do nothing" and "lie".
- "Brake only" gets a $140k Fed loan at tick 25 that no other move gets.
- "Recall + brake" automatically recalls the follow-up headlines; other moves can't.

A judge who opens `futures.ts` will see that. The rule should be: **each scenario does the same thing to every move, and the move is the only difference.**
- `fed_slow`: no Fed loan is available for any move (in the other three worlds, every move may borrow once cash is low).
- `second_headline` / `rumor_worse`: the same follow-up posts hit every move.
- The follow-up recall is fair for "recall + brake" only if it is part of the move's definition ("RUN keeps recalling new fakes"). Say that in a comment and in the README.
Then re-tune the numbers so the result still comes from the rules.

### Fix 5 (with Fix 4): one clear winning row
"Brake only" survives 4 of 4, the same as "recall + brake", so the winning row doesn't stand out. Expected after Fix 4: brake only should fail in `second_headline` (a brake slows the line but nobody is told the truth, so fear keeps growing). If it still survives, the screen can rank by cash left (64% vs 26%), but one 4/4 row is the clearer story. Keep the lie row dying everywhere: it is our honesty proof.

### Fix 6 (10 min): small things
- **Remove the two hard-coded judges** ("Judge Elena", "Judge Marcus") from `newWorld`. Real judges arrive through the `join` input. Keep them only behind a `mockJudges` flag for testing.
- **Shared types:** put the types in `shared/types.ts` (or re-export from `sim/src/types.ts`) and add `export type World = WorldState`, because the build plan and the screen call it `World`. Her `Bank` has extra fields (`assets`, `haircut`, `fedBorrowed`, ...), which is fine.
- **Events:** she emits `lie_exposed` and `liquidity_action`, which are not in the plan's event list. Tell P3 and P4 to ignore unknown kinds, or add them to the shared list.
- **`sim/README.md`:** 10 lines with the API, the Fix 2 command and the Node version.

## 5. After that (about 1:45)
Per the plan, P1 then helps P2 wire the sim into the Archil runs, or P3 with the screen.

## 6. For the other three
- **P4:** `import { newWorld, step } from '../sim/src/index.ts'`. Each tick: `({state, events} = step(state, {kind:'tick'}))`. Judge headline: `{kind:'rumor', text}`. Join: `{kind:'join', name, hasPass, isJudge:true}`. Defense: `{kind:'brake', on:true}` then `{kind:'recall'}`.
- **P2:** wait for Fix 2, then run it 20 times on Archil against the `world.json` on the bank disk.
- **P3:** the state is `WorldState` (same fields as `World` plus `rumor`, `withdrawalsTotal`, `withdrawalsThisTick`).
