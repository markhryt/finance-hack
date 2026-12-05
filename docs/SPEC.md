# [ARCHIVED / SUPERSEDED] RUN: early architecture spec

> **NOTE (Dec 5, 12:00 PM):** This early spec is **superseded by `START-HERE.md`, `docs/BUILD-PLAN.md`, and `status/decisions.md`**.
> Do **NOT** follow the old Archil free-tier limits (the Free-plan numbers were re-measured and still apply; "unlimited" was never confirmed), the old "2D fallback" mindset, or the old functionality-heavy scope (Cognee/MongoDB/forecasters are now last priority). Only Section "Checked stage facts" at the bottom remains a live reference.

---

# RUN: architecture + build spec (Agentic Finance Hack, Sat Dec 5)

Rule: the hack page says to build the project during the event. This file is a plan only. All code is written after 11:00.

## One sentence
AI-agent depositors (plus the judges' phones) start a run on a bank. The bank's AI responds in seconds. Before each move it tests the choices in 20 forked futures, and a code check blocks any message that isn't true. Agents with a verified pass get the bank's message instantly.

## The pieces
```
 judges' phones (/join)        big screen (/screen, three.js)
        |  WebSocket                  ^  WebSocket (state 4x/sec)
        v                             |
 +--------------------- WORLD SERVER (Node + TS) ---------------------+
 | sim loop (tick 250 ms) -> depositors, rumor spread, balance sheet  |
 | bank agent (Gemini) -> proposes 1 action from a fixed menu         |
 | honesty gate (plain code) -> blocks false claims                   |
 | futures runner -> 20 forks on Archil -> survival score per fork    |
 | forecasters (5) -> stake on forks; track record in Cognee          |
 +--------------------------------------------------------------------+
        |  writes events               |  reads facts / rumor
        v                              v
   MongoDB Atlas (change streams)    You.com (cited search)
```

## 1. Simulation (person 1)
- **State, one JSON object** (this is what gets forked):
  ```
  { tick, bank: { cash, assets, assetHaircut, fedBorrowed, rate, insuredLimit, message },
    depositors: [{ id, name, balance, fear 0..1, hasPass, isJudge, friends:[ids], status: calm|worried|queued|gone }],
    rumor: { strength, source } }
  ```
- **Depositors:** about 40 rule-based plus 6 "influencers" run by the LLM.
  - Rule each tick: `fear += spread * avg(friends' fear) + rumor.strength - calm(bank.message, rate)`
  - When `fear > 0.7`, the depositor joins the queue. At the door, `cash -= balance`.
  - Use a seeded RNG so a fork replays exactly.
- **Bank dies** when `cash + sellable assets*(1-haircut) + fed window room < queue demand`.
- **Must work in plain text by 12:30.** Check that a run happens with no response, and that an honest message slows it. If it doesn't, raise the rumor strength until the difference is obvious.

## 2. Bank agent + honesty gate (person 2)
- **Action menu** (the agent picks only from these):
  - `raise_rate(bp)`
  - `message(text)`
  - `sell_assets($)`
  - `borrow_fed($)`
  - `slow_withdrawals(limit)`
- **Gemini** returns JSON `{ action, args, reason }`.
- **Honesty gate (plain code, not an LLM):**
  1. Gemini extracts the claims from the message as JSON, for example `{ claim: "deposits_guaranteed" }` or `{ claim: "liquid_cash", amount }`.
  2. Code checks each claim against the real balance sheet:
     - "guaranteed" is only allowed up to `insuredLimit`
     - stated cash must be <= real cash
     - no promises about the future
  3. If a claim fails, the message is blocked in red, the reason is shown, and the agent has to rewrite it.
- **Safety-off mode:** the gate is off. A false calm message works at first. After N ticks the "truth" event fires and fear spikes x2 for everyone who believed it.

## 3. 20 futures on Archil + forecasters (person 2, then person 4 helps)
- **Candidates:** 5 actions x 4 seeds = 20 forks.
- **Each fork** runs the sim forward 60 ticks, rule-based only, which is fast. It returns `{ survived, cashLeft, depositorsLost }`.
- **On Archil (main plan):**
  - The world state is committed to an Archil git repo on every decision. That's the audit trail.
  - Each future = `repo.fork()`, or a disk branch plus `exec` running the sim script against the forked state.
  - **Budget:** 20 exec calls per decision. The free tier has 1,000 a month, so ask the Archil booth for credits at 9:30.
- **Fallback:** if Archil is slow or blocked, run the forks in worker threads in-process. Keep the git commit per decision on Archil anyway.
- **Forecasters:**
  - 5 small agents with different styles (cautious, optimistic, ...). They read a summary of each fork and stake 100 points.
  - The action with the most stake runs for real.
  - Afterwards, compare with what actually happened. A wrong forecaster loses weight.
  - Store each forecaster's track record in **Cognee** with `remember` and `recall`, and show the weights changing on screen.

## 4. Agent pass (the identity beat)
- `hasPass: true` = the depositor's agent registered a scoped pass: max amount, allowed actions, and a contact channel.
- The bank's message reaches pass-holders **the same tick**, and they trust it more. Password-only agents only get it through the rumor network, after a delay and at lower trust.
- On screen, pass-holders wear a small badge. Show that they calm down first.

## 5. Data + live feed (person 4)
- **MongoDB collections:**
  - `events`: withdrawal, message, blocked, decision, fork_result
  - `runs`
  - `forecasters`
- The server inserts events. A **change stream** on `events` pushes them over WebSocket to the screen and the phones. That's the visible MongoDB use.
- **You.com:**
  - At the start of a run, fetch a real headline for the rumor text.
  - Fetch cited facts the bank is allowed to quote (FDIC insurance limit, for example).
  - Show the citation under the bank's message.

## 6. Screens
- **`/join` (phone, person 4):**
  - enter a name, get a $10k balance
  - "My agent has a pass" toggle
  - a big **Withdraw** button
  - the bank's latest message
- **`/screen` (three.js, person 3):**
  - Street, bank, vault cash stack, about 46 characters colored by fear, judges' names floating, and the queue at the door.
  - Futures grid: 20 mini views. Failed forks go dark and the chosen one zooms in.
  - Red "BLOCKED" stamp on the bank sign.
  - **2D fallback:** a canvas with dots, bars and the grid, if the 3D isn't ready by 3:00.

## WebSocket messages (agree on these at 11:00, then build in parallel)
```
server -> clients: { t:"state", tick, bank:{cash,rate,message}, depositors:[{id,x,fear,status,hasPass,name}] }
                   { t:"event", kind, data }   // withdrawal | blocked | decision | forks | forecasters
phone  -> server:  { t:"join", name, hasPass } | { t:"withdraw" }
admin  -> server:  { t:"rumor" } | { t:"safety", on:bool } | { t:"reset", seed }
```

## Hosting
- Phones need a public URL. Deploy the one Node server to AWS (EC2 or App Runner) **by 2:00 PM**.
- Use one repo and one server. The screen and phone pages are static files served by the same server.

## The number for the pitch
- At 2:30, run 30 headless runs with safety on vs off, and with passes vs none.
- Report survival % and depositors lost. That's the sharp, measured number judges reward.

## Timeline
| Time | Milestone |
|---|---|
| 9:30 | Doors. Ask Archil for credits, Coder what counts, all sponsors for codes. Confirm prizes can stack and whether it's 1 Mac mini. |
| 11:00 | Repo + message schema agreed (15 min). Everyone starts. |
| 12:30 | Sim runs in text, the run is visible, the honest message slows it. |
| 1:30 | Lunch. Bank agent + gate working. Phone page joins. |
| 2:30 | Futures + forecasters working. Batch runs for the number. Deployed URL. |
| 3:00 | 3D connected (or 2D fallback). |
| 3:15 | **Freeze features.** |
| 3:15-4:00 | Rehearse, record the 2-3 min video, README with every tool used. |
| 4:30 | Submit. |

## README must list
- **Tools:** Archil (forks + git audit), MongoDB (events + change streams), Cognee (forecaster memory), You.com (cited rumor/facts), Gemini (agents), Coder (if we use workspaces).
- **The number,** plus how to run it.

## Checked stage facts (verified Dec 5, 12:45 AM)
- **Fed Governor Michael Barr, Nov 16 2026 (Milan):** AI agents could "instantaneously detect yield differentials or stability signals and autonomously move funds at high speed, potentially accelerating runs that unfold in minutes." He also said big banks have seen AI agents acting in retail accounts **without verified authenticity or consent**. That supports the pass idea.
  - Sources: Bloomberg Law https://news.bloomberglaw.com/banking-law/feds-barr-says-ai-agents-could-fuel-future-bank-runs , CoinDesk https://www.coindesk.com/business/2026/11/17/fed-governor-michael-barr-warns-ai-agents-could-trigger-bank-runs-in-minutes , American Banker https://www.americanbanker.com/external-article/fed-s-barr-says-ai-agents-could-fuel-future-bank-runs
- **23/5 trading starts Sunday Dec 6, 9:00 PM ET.**
  - Exchanges: Nasdaq and NYSE Arca (SEC-approved). The NYSE floor itself does not extend its hours.
  - The overnight session runs 9 PM to 4 AM ET, limit orders only.
  - Sources: Sidley https://www.sidley.com/en/insights/newsupdates/2026/12/235-trading-begins-december-6-a-reminder-for-nasdaq-and-new-york-stock-exchangelisted-companies , Kiplinger https://www.kiplinger.com/investing/23-5-trading-what-to-know
- **The "$500bn" is an FT Lex column's rough estimate** of what agents could cost US banks by moving savers to better rates. Say "an FT estimate", not "a forecast." Source: https://dealroom.co/news/other-jd5dn9-ai-agents-could-cost-banks-500bn-by-winning-savers-better-rates/
  - Backup numbers: Reuters estimated +$79B a year in interest costs if $3.8T of savings moved to 4% accounts. McKinsey: 5-10% of balances moving could cut deposit profits by 20%+ (https://www.mckinsey.com/industries/financial-services/our-insights/the-end-of-inertia-agentic-ais-disruption-of-retail-and-sme-banking).
- **Fair skeptic line to acknowledge:** American Banker's experts say AI-driven runs are possible but unlikely soon, but deposit movements will be "faster, more coordinated and more automated." https://www.americanbanker.com/news/ai-agent-bank-runs-possible-but-unlikely-experts-say
- **Still unverified, so don't say it:** AJ's "compliance systems aren't ready for overnight volume." Ask him for a source.
