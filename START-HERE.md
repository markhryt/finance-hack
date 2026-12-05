# START HERE: RUN (Agentic Finance Hack, Sat Dec 5 2026)

Everything in one page. Details: `docs/BUILD-PLAN.md` (who builds what), `docs/SPEC.md` (checked facts), `docs/research/` (all research).

---

## 1. The problem (one line)
**One fake 30-word headline can make every AI agent pull its money out of a bank at the same second, and banks have no defense.**

## 2. Why it's real (only say these on stage)
- **Fed Governor Michael Barr, Nov 16 2026:** AI agents could "autonomously move funds at high speed, potentially accelerating runs that unfold in minutes." He also said big banks have seen AI agents in customer accounts without verified consent.
- **Research, "Trading Agents or Market Crashers?"** (arXiv 2609.19705, Sep 2026):
  - One fake headline crashed a simulated market of 400 AI agents in **every** run.
  - The stock exchange's pause **never triggered.**
  - Only brakes **outside the AI** fixed it.
- **Research, "Fake News, Real Crashes"** (arXiv 2610.26438, Oct 2026):
  - Two 30-word fake headline templates fooled AI trading agents **100%** of the time.
  - Removing "BREAKING" and the named source dropped it to **0%**, with the same lie.
- **Big US banks are blocking AI agents now** (FT on Citi; JPMorgan, Schwab), because they can't tell a good agent from a bad one.
- **23/5 trading starts Sunday Dec 6, 9 PM ET** (Nasdaq + NYSE Arca). Panic can start at 3 AM with nobody on duty.
- **History:** SVB lost $42B in one day (2023), from phones. That was people, not agents.
- **Today, Dec 5:** a fake "Satoshi's wallets moved" story went viral before being debunked.
- **Don't say:**
  - Unverified claims (e.g. "compliance systems aren't ready for overnight volume").
  - The $500B figure, unless you call it "an FT estimate".

## 3. What we're building
**RUN: the bank's AI bodyguard against fake-news stampedes.**
1. **Spot:** sees withdrawals suddenly jump.
2. **Trace:** finds the one headline that started it (Patient Zero).
3. **Score the source (0-100):**
   - Did the named outlet really say it? You.com checks the real web.
   - The poster's track record, remembered by Cognee.
   - A copycat swarm from new accounts?
   - Did the poster bet against the bank?
4. **Recall:** sends a correction to every AI agent with a verified pass.
5. **Brake:** plain code, not AI, slows withdrawals while the headline is unverified.
6. **Decide:** tests the next move in 20 futures and picks one where the bank survives. Every decision is saved to Archil.
7. **Never lies:** an honesty check blocks false messages like "all deposits guaranteed".
8. **Catches the crook (stretch):** drafts a fraud report on whoever bet against the bank. A human approves it in the Oasis war room.

9. **Gets stronger every attack (stretch):** an attacker AI throws fake headlines, and RUN tunes its own rules, keeping a change only if more banks survive (a locked grader, Karpathy's autoresearch pattern). On screen: "6/20 caught -> 18/20". Details: docs/BUILD-PLAN.md, STRETCH.

**Honest framing on stage:** the bank and market are simulated. The fake-news check runs on the real web.

## 4. The demo (3 min)
1. **The hook (20 s):** Barr, overnight trading, one 30-word headline.
2. **(30 s)** A judge scans the QR code and **writes a fake headline** on their phone. The 3D bank panics: people turn red, a line forms, cash flies out.
3. **(30 s)** RUN traces red lines from the crowd back to the headline, and the **trust card** drops to 4/100: "Reuters has no such story."
4. **(45 s)** Recall: pass holders turn green. Brake: a gate drops at the door. The **20 futures** grid picks the move. A lie gets **BLOCKED** in red. The bank survives.
5. **(15 s)** A fraud report appears in Oasis: "@newsflash_24 bet against the bank 2 min before posting."
6. **(20 s)** Same run without RUN: **the bank's lights go out.**
7. **(20 s)** The number: "Without RUN the headline killed the bank X/30 times. With RUN, Y/30."

## 5. Who does what (full detail in docs/BUILD-PLAN.md)
| Person | Folder | Builds | Key deadline |
|---|---|---|---|
| **P1: World** | `sim/` | bank, 40 customers, news feed with real outlets + bad actor, panic rules, copycat spread, recall and lie effects, fast mode for futures | **12:30: a fake headline kills the bank, a correction slows it** |
| **P2: Brain** | `agent/` | spike detector, Patient Zero, trust score (You.com + Cognee), brake, recall, honesty gate, 20 futures + Archil git history, fraud report + Oasis (stretch) | 2:45 |
| **P3: Screen** | `screen/` | 3D street + bank + cash pile, colored people with names, queue, news ticker, Patient Zero lines, trust card, recall wave, brake gate, BLOCKED stamp, 20-futures grid, lights out (2D fallback at 3:00) | 3:10 |
| **P4: Glue** | `server/`, `phone/` | server + live feed, MongoDB events + change stream, phone page (withdraw + write a headline + pass switch), operator panel, AWS deploy + QR, the 30-run number, README, video, submit | online 2:00, submit 4:30 |

**11:00, first 15 minutes, everyone:** write `shared/types.ts` (Depositor, Post, Poster, Bank, World, Action, Event). Then build in parallel.

**To win Archil ($20k + Mac mini): read docs/research/round5-archil/ARCHIL-WIN.md.** Archil's founder is in the room today.

## 6. Sponsors (each does real work; list them all in the README)
| Sponsor | Prize | What it does in RUN |
|---|---|---|
| **Archil** | $20k credits + Mac mini | git history of every decision + forking the futures |
| **MongoDB** | $1k cash | every event saved + change stream pushes it live |
| **Cognee** | $1k/$500/$250 credits | remembers each news source's track record across runs |
| **You.com** | $1k credits | real web check: "did Reuters actually report this?" |
| **Oasis** | 2 teams x $1k + mic | war room: fraud report + human OK for big moves |
| **Coder** | main prize (Pi 5 each + $2k) | ask at the table what counts |
| **LLM** | (Claude or Gemini, decided at 11:00) | writing messages, pulling claims, the fraud report |

## 7. Timeline
| Time | What |
|---|---|
| 9:30 | Doors. Ask Archil for credits, Coder what counts, Oasis for a key, and whether prizes stack. |
| 11:00 | Shared types (15 min), then build. |
| 12:30 | P1's world works in text (**most important check**). |
| 1:30 | Lunch. Phone page works. |
| 2:00 | Online. |
| 2:45 | RUN's brain done, plus the 30-run number. |
| 3:00 | Screen live (or 2D). |
| 3:15 | **Freeze.** Bug fixes only. |
| 4:00 | Video recorded. |
| 4:30 | Submitted. |

## 8. Team rules
- `git pull` before every task.
- Write "doing now" in your `status/pN.md` and push it.
- Stay in your own folder.
- Keys only in `.env`. Never on GitHub; this repo is public.
- Stuck for 20 minutes? Say it out loud.
- Simple and working beats fancy and broken.

## 9. The pitch (one breath)
"Research shows one 30-word fake headline can make every AI trading agent sell at once. The next bank run won't start with panic, it'll start with a lie. RUN finds the lie, proves it's fake, recalls it from every agent that read it, and catches who profited."
