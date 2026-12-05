# RUN: full build plan (upgraded version). Every person and every Claude follows this.

## What we're building, in one breath
A judge writes a fake 30-word headline on their phone. Every AI agent in our fake bank reads it at the same second, panics, and pulls money. RUN, the bank's AI bodyguard:
1. notices the stampede
2. traces it back to the one headline
3. scores how trustworthy the source is (real web check with You.com, memory in Cognee)
4. sends a correction to every agent with a verified pass
5. hits a brake that isn't AI
6. picks its next move by testing 20 futures (Archil)
7. never lies (honesty gate)
8. flags whoever bet against the bank (fraud report, approved by a human in Oasis)

Then we replay it without RUN and the bank dies.

**LLM:** Claude or Gemini, whatever the team decided at 11:00. One helper, `llm(prompt) -> json`, used everywhere.

---

## How everything connects
```
 phone (/join)  --headline / withdraw-->  SERVER (P4)  --state 4x/sec-->  big screen (/screen, P3)
                                            |
                         SIM (P1) <---------+---------> RUN brain (P2)
                 depositors, feed, bank         detect, trace, trust score, recall,
                 tick(state, actions, seed)     brake, 20 futures, honesty gate, fraud report
                                            |
                 MongoDB (events + live feed)   You.com (real web check)   Cognee (source memory)
                 Archil (git history + forks)   Oasis (war room approvals)
```

## The shared shapes (write these FIRST at 11:00, in `shared/types.ts`, 15 min, everyone together)
```ts
Depositor { id, name, balance, fear /*0..1*/, status: "calm"|"worried"|"queued"|"gone",
            hasPass, isJudge, friends: string[], readPostIds: string[] }
Post      { id, text, poster, claimsSource?: string, postedAt /*tick*/, copiedBy: string[] }
Poster    { handle, ageDays, pastPosts, pastConfirmed, shortedBankAtTick?: number }
Bank      { cash, assets, haircut, fedBorrowed, rate, insuredLimit, message, credibility /*0..1*/,
            brakeOn, failed }
World     { tick, seed, bank, depositors, posts, posters, safety: boolean }
Action    { kind: "message"|"raise_rate"|"sell_assets"|"borrow_fed"|"brake"|"recall"|"none", args }
Event     { tick, kind: "withdrawal"|"post"|"spike"|"trace"|"trust"|"recall"|"brake"|"blocked"
            |"decision"|"forks"|"report"|"bank_failed", data }
```
Server to clients: `{t:"state", world}` 4 times a second, plus `{t:"event", event}`.
Phone to server: `join {name, hasPass}`, `withdraw`, `headline {text}`.
Operator to server: `start`, `safety {on}`, `reset {seed}`.

---

## PERSON 1: the simulation (folder `sim/`)
The world everything else runs on. Pure code, no AI calls. Same seed = same result.

| # | Build | Done when | By |
|---|---|---|---|
| 1 | `newWorld(seed)`: bank with cash and assets; 40 depositors with random balances, about 3 friends each, 30% with `hasPass` | prints a world | 11:30 |
| 2 | **News feed:** seed 3 real outlets (@Reuters, @AP, @Bloomberg, old accounts, good record), 10 normal accounts, and 1 bad actor @newsflash_24 (3 days old, 0 confirmed, shorts the bank 2 min before posting) | world has posts + posters | 11:45 |
| 3 | **`tick(world, actions, rng)`:** each depositor reads new posts; a scary post read = fear up (more if it has "BREAKING" or a named source, which is what the paper says fools agents); fear spreads from friends; bank message lowers fear by `credibility`; fear > 0.7 = queued; front of queue = withdraw, cash down; brake on = only N withdrawals per tick; cash < demand = `failed` | text run: post a fake headline, the bank dies around tick 150 | 12:30 |
| 4 | **Judge headline:** `injectPost(world, text, poster)` makes it spread: 8-12 new copycat accounts repost within 40 ticks | copiedBy fills up | 12:45 |
| 5 | **Recall effect:** if the bank sends a recall, pass holders who read that post drop fear fast; password-only agents only hear it later through friends | with recall, the line clearly shrinks | 1:15 |
| 6 | **Lie effect:** if the bank posts a false claim (safety off), fear drops for 30 ticks, then "truth" lands, credibility drops to 0.1, and fear x2 | safety-off run dies harder | 1:30 |
| 7 | `runFast(world, action, seed, ticks)` with no AI, for P2's futures + the 30-run number | 20 forks in < 1 s | 1:45 |

