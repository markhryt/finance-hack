# RUN: the master document (read this first)

**Agentic Finance Hack · tokens& · NYC · Sat Dec 5 2026**
Build 11:00-4:30 · submit by 4:30 · finalist demos 5:00 · awards 7:00

Everything is in this one file. Deeper detail, if you need it:
- `docs/BUILD-PLAN.md`: step-by-step tasks
- `docs/research/round5-archil/`: the Archil research and the deep report
- `docs/research/`: all earlier research rounds
- `README.md`: the judge-facing story

---

## 0. RUN in one breath

> Research shows one 30-word fake headline can make every AI trading agent sell at once. The next bank run won't start with panic, it'll start with a lie. **RUN finds the lie, proves it's fake, tests 20 possible futures on Archil before acting, recalls the lie from every agent that read it, and catches who profited.**

**Theme fit:**
- **"Bold enough to act":** RUN moves in seconds.
- **"Safe enough to trust":** it only takes moves it tested, brakes in plain code (not AI), never lies, and asks a human for big decisions.

---

## 1. The problem (simple words)

Millions of people now let AI agents look after their money. Those agents:
- read **the same news feeds**
- run on **the same few AI models**

So **one fake headline doesn't fool one person. It fools all the agents at the same second**, and they all pull their money out at once. That's a bank run in minutes, not days.

Why banks can't handle it today:
1. **Too slow.** A human press statement takes hours; an agent stampede takes minutes.
2. **The safety brakes were built for humans.** In research simulations, the stock exchange's emergency pause **never triggered** during an agent stampede.
3. **The quick fix is a lie.** "All deposits are guaranteed" calms people for an hour, then the truth lands and the second run is worse. It's also illegal.
4. **They can't tell good agents from bad,** so today they just block all of them.

**What's missing:** something that acts at machine speed, finds and kills the lie, tests its moves before making them, and stays honest.

---

## 2. Proof it's real (only say these on stage)

| Fact | Source |
|---|---|
| **Fed Governor Michael Barr, Nov 16 2026:** AI agents could "autonomously move funds at high speed, potentially accelerating runs that unfold in minutes." Banks have seen agents in retail accounts without verified consent. | Bloomberg Law, CoinDesk, American Banker |
| **"Trading Agents or Market Crashers?"** (arXiv 2609.19705, Sep 2026): one fake headline crashed a simulated market of 400 AI agents **in every run**. The exchange pause **never triggered**. Only brakes **outside the AI** fixed it. | arxiv.org/abs/2609.19705 |
| **"Fake News, Real Crashes"** (arXiv 2610.26438, Oct 2026): two 30-word fake headline templates fooled trading agents **100%** of the time. Removing "BREAKING" and the named source dropped it to **0%**, with the same lie. | arxiv.org/abs/2610.26438 |
| **Big US banks are restricting AI agents** (FT on Citi; JPMorgan, Schwab; new liability terms) | FT, Bloomberg, Axios |
| **Arizona AG criminal probe** into "rogue AI agents" in banks (Nov 19) | Reuters |
| **23/5 trading starts tomorrow, Sun Dec 6, 9 PM ET** (Nasdaq, NYSE Arca): panic can start at 3 AM with nobody on duty | Sidley, Kiplinger |
| **SVB lost about $42B in one day (2023)** through phones. That was humans, not agents. | public record |
| **Today, Dec 5:** a fake "Satoshi's wallets moved" story went viral before being debunked | Kobeissi Letter on X |

**Don't say:**
- "compliance systems aren't ready for overnight volume" (unverified)
- "$500B", unless you say "an FT estimate"
- any Archil speed number we didn't measure ourselves

**The fair other side** (say it if asked; it makes us look serious): experts say a full AI bank run is possible but not likely soon. Deposit moves will be "faster, more coordinated and more automated", and RUN is built for exactly that.

---

## 3. What's on the big screen

