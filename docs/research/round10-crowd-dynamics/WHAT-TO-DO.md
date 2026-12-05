# Crowd realism: what to do with this (from Akhil, 3:05 PM)

A mentor said the agents respond too fast and too uniformly: real people are not all on their phones, news arrives at different times, and panic spreads person to person. This folder is the answer.

- `REPORT.md`: deep research (23 researchers) on how panic really spreads in a bank run, ending in a parameter table. **Its own fact-checker marked almost every claim "not checked". Use it as leads with sources. Do not quote its numbers on stage.**
- `EXPERIMENTS.md`: 14 models run on a throwaway copy of our sim, with the effect on spread, bank death, the futures grid and RUN's defense.

## The short version
1. Today 100% of agents read the headline within 4 s, one read lifts fear to about 0.56, and fear then rises on its own until 0.70. Reading alone makes an agent run. Friends and the line barely matter.
2. Research: in typical real runs only a few percent of depositors run; about half of people hear breaking news from another person; a contact who ran makes you about 3x more likely to run; insured depositors run less but not never.
3. Our tests: making friends and the line the main driver, as the research suggests, makes the panic unstoppable and RUN's defense fails. So the research table cannot be dropped in as written.

## Today (only if the sprint in `docs/SPRINT-SPEC.md` is green)
`docs/SPRINT-SPEC.md` says do not change `TUNING`, because it also drives the futures grid and the Archil runtime. That stands. Nothing here should go in before the ladder and bullet-time question is settled.

If p1 has spare time and wants one realism change, the smallest tested set is model **Q** in `EXPERIMENTS.md`:
- about 35% of agents read the headline directly; the rest learn only from friends and the line
- `readSpreadTicks` 16 -> 80
- `rumorSustainPerIntensity` 0.042 -> 0.020
- `tellerInterval` 3 -> 6

It kept Recall + Brake as the only 4/4 move and RUN still saved the bank with 28% cash. It was NOT tested with bullet-time (the 8 s trigger would fire before the crowd has tipped, so it would need to move later) or with the ladder. p1 owns this call.

## What each person can use right now, with no sim change
- **p2 (Mark), WhyCard:** the card can show the two things the mentor asked for with today's data: whether this agent read the post (`readPostIds`) and how many of its friends are afraid. That already tells the "some heard it from friends" story for the agents who read late.
- **p3 (Akhil), screen:** during the first 8 s the agents who have read the post could be marked (phone glow or colour) so the audience sees it reach people one by one.
- **Pitch line that is true today:** "In our simulation every agent reads the post within four seconds. That is the point: AI agents all read the same feed at once. A human crowd would be slower." This turns the speed into the argument (see README section 1) instead of a flaw.

## After the hackathon
`REPORT.md` section 6 is the blueprint for a realistic version: per-agent thresholds, 2-3 early runners, 40% direct exposure with a skewed delay, no self-rising fear, a visible-queue curve, a decide-to-walk delay, and a higher threshold for Pass holders. Section 5 lists the experiments to run. Every weight must be re-tuned against the futures grid and the defense.

The second research run, on how one person goes from hearing to acting, is in `docs/research/round11-depositor-psychology/` (start with `USE-TODAY.md`).