**Must-check at 12:30:** a fake headline kills the bank with no help, AND a recall or honest message slows it. If it doesn't, tune the numbers until it clearly does. Then help P2.

---

## PERSON 2: RUN's brain (folder `agent/`)
The star. Each step works on its own, so cut from the bottom if late.

| # | Build | How | Done when | By |
|---|---|---|---|---|
| 1 | **Spike detector** | plain code: withdrawals in the last 20 ticks > 3x normal = `spike` event | fires right after the fake post | 12:15 |
| 2 | **Patient Zero trace** | group recent withdrawers by the post they read last before panicking; the top post = cause | "31 of 40 withdrawals followed post #7" | 12:45 |
| 3 | **Trust score** (0-100) | start at 100, take off points: | a card: "@newsflash_24, 3 days old, Reuters: no such story, 12 copies in 40 s, Trust 4/100" | 1:45 |
|   | a. named source real? | LLM pulls out `{claimedSource, claim}`; **You.com** search `"<claim>" site:<source domain>`; nothing found = -40, found = show the link | | |
|   | b. track record | ask **Cognee** `recall("what do we know about @handle")`; new account -15, mostly wrong -20; after each run, `remember("@handle posted false bank story")` | 2nd run scores lower than the 1st | |
|   | c. spread pattern | copies within 60 ticks > 5 and mostly accounts < 7 days old = -15 | | |
|   | d. who profits | poster shorted the bank in the last 120 ticks = -10, plus a report flag | | |
| 4 | **Brake (not AI)** | plain rule: spike AND trust < 30 = `brake` on (limit withdrawals per tick) until verified | brake turns on with no LLM call | 2:00 |
| 5 | **Recall** | trust < 30 = send a correction to all `hasPass` agents that read the post: "Post #7 unverified, no source confirms; live balance: $X" | pass holders turn green | 2:00 |
| 6 | **Honesty gate** | LLM writes the bank's public message; LLM pulls claims as JSON; **plain code** checks each against the real numbers ("guaranteed" only up to insuredLimit, cash claims <= real cash, no future promises); fail = `blocked` event + reason, rewrite | "ALL DEPOSITS GUARANTEED" gets blocked | 2:15 |
| 7 | **20 futures** | candidate moves x seeds = 20; each = `runFast` from a copy of the world; the survivors with the most cash win; **Archil:** commit world + decision to the Archil git repo each time (the audit trail); if allowed, run forks with Archil exec; else in-process | grid data: 20 results + the winner | 2:45 |
| 8 | **Fraud report** (stretch) | if the poster shorted the bank: LLM drafts a short suspicious activity report (who, when, the post, the trade, You.com links); post it to the **Oasis** war room; big moves (borrow_fed > $X) wait for a human thumbs-up there | the report appears in Oasis | 3:10 |

**Cut order if late:** 8, then the Archil exec forks (keep the git commits), then 3b.

---

## PERSON 3: the big screen (folder `screen/`)
What judges remember. **Start at 11:15 with fake data. Don't wait for anyone.**

| # | Build | By |
|---|---|---|
| 1 | Scene: street, bank with a glass front, vault cash stack that scales with `bank.cash` | 12:00 |
| 2 | 46 low-poly people; color by fear (green/yellow/red); judges' names floating; small badge if `hasPass` | 12:45 |
| 3 | Queue: `queued` people walk to the door; cash flies out on `withdrawal` | 1:30 |
| 4 | **News ticker / feed panel:** posts scroll; the judge's fake headline pops big | 1:45 |
| 5 | **Patient Zero moment:** on a `trace` event, red lines draw from each queued person back to the headline, like an outbreak map | 2:15 |
| 6 | **Trust card** above the headline (from the `trust` event), score counting down to 4/100 | 2:30 |
| 7 | **Recall:** green wave over pass holders; **brake:** a gate at the door; **blocked:** big red stamp on the bank sign | 2:45 |
| 8 | **Futures grid:** camera pulls back to 20 mini banks; failed ones go dark; the winner glows, then zoom back in. Ending: in the safety-off replay, the lights go out | 3:10 |