### 3.1 The scene (3D, react-three-fiber)
- **A street with one bank**: glass front, sign "FIRST CITY BANK", and a **vault full of cash you can see**. The cash pile shrinks as money leaves.
- **About 40 little people on the street.**
- **A news ticker** across the top, like a TV news bar.
- **The RUN panel** on the side: what the bank's AI is seeing, thinking and doing, in plain lines.
- **A small Archil label** wherever Archil is doing the work (futures, rewind, diff), with **our measured ms**.

### 3.2 Who are the little people?
**Each little person is an AI agent that manages one customer's money.** That's the world Barr warned about.
- **Name + balance** floating above them: "Maria's agent · $12,000".
- **Color = fear:** 🟢 calm · 🟡 worried · 🔴 panicking.
- **Badge** if the agent has a **verified pass**, meaning the bank can message it directly and instantly. Agents without a pass log in with the customer's password, so the bank can't reach them; they only hear news through the rumor mill (friends, the feed).
- **When an agent panics,** it walks to the bank door, joins the line, and its money flies out of the vault.
- Agents have **friends**: fear spreads from friend to friend.

**So: the crowd is AI agents. Humans (judges) join the crowd, each with their own agent.**

### 3.3 The news feed
- Posts from **real outlets** (@Reuters, @AP, @Bloomberg: old accounts, good track record), **normal accounts**, and **bad actors**.
- Seeded bad actor: **@newsflash_24**, 3 days old, never right before, and **bet against the bank 2 minutes before posting**.
- When a judge's headline lands, **copycat accounts** (brand new) repost it within seconds. That's the bot-swarm pattern.

---

## 4. What judges experience, step by step

| # | What happens | What they see |
|---|---|---|
| 1 | **Judges scan a QR code** | Their phone opens our page |
| 2 | **They become customers:** type a name, get $10,000, choose "my agent has a verified pass" or not | **A new little person with their name walks onto the 3D street.** It's their agent. |
| 3 | **One judge becomes the attacker.** Their phone: "Write a fake headline to start a bank run (30 words max)" | e.g. "BREAKING: Reuters says First City Bank lost $2B, withdrawals frozen tomorrow." |
| 4 | **The headline hits the ticker.** Every agent reads it at the same second. | People turn red one by one, a line forms, cash flies out, the vault shrinks. **The judges' own agents panic too.** |
| 5 | **RUN spots it:** withdrawals spike far above normal | RUN panel: "Stampede detected, 3.4x normal withdrawals" |
| 6 | **Patient Zero:** RUN traces the panic back to one post | **Red lines draw from each panicking agent back to the headline**, like an outbreak map. "31 of 40 withdrawals followed post #7." |
| 7 | **Trust score** for the source | Card: "@newsflash_24 · 3 days old · **Reuters: no such story** (real You.com web check) · 12 copycats in 40 s · bet against the bank 2 min before · **Trust 4/100**" |
| 8 | **20 possible futures, on Archil** (section 5) | The camera pulls back to a **grid of 20 mini banks**. They play forward fast and **the dying ones go dark**. One row survives: "Recall + brake: survives 4/4 futures." Label: "20 real Archil runs · median X ms" |
| 9 | **The honesty gate** | The AI drafts "ALL DEPOSITS GUARANTEED!" and gets a big red **BLOCKED** stamp: "False: $X is uninsured." Rewritten: "Insured up to $250k. No source confirms post #7. Live balance: $X." |
| 10 | **The recall and the brake** | **A green wave** over the agents with a pass: they get the correction instantly and calm down. **A gate drops at the door** (plain-code brake, no AI) to slow withdrawals while the headline is unverified. |
| 11 | **The judges' phones update** | With a pass: "Your agent got a verified correction from the bank. Staying." Without one: "Your agent heard late..." (maybe already withdrew) |
| 12 | **The bank survives** | The vault stops shrinking, the line breaks up, people go green |
| 13 | **Archil diff** | "Here's exactly what the brake changed on the bank's disk": the real Archil diff output |
| 14 | **Rewind** (Archil checkpoint) | "We saved the bank right before your headline. Same bank, same lie, **RUN off**." Replay: everyone panics, the vault empties, **the bank's lights go out.** |
| 15 | **Who profited** (stretch) | A fraud report: "@newsflash_24 bet against the bank 2 min before posting." A human approves it in the war room. |
| 16 | **The number** | "Across 30 runs, the fake headline killed the bank X/30 times without RUN, and Y/30 with RUN." |

