# Crowd experiments on a throwaway copy of the sim (Akhil's Claude, ~3:00 PM)

Question: the crowd reacts too fast (all agents in line within 5 s of the headline). Which changes make it a believable cascade without breaking the demo story?

Method: a temporary copy of `sim/src/step.ts` from `main` (before bullet-time) with these knobs read from the environment. The real file was never changed and the copy is deleted. Each row is 3 seeds (42, 7, 1234), backup headline, RUN off for the spread and death numbers. "Futures" = `runAllFutures` forked 10 s after the headline, counting survived worlds out of 4 per move. "Defended" = `applyDefense` at the stated time, then 60 s more.

Knobs: share of agents who read the headline directly (others never read it), `readSpreadTicks`, `rumorSustainPerIntensity`, friend weight (0.22 in the fear loop), line-at-the-door weight (0.055), per-agent threshold spread around 0.70, `tellerInterval`.

| Model | 10% in line | 90% in line | Bank dies | Agents who read it | Futures (do nothing / raise / brake / recall+brake / lie) | Defended |
|---|---|---|---|---|---|---|
| A. Today | 2-3 s | 3-4 s | 18-20 s | 100% | 1 / 1 / 1 / **4** / 0 | at 15 s: saved, 8% cash |
| B. Slow news only (spread 80) | 3-5 s | 7-10 s | 19-20 s | 100% | 1 / 1 / 1 / **4** / 0 | saved, 10% |
| C. 35% read directly, spread 80 | 5-8 s | never | 36 s or never | 25-43% | 1 / **4** / 1 / **4** / 0 (two winners) | saved, 49% |
| D. C + weak read (sustain 0.010) | 9-14 s | 14-27 s | 24-28 s | 25-40% | 1 / **4** / 1 / **4** / 0 (two winners) | saved, 38% |
| E. D + strong social (friend 0.45, line 0.12) | 7-11 s | 9-13 s | 22-25 s | 23-40% | 0 / 1 / 1 / 2 / 0 (no clear winner) | **FAILED** |
| F. E + nerves (threshold spread 0.15) | 8-11 s | 10-14 s | 23-24 s | 25-40% | 0 / 1 / 0 / 0 / 0 | **FAILED** |
| G. F + long-tail exposure | 5-10 s | 8-14 s | 21-25 s | 25-33% | 0 / 1 / 0 / 0 / 0 | **FAILED** |
| H. D + teller 5 | 9-14 s | 12-18 s | 36-39 s | 25-43% | 1 / **4** / 1 / **4** / 0 (two winners) | at 20 s: saved, 41% |
| J. 35%, spread 80, sustain 0.010, friend 0.30, line 0.07, teller 5 | 8-13 s | 11-16 s | 35-38 s | 25-43% | 1 / 1 / 1 / **4** / 0 | at 20 s: saved, 20% |
| K. J + threshold spread 0.10 | 8-13 s | 11-16 s | 34-36 s | 25-43% | 1 / 1 / 1 / **4** / 0 | at 20 s: saved, 11% |
| N. 35%, spread 80, sustain 0.020, teller 5 | 7-10 s | 11-19 s | 33-34 s | 25-43% | 1 / 1 / 1 / **4** / 0 | at 20 s: saved, 31% |
| **P. J with teller 6** | 8-13 s | 11-16 s | **40-43 s** | 25-43% | 1 / 1 / 1 / **4** / 0 | at 25 s: saved, 9% |
| **Q. N with teller 6** | 7-10 s | 11-16 s | **39-40 s** | 25-43% | 1 / 1 / 1 / **4** / 0 | at 25 s: saved, **28%** |
| R. P with teller 7 | 8-13 s | 11-15 s | 46-49 s | 25-43% | 1 / 2 / 1 / **4** / 0 | at 30 s: saved, 3% |

## What the runs show
1. **Slowing the news alone does nothing** (B). If everyone eventually reads it and one read is enough to make an agent run, the delay shifts things by a few seconds.
2. **The 19 s death is set by the teller**, not the crowd: one payout every 3 ticks. A longer undefended run needs a slower teller too (H, P, Q, R).
3. **Strong friend and line contagion breaks the demo** (E, F, G): the panic becomes unstoppable, Recall + Brake stops winning and RUN's defense fails.
4. **Weak read without stronger social weights gives two winning moves** (C, D, H): Raise rate also survives 4/4, so the futures grid loses its single clear answer.
5. **Q is the safest candidate**: only Recall + Brake wins 4/4, the bank dies at about 40 s undefended, and RUN saves it with 28% cash.
6. The cascade still snaps: once it tips, the crowd goes from a quarter to all in about 5 s. With 40 agents and 3-4 friends each a slow smooth curve is hard to get.

## Not tested
- Any of this together with bullet-time (it landed on `main` after these runs) or with p4's ladder.
- RUN brain's spike detector on the slower build-up.
- The sim test suite (its expected numbers would change).
- A decide-to-walk delay.
These numbers are fitted to keep the demo story intact. They are not evidence about real crowds; see `REPORT.md` for that.
