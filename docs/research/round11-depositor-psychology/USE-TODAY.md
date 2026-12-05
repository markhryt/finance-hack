# Depositor psychology: what we can use today (from Akhil, 3:08 PM)

`REPORT.md` in this folder is deep research (23 researchers) on how ONE person goes from hearing alarming news to acting. **Only two of its claims were fact-checked. Treat the rest as leads with sources. Do not quote its numbers on stage.**

## The findings, in plain words
1. **People do not panic. They stall, check with others, then copy.** The sequence is: hear, understand, believe, "this means me", decide, act. Uncertainty adds a loop of checking with other people.
2. **Most people never act.** About 4% ran in one real bank's run week, about 23% withdrew at UBS in 2007-09, about 20% of US account holders moved money after SVB.
3. **Seeing others act is the main trigger, and one calm voice counts for a lot.** Lab bank runs: withdrawal about 31% with nothing seen, 55% after seeing one withdrawal, 67% after two, 13% after hearing two people say "I'm staying".
4. **Who runs first is about exposure and ties, not nerves:** uninsured balance, a young account, heavy recent activity.
5. **Reassurance only partly works,** and works worse when it comes late or is a bare denial. A detailed, guarantee-style message early does most.
6. **Crowds stay orderly.** No stampede: people walk, queue and talk.
7. Several famous findings shrank or failed to replicate (Milgram crowd-gaze, the backfire effect, rigid information cascades). See REPORT.md section 4 before citing any.

## Use today, with no sim change

### p2 (Mark): thought lines for the WhyCard
The report ends with first-person lines per stage (REPORT.md section 6.3). They can go straight onto the card's first-person line, picked from data we already have:

| What we know about the agent today | Stage | Example lines |
|---|---|---|
| `calm`, has not read the post | unaware | "Same bank for years. Never thought about it." / "Why is everyone looking at their phones?" |
| `calm` or `worried`, read the post, no afraid friends | heard | "Some account with no name posted it. Probably nothing." / "Wait, which bank? Mine?" |
| `worried`, has afraid friends | checking | "What are you doing? Are you taking yours out?" / "One person says run, one says relax. Great." |
| `queued` | decided / acting | see REPORT.md 6.3 for these stages |
| `calm` after the recall, has Pass | reassured | see REPORT.md 6.3 |

Keep the "Rule trace. No LLM." label, and keep the real numbers under the line (read the post yes/no, friends afraid n of m, fear against the threshold). The line is flavour chosen by rule; the numbers are the truth.

### Pitch
- A true and useful line: "Human depositors stall, check with friends, then copy. Most never run. AI agents skip all of that: they read the same feed in the same second." That is our problem statement, and it explains why the crowd on screen moves faster than a human crowd would.
- Do not call it "panic" or animate a stampede as if that is how people behave. Say "run" and "line".

### p3 (Akhil): screen
- A visible "everyone is on their phone asking" moment before the line forms matches real accounts of the SVB run.

## Not for today
- The full state machine (`unaware, heard, checking, alarmed, decided, acting, reassured, relapsed`), the six personality types (Exposed Sprinter 10%, Networked Checker 25%, Loyal Waiter 30%, Burned Veteran 10%, Insured Shrugger 20%, Insider 5%) and the per-stage delays are a rewrite of `sim/src/step.ts`. The type shares are modelling choices, not measured. `docs/SPRINT-SPEC.md` says do not change the sim's tuning today.
- After the hackathon this plus `round10-crowd-dynamics/REPORT.md` is the blueprint for a realistic depositor model.