---

## 5. The 20 possible futures (the centerpiece)

Before RUN acts, it **plays the future forward 20 times** and picks the move that survives in **every** future, not just the lucky one. That's how real risk teams stress-test.

**20 futures = 5 bank moves × 4 ways the world could go:**

| Bank move ↓ / world → | Rumor fades | Rumor gets worse | 2nd fake headline | Fed slow to help |
|---|---|---|---|---|
| Do nothing | ✅ | 💀 | 💀 | 💀 |
| Raise the rate | ✅ | 💀 | 💀 | ✅ |
| Brake only | ✅ | ✅ | 💀 | ✅ |
| **Recall + brake** | ✅ | ✅ | ✅ | ✅ |
| Lie ("all guaranteed") | ✅ (then collapses) | 💀 | 💀 | 💀 |

*(Illustrative. The real grid comes from the real runs.)*

**Why it matters:**
- Judges see **why** RUN chose its move: it survives 4 of 4 futures.
- **The lie row proves honesty with data:** lying only works in the lucky future and kills the bank in the others.
- **Each future is a real Archil run** on a copy of the bank's real state (section 6). This is what makes it Best Use of Archil.

**On screen:** a 5×4 grid of mini banks; all start together; failures go dark one by one; the winning row glows; each card has one line ("Brake only · 2nd fake headline · dead at 0:42"); then the camera zooms back into the street.

---

## 6. How Archil wins its prize ($20k credits + Mac mini)

### 6.1 What Archil's judges want
**Hunter Leath, Archil's founder, is here today.** His post this morning: "how you store that data and how you enable your agents to access it will determine how well your agents perform."

Archil's own hackathon (Nov 10, SF) winners:
- **Best Use of Archil: Teleport.**
  - One shared Archil disk was the only state.
  - They killed all 50 machines mid-run and **lost zero work**.
  - The README had a tested "What we learned about Archil" table.
- **Best Overall: Model Derby.** AI models race **each in its own fork of one sandbox** while the crowd bets live.
- **Technical Execution: Day Route Planner.** **One branch per candidate plan**, with a live fork timeline and measured times.

**The pattern:**
- Archil carries the core state or the fork engine.
- Archil's role is **visible on screen**.
- It's proved **destructively or at scale**.
- The README has **our own measured numbers and surprises**.

