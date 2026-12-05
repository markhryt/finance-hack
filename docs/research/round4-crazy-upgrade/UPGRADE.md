# RUN upgrade: the run is started by a weapon (Dec 5, 10:30 AM research)

## The new insight (from 2 real papers, Sep-Oct 2026)
1. **"Trading Agents or Market Crashers?"** (arXiv 2609.19705, Wang & Saxena, Sep 2026) https://arxiv.org/abs/2609.19705
   - **One fake headline crashed a simulated market in ALL runs with 400 LLM agents**, because they share the same models and the same news feeds.
   - GPT, DeepSeek and Gemini each **sold their whole position on one fake story**, including the real fake press release behind the 2000 Emulex crash (about $2.2B wiped in 16 minutes, per X summary).
   - **The pause US exchanges use for large stocks never triggered** in any headline run. Human-era circuit breakers miss agent stampedes.
   - **Only halts and hard loss limits OUTSIDE the model fixed it.** None of 15 academic designs had a halt that skips the LLM.
   - The paper urges deployers to **corroborate sources across independent outlets**.
2. **"Fake News, Real Crashes"** (arXiv 2610.26438, Oct 2026) https://arxiv.org/abs/2610.26438
   - Over about 10,000 decisions: prompt injection worked 14% of the time, **fabricated news 62%**, and **two 30-word templates worked 100% of the time on all 15 stocks.**
   - **Removing credibility cues ("BREAKING", a named source) dropped success from 100% to 0%**, with the same false claim.
   - **Peer debate between agents failed as a defense.** Only hierarchical aggregation helped.
   - Attacks work across model vendors and when mixed into real news feeds.
- X thread that surfaced it: https://x.com/helicerat0x/status/2117990363084308771

**So the next agentic bank run won't start with panic. It starts with ONE 30-word fake headline that every agent reads at the same moment.** Nobody has built the defense for a bank.

## The upgrade (keep everything we're building and add these)
### A. Judges are the attackers (the audience moment)
- On their phones, judges get a second button: **"Write a fake headline"** (30 words max).
- The best one hits the news feed and all 40 agents read it at the same tick.
- The run starts because of THEM.

### B. Patient Zero: RUN traces the run back to the headline
- Every agent logs the evidence it acted on. That's the MongoDB event log.
- RUN clusters the withdrawals by trigger. In seconds it sees that 31 of 40 withdrawals cite the same headline, posted 4 seconds ago.
- On the 3D street, a line traces back from the queue to the poisoned headline, like an outbreak map.

### C. Prove it's fake, with sources
- RUN checks the headline across independent sources with **You.com** (cited search). That's the corroboration the paper says is the fix.
- Then it scores the credibility cues the paper found matter ("BREAKING", a named source).
- Verdict: **"No independent source confirms this. Fake."**

### D. Recall: send the correction to every agent that read it
- Agents with a verified pass get a signed correction instantly, on a machine-readable channel: "headline X is unverified, here's our live balance sheet."
- Password-only agents keep running. The pass is now the cure, not a spending limit.

### E. The halt outside the model
- An emergency brake in plain code, with no LLM call. It slows withdrawals only while the headline is unverified and the rate exceeds a threshold.
- That's exactly the paper's missing control. "Bold enough to act" and "safe enough to trust" in one move.

### F. Follow the money (compliance / financial crime track)
- Someone shorted the bank's stock 2 minutes before the headline (seeded in the sim).
- RUN flags who profits from the panic and **auto-drafts a suspicious activity report**, with the headline, timing, trades and citations.
- That puts us in the fin-crime track too, and it's a strong Oasis war-room moment: a human signs off on the report.

## New 3-minute demo
1. A judge writes a 30-word fake headline on their phone.
2. All agents read it at once, turn red and line up. The vault drains.
3. RUN: Patient Zero traces it, You.com shows no source confirms it, and the line ends at the headline.
4. Correction pushed to pass-holding agents, which turn green. Plain-code brake slows the rest.
5. 20 futures choose the next move. A lie is blocked in red. The bank survives.
6. A suspicious activity report pops up in the war room: "account X shorted 2 min before." A human approves it.
7. Replay without RUN: the bank dies.
8. Number: "A 30-word headline killed the bank in N of 30 runs without RUN, M of 30 with it."

## New one-liner
"Research shows one 30-word fake headline can make every AI trading agent sell at once. The next bank run won't start with panic, it'll start with a lie. RUN finds the lie, proves it's fake, recalls it from every agent that read it, and catches who profited."

## Build cost
- **A:** a phone input, about 30 min, Person 4.
- **B:** agents log their trigger, then a group-by. Person 1 plus about 30 min.
- **C:** one You.com call plus a cue check, about 45 min, Person 2.
- **D:** reuses the pass, about 20 min.
- **E:** a plain-code rule, about 20 min.
- **F:** about 45 min, a stretch goal; it pairs with Oasis.
- **Priority if short on time:** A + B + C + E first. F and the Oasis war room are stretch goals.

## More real-world proof (X + Reddit, Dec 5 morning)
- **TODAY (Dec 5):** a fake story spread that Satoshi Nakamoto's Bitcoin wallets moved 50 BTC for the first time in 17 years. Arkham clarified it was a different early miner. 4.3K likes. https://x.com/KobeissiLetter/status/2129196708949012564 . Use it live: "this morning, a fake crypto headline went viral."
- **Well-known history** (public record, safe to say):
  - **2013:** hackers took over AP's Twitter and posted a fake "explosions at the White House" tweet. The stock market dropped about $136B in minutes, then recovered.
  - **2023:** an AI-generated image of an "explosion at the Pentagon" briefly dipped the S&P 500.
  - **2000:** the Emulex fake press release (the paper tests this exact hoax).
- **Reddit shows the attack surface is growing:** people are building and sharing bots that read headlines and trade with no human in the loop.
  - r/algotrading "I built a news-driven trading agent that just watches headlines and places trades automatically" https://www.reddit.com/r/algotrading/comments/1sxp115/
  - "I directed 15 Claude Code agents to build a news-driven paper-trading bot in one day" https://www.reddit.com/r/algotrading/comments/1wuxysh/
  - "Anyone built an event-driven bot around Trump's Truth Social posts?" https://www.reddit.com/r/algotrading/comments/1ycncmk/
- **Fake news is already used to move stocks in India:** fake "Tejas crash" reports were accused of being spread to manipulate defence stocks (Feb 2026). https://x.com/Defencecore/status/2025935019928326201
