# RUN

**The bank's AI bodyguard against fake-news stampedes.**

> Research shows one 30-word fake headline can make every AI trading agent sell at once. The next bank run won't start with panic, it'll start with a lie. RUN finds the lie, proves it's fake, recalls it from every agent that read it, and catches who profited.

Built at the **Agentic Finance Hack** (tokens&, NYC, Dec 5 2026). Theme: *agents bold enough to act, safe enough to trust.*

---

## 1. The problem

Millions of people now let AI agents manage their money. Those agents **read the same news feeds and run on the same few AI models**. So one fake headline doesn't fool one person. It fools **all the agents at the same second**, and they all pull money out at once.

- **Banks can't respond that fast.** A human statement takes hours; an agent stampede takes minutes.
- **The safety systems were built for humans.** In research simulations, the stock exchange's emergency pause never triggered during an agent stampede.
- **The "fast" answer is a lie.** "All deposits are guaranteed" calms people for an hour. When the truth comes out, the second run is worse. It's also illegal.
- **Banks can't tell good agents from bad ones**, so today they just block all of them and lose customers.

**What's missing:** a way to act at machine speed, find and stop the lie, and stay honest.

## 2. Why this is real now (evidence)

| Evidence | What it says | Source |
|---|---|---|
| **Fed Governor Michael Barr, Nov 16 2026** | AI agents could "autonomously move funds at high speed, potentially accelerating runs that unfold in minutes"; big banks have seen AI agents in retail accounts without verified authenticity or consent | [Bloomberg Law](https://news.bloomberglaw.com/banking-law/feds-barr-says-ai-agents-could-fuel-future-bank-runs), [CoinDesk](https://www.coindesk.com/business/2026/11/17/fed-governor-michael-barr-warns-ai-agents-could-trigger-bank-runs-in-minutes), [American Banker](https://www.americanbanker.com/external-article/fed-s-barr-says-ai-agents-could-fuel-future-bank-runs) |
| **"Trading Agents or Market Crashers?"** (Wang & Saxena, Sep 2026) | One fake headline crashed a simulated market in **all runs with 400 LLM agents**. GPT, DeepSeek and Gemini sold whole positions on one fake story. The exchange's pause **started in no headline run**. Only halts and loss limits **outside the model** removed the crash. None of 15 academic designs had a halt that skips the LLM. | [arXiv 2609.19705](https://arxiv.org/abs/2609.19705) |
| **"Fake News, Real Crashes"** (Oct 2026) | Over ~10,000 decisions, fabricated news fooled agents 62% of the time; **two 30-word templates worked 100%** on all 15 stocks. Removing "BREAKING" and the named source dropped success **from 100% to 0%** with the same false claim. Peer debate between agents failed as a defense. | [arXiv 2610.26438](https://arxiv.org/abs/2610.26438) |
| **US banks blocking AI agents** (Oct-Nov 2026) | Citi restricts agents (FT); JPMorgan and Schwab block them; banks updated their terms so customers are liable for what their agents do. Agents log in with the customer's own password, so banks can't tell who is acting. | [FT](https://x.com/FT/status/2111111006105571811), [Bloomberg](https://x.com/business/status/2123797302988996815), [Axios via X](https://x.com/rohanpaul_ai/status/2113265277475692546) |
| **Arizona criminal probe** (Nov 19 2026) | The Arizona AG opened a criminal investigation into AI companies over "apparent infiltration of banks by rogue AI agents" | [Reuters](https://x.com/Reuters/status/2123273836049146166) |
| **23/5 trading starts Dec 6 2026, 9 PM ET** | Nasdaq and NYSE Arca trade almost all day, so a panic can start at 3 AM with nobody on duty | [Sidley](https://www.sidley.com/en/insights/newsupdates/2026/12/235-trading-begins-december-6-a-reminder-for-nasdaq-and-new-york-stock-exchangelisted-companies), [Kiplinger](https://www.kiplinger.com/investing/23-5-trading-what-to-know) |
| **Deposits at stake** | An FT Lex estimate puts what agents could cost US banks at up to $500bn, by moving savers to better rates | [FT Lex via Dealroom](https://dealroom.co/news/other-jd5dn9-ai-agents-could-cost-banks-500bn-by-winning-savers-better-rates/), [McKinsey](https://www.mckinsey.com/industries/financial-services/our-insights/the-end-of-inertia-agentic-ais-disruption-of-retail-and-sme-banking) |
| **Fake news already moves markets** | Today (Dec 5) a false "Satoshi's wallets moved" story went viral before Arkham debunked it. History: the 2013 hacked AP tweet and the 2023 fake Pentagon-explosion image both briefly moved US stocks. | [Kobeissi Letter](https://x.com/KobeissiLetter/status/2129196708949012564) |
| **Headline bots are spreading** | Builders share bots that read headlines and trade with no human in the loop | [r/algotrading](https://www.reddit.com/r/algotrading/comments/1sxp115/), [r/algotrading](https://www.reddit.com/r/algotrading/comments/1wuxysh/) |
| **Speed of real runs** | SVB lost about $42B in one day in March 2023, mostly through phones. That was humans, not agents. | public record |

**The fair other side:** experts quoted by [American Banker](https://www.americanbanker.com/news/ai-agent-bank-runs-possible-but-unlikely-experts-say) say AI-driven runs are possible but unlikely soon, though deposit moves will be "faster, more coordinated and more automated." RUN is built for exactly that.

## 3. What RUN does

When a headline starts a stampede, RUN:

1. **Spots it.** Withdrawals suddenly jump above normal (plain-code detector).
2. **Finds Patient Zero.** It groups the withdrawals by the post each agent read before panicking: "31 of 40 withdrawals followed post #7."
3. **Scores the source (0-100).** It doesn't trust "BREAKING" or "according to Reuters", because those are exactly what fake news copies. Instead it checks:
   - **Did the named outlet really publish it?** A real web search with **You.com** on that outlet's site.
   - **The poster's track record.** Account age, and past posts confirmed or false, remembered across runs by **Cognee**.
   - **The spread pattern.** One account, then a swarm of brand-new copycat accounts, is a red flag.
   - **Who profits.** Did the poster bet against the bank just before posting?
4. **Recalls the lie.** It sends a correction to every AI agent with a **verified pass** that read the post: "Post #7 is unverified; no source confirms it; here is our live balance sheet." Agents using only a password can't be reached.
5. **Brakes, outside the AI.** A plain-code rule, no LLM call, slows withdrawals while the headline is unverified. This is the control the research says was missing.
6. **Decides by testing 20 futures.** It copies the bank's exact state, plays each candidate move forward (raise the rate, message, sell assets, borrow from the Fed, brake), and picks one where the bank survives. Every decision is committed to **Archil** as an audit trail.
7. **Never lies.** An honesty gate pulls the claims out of every bank message and checks them against the real numbers in plain code. "All deposits guaranteed" is blocked when uninsured deposits exist; "insured up to $250k" passes.
8. **Catches who profited (stretch).** It drafts a suspicious activity report (who, when, the post, the trade, cited sources). A human approves it in an **Oasis** war room. Big moves like Fed borrowing also wait for a human OK there.
9. **Gets stronger every attack (stretch).** An attacker AI writes fake headlines; RUN tunes its own detection rules, keeping a change only if more banks survive a **locked grader** it can't edit, then checks against hidden attacks it never saw (Karpathy's autoresearch pattern).

**Bold enough to act:** RUN moves in seconds. **Safe enough to trust:** it only takes tested moves, brakes outside the model, never lies, and asks a human for big decisions.

## 4. The demo

1. A judge scans a QR code and becomes a bank customer with their own AI agent (optionally with a verified pass).
2. **The judge writes a fake 30-word headline on their phone.**
3. On the big 3D screen, every agent reads it at once. People turn red, a line forms at the bank, and cash flies out of a shrinking vault.
4. RUN draws red lines from the crowd back to the headline (Patient Zero). The **trust card** counts down: "@newsflash_24 · 3 days old · Reuters: no such story · 12 copies in 40 s · **Trust 4/100**".
5. Recall: pass-holders turn green. Brake: a gate drops at the door. The **20-futures grid** plays out; failed futures go dark and the best one wins. A false message gets a red **BLOCKED** stamp.
6. The fraud report appears in the war room: "@newsflash_24 bet against the bank 2 minutes before posting."
7. **Same seed, RUN off:** the bank's lights go out.
8. **The number:** across 30 seeded runs, how often the headline killed the bank with and without RUN (recorded in `docs/` when measured).

**Honest framing:** the bank, customers and market are simulated. The fake-news check runs on the real web.

## 5. How it's built

```
 Judges' phones (/join) --withdraw / headline--> SERVER (Node + TS, tick 250 ms) --state--> Big screen (/screen, 3D)
                                                   |
                         SIM: bank, 40 depositors, news feed, panic rules (deterministic, seeded)
                         RUN brain: spike -> Patient Zero -> trust score -> recall -> brake
                                    -> 20 futures -> honesty gate -> fraud report
                                                   |
   MongoDB (event log + change stream) · You.com (real web check) · Cognee (source memory)
   Archil (decision git history + forks) · Oasis (war room, human approvals) · LLM (messages, claim extraction)
```

- **Simulation:** a pure, deterministic `tick(world, actions, seed)`. Seeded randomness, so a fork or replay is exact and 20 futures run in milliseconds.
- **Depositors:** rule-based panic. They read posts (fear rises more on credibility cues, as the research found), fear spreads through friends, and they queue above a fear threshold. A lie lowers fear briefly, then collapses the bank's credibility.
- **News feed:** real outlets with good records, normal accounts, and bad actors. Judge-written headlines get reposted by copycat accounts.
- **Plain code where it matters:** the spike detector, the brake, the honesty check of claims and the trust-score math. The LLM only drafts text and extracts claims.

## 6. Sponsor tools and what each does

| Tool | Role in RUN |
|---|---|
| **Archil** | Git history of every decision (audit trail) + forking the bank's state for the 20 futures |
| **MongoDB** | Every event stored; the change stream pushes it live to the screen and phones |
| **Cognee** | Remembers each news source's track record across runs, so a caught liar scores lower next time |
| **You.com** | Real web check: did the named outlet actually publish this headline? Citations shown on screen |
| **Oasis** | War room where the fraud report and big moves get a human approval |
| **Coder** | (per event guidance) |
| **LLM** | Drafts bank messages, extracts claims for the honesty gate, writes the fraud report |

## 7. Who pays

- **Banks and credit unions:** they already must stress-test for deposits leaving. RUN adds the agent-era threat (fake-news stampedes) and a tested, honest response. It lets them stay open to customers' AI agents instead of blocking them.
- **Brokerages and exchanges** facing 23/5 trading with no humans on duty overnight.
- **Fintechs, neobanks and stablecoin issuers:** a run on a stablecoin is a bank run.
- **Regulators,** to test agent-driven runs before they happen.

## 8. Run it

*(Filled in during the build: install, env vars in `.env`, start the server, open `/screen` and `/join`.)*

## 9. More

- `START-HERE.md`: the whole plan on one page
- `docs/BUILD-PLAN.md`: who builds what, step by step
- `docs/SPEC.md`: checked stage facts
- `docs/research/`: all research rounds with sources (51 ideas, 31 unusual ideas, X/Reddit findings, the fake-headline upgrade)
- `docs/README-v1-original.md`: the first version of this README