### 6.2 Our Archil plan (from the deep research)
1. **The bank lives on one Archil disk:** balances, agents' memory and the event log are files there.
2. **Checkpoint right before the headline** (a unique name each run; checkpoints can't be deleted).
3. **The 20 futures = 20 real parallel Archil runs** (`disk.exec`, or sandbox `fork()` if we get more than 5 concurrent sandboxes). Each applies one move + one world scenario and writes `/futures/NN/result.json`. The screen shows each run's **measured** time.
4. **Rewind = a new Archil branch from the pre-headline checkpoint**, replayed with RUN on or off. Old state is read via S3 `GetObject` with `versionId=<checkpoint>`.
5. **Archil diff** (`GET /api/disks/{id}/checkpoints/{from}/diff/{to}?branch=`) of before-brake vs after-brake **on the same branch**. Retry on 503 `checkpoint_not_flushed`.
6. **Kill test:** kill one future or RUN's sandbox mid-run, and show nothing is lost (Teleport style).
7. **README "What we learned about Archil"**, with our real timings and surprises.

### 6.3 Archil gotchas (learned from the docs)
- **Free plan:** 5 concurrent sandboxes, 30-minute sessions, **1,000 serverless calls** (about 50 rehearsals of 20 futures). **Ask Hunter or the booth: "Can our account get 20+ concurrent sandboxes today?"** (Someone mentioned unlimited credits; confirm what it covers.)
- **Creating a checkpoint or branch is CLI-only and needs a mounted disk. There's no Windows mount client**, so run those steps inside a **Linux Archil sandbox**, called from Node.
- A sandbox with mounted disks must be **stopped** before forking.
- SDK: `npm i disk` (Node 22.19+): `archil.createSandbox({...})`, `sandbox.exec()`, `sandbox.fork({name})`, `archil.getDisk(id)`, `disk.getObject(key)`.
- **Keep the live 250 ms tick in server memory**, and write state and checkpoints to Archil at key moments, so a slow network never freezes the demo. **But the futures and the rewind must really run on Archil**, otherwise it's "superficial use".

### 6.4 What would make judges call it fake (don't do these)
- Archil only as a log, while the real state lives elsewhere
- futures computed locally and just saved to Archil
- 20 branch names on one process
- quoting Archil's website speeds instead of ours
- a "diff" that's really a local JSON compare
- name-dropping features we never called (instant sync, git)

### 6.5 Backup
`ARCHIL=off` runs the same logic locally. Say so honestly if we use it. **Record the backup video while Archil mode works.**

---

## 7. Every sponsor, and what it really does

| Sponsor | Prize | Real job in RUN |
|---|---|---|
| **Archil** | $20k credits + Mac mini | The bank's disk, 20 futures as real runs, checkpoint + rewind, diff, kill test |
| **You.com** | $1k credits | Real web check: "did Reuters actually publish this?" with citations on screen |
| **Cognee** | $1k / $500 / $250 | Remembers each news source's track record across runs; a caught liar scores lower next time |
| **MongoDB** | $1k cash | Every event stored; a change stream pushes it live to the screen and phones |
| **Oasis** | 2 × ($1k + mic) | War room: fraud report + human OK for big moves. *(The public Luma page doesn't list Oasis; the hack page we got does. Confirm at the desk.)* |
| **Coder** | Main prize (Pi 5 each + $2k) | We build in Coder workspaces (see the Coder HowTo in the repo); ask what counts |
| **LLM** (Claude or Gemini) | | Drafts bank messages, extracts claims for the honesty gate, writes the fraud report |

---

## 8. How it's built

```
 Judges' phones (/join) --join / withdraw / headline--> SERVER (Node + TS, tick 250 ms) --state--> Big screen (/screen, 3D)
                                                          |
                 SIM (P1): bank, 40 agents, news feed, panic rules (deterministic, seeded)
                 RUN brain (P2): spike -> Patient Zero -> trust score -> 20 futures -> honesty gate -> recall + brake
                                                          |
     Archil: bank disk, checkpoint, 20 runs, rewind branch, diff   ·  You.com: web check  ·  Cognee: source memory
     MongoDB: events + change stream   ·   Oasis: war room   ·   LLM: text only
```

**Plain code where safety matters:** the spike detector, the brake, the honesty check against the real numbers, the trust-score math. The LLM only writes text and pulls claims out of it.

**The shared shapes** (`shared/types.ts`, written together at 11:00):
```ts
Depositor { id, name, balance, fear, status: "calm"|"worried"|"queued"|"gone", hasPass, isJudge, friends, readPostIds }
Post      { id, text, poster, claimsSource?, postedAt, copiedBy }
Poster    { handle, ageDays, pastPosts, pastConfirmed, shortedBankAtTick? }
Bank      { cash, assets, haircut, fedBorrowed, rate, insuredLimit, message, credibility, brakeOn, failed }
World     { tick, seed, bank, depositors, posts, posters, safety, scenario }
Action    { kind: "message"|"raise_rate"|"sell_assets"|"borrow_fed"|"brake"|"recall"|"none", args }
Event     { tick, kind: "withdrawal"|"post"|"spike"|"trace"|"trust"|"recall"|"brake"|"blocked"|"decision"|"forks"|"report"|"bank_failed", data }
```
Messages:
- **Server to clients:** `{t:"state", world}` 4 times a second, plus `{t:"event", event}`.
- **Phone to server:** `join {name, hasPass}`, `withdraw`, `headline {text}`.
- **Operator to server:** `start`, `safety {on}`, `reset {seed}`, `backupHeadline`.

---

## 9. Who does what

### Person 1: the world (`sim/`). No AI, just rules; same seed = same result.
1. The bank + 40 agents (balances, friends, 30% with a pass). **By 11:30.**
2. The news feed: real outlets, normal accounts, @newsflash_24. **By 11:45.**
3. `tick()`:
   - agents read posts; fear rises, more with "BREAKING" or a named source
   - fear spreads between friends; the bank's message lowers fear by its credibility
   - fear > 0.7 = join the line; the front of the line withdraws
   - with the brake on, only N withdrawals per tick; cash < demand = the bank fails

   **By 12:30. Must-check: a fake headline kills the bank alone, and a correction slows it.**
4. Judge headline + copycat reposts. **By 12:45.**
5. The recall effect (pass holders calm fast) and the lie effect (calm for 30 ticks, then credibility crashes). **By 1:30.**
6. **The 4 world scenarios** (rumor fades / gets worse / 2nd fake headline / Fed slow) + `runFast()` for the futures. **By 1:45.**

### Person 2: RUN's brain (`agent/`). The star; cut from the bottom if late.
1. Spike detector (plain code). **By 12:15.**
2. Patient Zero trace. **By 12:45.**
3. Trust score: You.com check + Cognee track record + copycat swarm + who profits. **By 1:45.**
4. Brake (plain code) + recall to pass holders. **By 2:00.**
5. Honesty gate (LLM drafts, plain code checks the claims against the real numbers). **By 2:15.**
6. **The 20 futures (5 moves × 4 worlds) as real Archil runs** with P4, choosing the move that survives the most. **By 2:45.**
7. Stretch: fraud report + war room.

### Person 3: the big screen (`screen/`). Start at 11:15 with fake data; don't wait.
1. Street, bank, vault cash that scales with cash. **By 12:00.**
2. 40+ people, colored by fear, names, pass badges. **By 12:45.**
3. The line, cash flying out, the news ticker with the judge's headline popping big. **By 1:45.**
4. Patient Zero red lines + the trust card. **By 2:30.**
5. Green recall wave, gate at the door, BLOCKED stamp. **By 2:45.**
6. **The 5×4 futures grid** (go dark one by one, winning row glows, "20 real Archil runs · X ms"), the diff panel, the rewind replay + lights out. **By 3:10.**
- **At 3:00, if 3D is shaky:** switch to 2D (dots, bars, grid, cards). The story still works.

### Person 4: phones, server, Archil infra, data, submission (`server/`, `phone/`)
1. **11:00-11:30 Archil spike:**
   - create a disk; time 20 parallel `disk.exec`; try 6 sandbox forks
   - inside a Linux sandbox: checkpoint → branch → diff
   - log every ms
   - **ask Hunter about limits**
2. Server: tick loop, WebSocket, calls the brain. **By 12:00.**
3. MongoDB events + change stream. **By 12:45.**
4. Phone page `/join`: name, $10k, pass switch, Withdraw, the bank's message, "write a headline" box. **By 1:30.**
5. Operator panel `/op`: start, safety on/off, reset, backup headline. **By 1:45.**
6. **Archil plumbing** for P2: bank state on the disk, checkpoint before the headline, the 20-run fan-out, rewind branch, diff, kill test, `ARCHIL=off` switch. **By 2:45.**
7. Online on AWS + QR code. **By 2:00.**
8. **The 30-run number:** RUN on vs off. **By 2:45.**
9. README (including "How we use Archil" with measured numbers), video, submit. **Video by 4:00, submit by 4:30.**

---

## 10. Timeline

| Time | What |
|---|---|
| 11:00 | Shared types (15 min) · P4 Archil spike · **ask Hunter about limits** |
| 12:30 | **P1's world works in text (most important check)** |
| 1:30 | Phone page works · brain steps 1-3 |
| 2:00 | Online with QR |
| 2:45 | 20 Archil futures + honesty gate + the 30-run number |
| 3:00 | Screen live (or 2D) |
| 3:15 | **FREEZE: bug fixes only** |
| 3:30 | Fallback drill (`ARCHIL=off`) + record the backup video |
| 4:00 | Final video recorded |
| 4:30 | **Submitted:** GitHub + video + tools used + names/emails |
| 5:00 | Finalist demos |

**The core that must work** (protect it above everything):

judge's headline → panic on screen → RUN traces it → **20 Archil futures** → recall + brake → bank survives → **rewind, RUN off, bank dies** → the number.

**Cut first if late:**
1. the fraud report / war room
2. the self-improving loop
3. Cognee memory
4. sandbox forks (keep `disk.exec`)
5. 3D (go 2D)

---

## 11. The 3-minute demo script

1. **(20 s) Hook:** "Tomorrow night markets go 23/5. Fed Governor Barr warned three weeks ago that AI agents could run a bank in minutes. Research shows one 30-word fake headline makes every AI trading agent sell at once."
2. **(20 s) Join:** "Scan this. You're now a customer, and that's your AI agent walking onto the street."
3. **(30 s) Attack:** "Judge, write a fake headline." It hits. "Watch: every agent reads it in the same second."
4. **(30 s) RUN finds the lie:** red lines to Patient Zero. The trust card: "Reuters never published this. Trust 4/100."
5. **(30 s) 20 futures on Archil:** "Before acting, RUN plays the future forward 20 times. These are 20 real Archil runs off the bank's disk, X ms each, nothing mocked." Banks go dark; one row survives. "Recall plus brake survives all 4 worlds. And see the lie row: lying only works if you're lucky." BLOCKED stamp.
6. **(20 s) Save:** green wave, gate drops, the bank survives. "Here's Archil's diff of exactly what changed."
7. **(20 s) Rewind:** "We checkpointed before your headline. Same bank, same lie, RUN off." The lights go out.
8. **(10 s) Number + close:** "Without RUN the headline killed the bank X of 30 times. With RUN, Y. The next bank run will start with a lie. RUN catches it."

---

## 12. Risks and fixes

| Risk | Fix |
|---|---|
| Too much to build | Protect the core loop (section 10); freeze at 3:15; cut from the list |
| Archil sandbox limit / no credits | `disk.exec` for the futures (works on free); ask Hunter at 11:00 |
| Wi-Fi or Archil fails on stage | Live tick in memory; `ARCHIL=off` switch; recorded backup video |
| No judge writes a headline | Operator "backup headline" button |
| The sim doesn't show a clear difference | P1 tunes the numbers by 12:30 until the headline kills the bank and RUN saves it |
| Running out of Archil calls (1,000 free) | Count calls; rehearse with `ARCHIL=off` once proven |
| Saying something false on stage | Only section 2 facts + our own measured numbers |

---

## 13. Who would pay (if judges ask)
- **Banks and credit unions:** they already must stress-test deposit outflows. RUN adds the agent-era threat and a tested, honest response, and lets them stay open to customers' AI agents instead of blocking them.
- **Brokerages and exchanges** facing 23/5 trading with no humans on duty overnight.
- **Fintechs, neobanks and stablecoin issuers:** a run on a stablecoin is a bank run.
- **Regulators:** to test agent-driven runs before they happen.

---

## 14. Team rules
- `git pull` before every task. Write "Doing now" in your `status/pN.md` and push it.
- Stay in your own folder. `shared/types.ts` changes only after a team decision (`status/decisions.md`).
- **Keys only in `.env`. This repo is public.**
- Stuck for 20 minutes? Say it out loud. **Simple and working beats fancy and broken.**
