# Interruption ladder: graded, plain-code stops for a Run (PROPOSAL)

**Status:** proposal for p1 and p2 review. Not a locked decision. Nothing here changes `shared/types.ts` until an entry lands in `status/decisions.md`.
**Why:** today the Brake is one boolean (`bank.brakeOn`). A real circuit breaker has levels, a trigger, a release rule and a posted reopen time. This doc defines that ladder as ONE pure function that the sim, the 20 futures and (later) the MCP Teller all call.

Priority fit (`status/decisions.md`): this replaces the single on/off Brake already assigned to p2 (`docs/BUILD-PLAN.md` P2 row 7, "plain-code spike check"). It adds no new infrastructure. The MCP wrapper stays last priority (`docs/SPEC-STREAMS.md`).

## 1. What the current spec covers, and the gaps
| Covered | Where |
|---|---|
| Brake in plain code, outside the LLM | `START-HERE.md` §0 and §4 beat 8 |
| `bank.brakeOn: boolean`, event kind `brake` | `START-HERE.md` §8, `docs/BUILD-PLAN.md` contract |
| Brake enforced inside MCP `withdraw` (deferred) | `docs/SPEC-STREAMS.md` Bank Door contract |
| Sim brake: `brakeInterval` (one payout per N ticks), `brakeMaxPerTick` | `sim/src/step.ts` TUNING on `sim-p1` |

| Gap | This doc |
|---|---|
| No levels (only on/off) | §3 |
| No trigger rules or thresholds | §3, §4 |
| No release / anti-flapping rule | §5 |
| No reopen time on a halt | §3 |
| Crowd and MCP agents could end up with different rules | §6 |
| No test cases for the brake | §8 |

## 2. Principle
Interruptions are **enforced by the Teller, not suggested to the agent**. An LLM agent can ignore a warning; it cannot ignore a refused `withdraw`. All logic is plain code, deterministic, no network, no LLM (`AGENTS.md` rule 7). An LLM may only phrase the reason text.

## 3. The ladder (starting values, all to be tuned with `runFast`)
Inputs come from state the sim already has: `withdrawalsThisTick`, queued depositors and their balances, `bank.cash`, `rumor.active`, `bank.credibility`, plus the Trust Score from p2.

| Level | Name | Trigger (any) | Teller behavior |
|---|---|---|---|
| 0 | Normal | none | pay as today (`tellerInterval`) |
| 1 | Friction | withdrawals/tick >= 3x baseline, OR >= 30% of queued cite one unverified post | request returns `delay`; payouts slow to `brakeInterval`; reason shown |
| 2 | Cap | Trust Score < 40 while the headline is live, OR coverage < 1.0 | per-window pro-rata payout cap (`brakeMaxPerTick`), strict FIFO, same cap for Pass and non-Pass |
| 3 | Halt | coverage < 0.5, OR a second unverified headline lands while at level 2 | `withdraw` refused for N ticks with a posted `reopensAt`; reads still work |

`coverage = bank.cash / sum(balance of queued depositors)`.
A halt must always carry a reopen time. An open-ended freeze looks like a bank closing and can trigger a second run.
Fairness: the cap applies equally to everyone. Recall (the correction) reaches Pass holders only, but the payout limits do not favor them.

## 4. The function
```ts
type Decision =
  | { action: "allow"; level: 0 }
  | { action: "delay" | "cap" | "halt"; level: 1 | 2 | 3; reason: string; retryAfterTicks?: number; reopensAtTick?: number };

interruptPolicy(world: World, request: { depositorId: string; amount: number }, memory: PolicyMemory): { decision: Decision; memory: PolicyMemory };
```
- Pure and deterministic: same `(world, request, memory)` gives the same result.
- `PolicyMemory` holds the current level, the tick it was entered, and the quiet-tick counter for release. Keep it inside `World` so it is saved to the Archil disk and survives a sandbox kill.
- Location: `agent/` (p2), next to the spike detector.

## 5. Release rule (no flapping)
- Step down one level at a time.
- Require the release condition to hold for N consecutive ticks (start: 8 ticks = 2 s on stage): headline recalled or Trust verified, AND coverage above the level's entry threshold plus a margin.
- Never step up and down in the same tick.

## 6. One rule for everyone
- The sim's crowd `withdraw` path calls `interruptPolicy`, so crowd Depositors and any live agents face identical rules.
- The MCP `withdraw` tool (stretch) is a thin wrapper: it calls the same function and returns
  `{ queued:false, interrupted:true, level, code, retry_after_ms, reopensAt, reason, notices[] }`.
- Optional MCP additions, same function, no new logic: `get_account` returns `bankStatus: { level, reopensAt }`; `read_news` marks posts `unverified` with the Trust Score.

## 7. Where each owner touches it
| Owner | Work | Notes |
|---|---|---|
| p2 `agent/` | `interruptPolicy`, level triggers, release rule; log each decision to `decisions/` on the Archil disk so the real `pre-brake`/`post-brake` diff shows it | no LLM |
| p1 `sim/` | route `withdraw` and the payout loop through the policy; let `runFast` take a ladder level as the "move" | keep the fairness rule from `docs/P1-REVIEW.md` Fix 4: every scenario does the same thing to every move |
| p3 `screen/` | Brake gate gets states: amber bar (1), closed gate (2), "REOPENS IN 0:30" sign (3) | visual only, mock driver first |
| p4 `server/` | forward `brake` events; `/op` shows current level and a manual "force level N" for rehearsal; later the MCP wrapper | |

## 8. Contract change (needs a `status/decisions.md` entry first)
- Zero-change option: keep `bank.brakeOn`, put `{ level, reason, reopensAtTick }` in the `brake` event `data`.
- Fuller option: replace `brakeOn: boolean` with `brakeLevel: 0 | 1 | 2 | 3` plus `brakeReopensAtTick?: number`. `shared/types.ts` does not exist yet, so deciding now is cheap.

## 9. Test cases (pure function + sim)
1. RUN off: the bank still fails inside the dramatic window (no regression).
2. Level 2 reached, then cap holds: payouts per window never exceed the cap.
3. Halt always sets `reopensAtTick`.
4. Release does not flap: oscillating inputs around a threshold do not change the level more than once per release window.
5. Crowd and MCP paths return the same decision for the same input.
6. Grid sanity: Recall + Brake still survives 4 of 4, Lie still dies.

## 10. Honesty notes
- All thresholds above are placeholders, not research findings. Tune them against `runFast`, then say "in our simulation".
- The only sourced claim behind this feature is from START-HERE §2: in the cited research, the exchange pause never triggered and only controls outside the model fixed the crash. Do not cite real-world circuit-breaker percentages on stage; they are not verified in this repo.
- Advisory-only warnings do not count as interruptions. The tool must refuse.