**At 3:00, if 3D is shaky:** switch to the 2D version (dots, bars, grid, cards). The story still works.

---

## PERSON 4: phones, server, data, deploy, video (folders `server/`, `phone/`)
The glue. And the submission is yours.

| # | Build | By |
|---|---|---|
| 1 | Server: holds the World, runs `tick` every 250 ms, calls P2's brain each tick, sends `state` + events over WebSocket | 12:00 |
| 2 | **MongoDB:** insert every event; a change stream on `events` pushes to the screen (real MongoDB use); store posts + posters too | 12:45 |
| 3 | **Phone page** `/join`: name, $10k balance, "my agent has a verified pass" switch, **Withdraw** button, bank's latest message, and **"Write a headline" box (30 words max)** that sends the post as the judge | 1:30 |
| 4 | **Operator panel** `/op`: start, safety on/off, reset seed, inject a backup fake headline (in case no judge writes one) | 1:45 |
| 5 | **Deploy** one server to AWS (EC2 or App Runner); QR code to `/join` | 2:00 |
| 6 | **The number:** 30 seeded runs each of no RUN / RUN, plus pass vs no pass, using `runFast`; record survival % and money lost; put it in the README and on screen | 2:45 |
| 7 | **README:** problem, what it does, the number, how to run, **every sponsor tool and what it does**, the papers + Barr + 23/5 facts (from SPEC "Checked stage facts") | 3:30 |
| 8 | Record the 2-3 min video (follow the demo script below); submit GitHub + video + tools + names/emails | video 4:00, submit 4:30 |

---

## STRETCH (only if everything above works by 2:45): "RUN gets stronger every attack"
The pattern is Karpathy's autoresearch loop: edit one file, a locked grader gives one score, keep the change only if the score goes up, undo it if not.
- **Attacker AI:** writes 20 fake headlines per round, trying to beat RUN's trust score (e.g. it drops "BREAKING", fakes a source).
- **Locked grader** (`agent/eval.ts`, read-only): runs the 20 attacks through `runFast` and scores how many banks survive. The loop may NOT edit it.
- **The only editable file:** `agent/rules.json` (trust-score weights + brake thresholds).
- **The loop:** one small change per round; keep it if the survivals go up by at least 1; revert it if not; stop after 10 rounds or 4 misses in a row.
- **Hidden check:** 10 extra fake headlines the loop never sees, run at the end, so it can't just memorize.
- **On screen:** "Round 1: 6/20 attacks caught -> Round 10: 18/20", plus the hidden-check result.
- **Owner:** P2 + P1 (who has free time). Cut it first if late.
- **Why it's worth it:** tokens& rewarded a self-improving agent before, and it matches our winning pattern (test before trusting).

---

## The demo (3 min)
1. "Tomorrow night, markets go 23/5. Fed Governor Barr warned AI agents could run a bank in minutes. Research shows one 30-word fake headline makes every AI agent sell at once." (20 s)
2. A judge scans the QR code and writes a fake headline. Everyone watches the bank panic: people go red, the line forms, cash flies out. (30 s)
3. RUN: the spike is caught, red lines trace back to the headline, and the trust card counts down to 4/100 (You.com: Reuters has no such story). (30 s)
4. Recall: pass holders turn green, the brake gate drops. The 20 futures grid picks the next move. A lie is blocked in red. The bank survives. (45 s)
5. The fraud report pops up in the Oasis war room: "@newsflash_24 bet against the bank 2 min before posting." (15 s)
6. Same seed, no RUN: the lights go out. (20 s)
7. The number: "Without RUN, a 30-word headline killed the bank in X of 30 runs. With RUN, Y of 30." (20 s)

## Rules
- Pull before work. Write "doing now" in your `status/pN.md` and push it.
- Stay in your own folder. `shared/types.ts` only changes after a team decision.
- Freeze at 3:15. Keys only in `.env`.
- Stuck for 20 minutes? Say it out loud. Simple and working beats fancy and broken.
