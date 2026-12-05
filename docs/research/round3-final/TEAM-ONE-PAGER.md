# RUN — team one-pager (Agentic Finance Hack, Sat Dec 5)

## What we're building, in one line
A live bank run simulator. AI agents (and the judges' phones) pull money out of a bank. Our bank AI has to stop the run fast, using only moves it tested first and messages that are true.

## The problem
- Bank runs are now **much faster**. In March 2023, people pulled **$42 billion out of Silicon Valley Bank in one day**, mostly from phones, after panic spread online. Another ~$100 billion was queued for the next morning. The bank was dead in about 48 hours.
- Soon it won't be people tapping phones. It will be **AI agents moving money for them**, automatically and all at once. An agent doesn't sleep on it or wait for the news. It just moves the money.
- Banks have two bad options today:
  1. **Respond too slowly.** Humans write a statement and get legal to approve it, which takes hours. The money is gone in minutes.
  2. **Respond fast but lie.** "Your money is 100% safe" calms people for an hour. Then the truth comes out and the second run kills the bank. Misleading depositors is also illegal.
- **The gap:** nobody has a way to act at machine speed **and** stay honest and safe.

## Is it a real problem? Yes, and people with money are saying so right now
- **Apollo** (huge investment firm): its chief economist warned AI agents could cause an "agentic bank run" by moving cash to higher interest all at once. 3,600+ likes on X.
- **Singapore's central bank** (Nov 2026) warned AI agents could pull deposits out of banks faster than ever.
- **Five big UK banks** (HSBC, Barclays, ...) are **locking AI agents out** of customer accounts because they're scared of this.
- **Research** with AI "depositors" shows they run faster when connected. Honest, personal messages slow them down, and panic jumps from bank to bank past a tipping point.
- **Crypto already had a version:** when SVB failed, the USDC stablecoin had $3.3B stuck there and briefly dropped to about 87 cents.

**Honest note:** a fully AI-driven bank run hasn't happened yet. Some people (Cullen Roche, Haseeb Qureshi) think the fear is overblown. Our answer: banks are already acting scared (locking agents out), so a tool that lets them stay open to agents **safely** is valuable either way.

## How it works (what judges will see)
1. Judges scan a QR code. Their phone becomes a bank customer with money in our bank, next to about 40 AI customers.
2. A rumor hits. Customers start pulling money and a line forms outside the 3D bank.
3. Our bank AI wants to act: raise interest, post a message, sell assets, or borrow emergency cash.
4. **Before acting**, it copies the whole bank into 20 "future worlds" (Archil makes the copies instantly) and plays each choice forward. Forecaster agents bet on which future keeps the bank alive. Only the winning move happens for real.
5. **Safety check:** if the AI writes "all deposits are 100% guaranteed" and the numbers don't back it, it gets **blocked in red**. It has to find a calming message that's true.
6. **Same run, safety switched off:** the AI lies, customers find out, and the bank dies in the second wave.
7. **The number:** with safety on, the bank survives X out of N runs; with it off, Y out of N.

## Who would pay for this
- **Banks and credit unions.** Their treasury and risk teams already have to run "what if a lot of money leaves?" stress tests. Big US banks are required to by regulators. Ours is the first that simulates AI-agent customers and gives them a tested, honest response.
- **Fintechs and neobanks** that hold customer money (no branches, all-app, so even more exposed to fast runs).
- **Stablecoin companies.** A run on a stablecoin is a bank run.
- **Regulators**, to test "what happens when agents move money" before it happens for real.

**Business model:** subscription for the simulator (fire drills) plus a per-bank fee for the live "safe response" agent.

## How big
- US banks hold about **$18 trillion** in deposits (rough FDIC figure). Every bank has to plan for deposits leaving.
- One failed run costs **billions**: SVB, Signature and First Republic were all gone within about 2 months in 2023.
- Banks already pay for risk and stress-testing software. We'd be a new piece of it built for the AI-agent era.
- **We haven't sized the exact market. Don't say a market number on stage.**

## Why us, and why no other team will build it
- Most teams will build "an AI agent that pays bills, with a spending limit". We know that's already crowded.
- RUN needs real-time multiplayer, 3D, the crowd joining live, and many agents simulating futures. That's our team's strength.
- The judges **play in it**, so they remember it.

## Sponsor tools (each one does real work)
| Tool | What it does in RUN |
|---|---|
| **Archil** | Instantly copies the bank into 20 future worlds and stores the bank's history (main use). |
| **MongoDB** | Every withdrawal streams live to the screen, plus the account records. |
| **Cognee** | Remembers which forecaster agents were right, so wrong ones lose influence. |
| **You.com** | Pulls the rumor and the real facts (with sources) the bank AI is allowed to quote. |
| **Gemini** | Runs the customer agents and the bank AI. |

## One-sentence pitch
"When AI agents can pull money out of a bank in seconds, banks need an AI that can respond in seconds too. RUN tests every move in 20 parallel futures first, and is never allowed to lie."
