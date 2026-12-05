# How panic really spreads in a bank run, and the numbers RUN should use

**Two caveats first.** You.com was not used: no You.com tool was available in any research session, so all sources came from ordinary web search and page fetches. Almost every claim below is marked "not checked" by the fact-checker; the one claim it did check was overstated, and I have softened it.

## 1. The answer

- **Cause of the 5-second pile-up.** Real panics are not a broadcast. About half of people hear breaking news from another person, only a small minority (3-12%) run in a typical bank run, and SVB-style speed comes from a small, tightly connected group.
- **What is actually wrong in the sim.** Headline speed is roughly right. The problems are that 100% of agents read it, one read does 75% of the job, fear climbs on its own, and everyone shares one threshold.
- **The fix.** About 40% read directly with a skewed delay, each agent gets its own threshold, 2-3 early runners seed it, and friends plus the visible queue do most of the pushing.
- **Target curve.** About 12% decided at 15 s, a tipping point near 30-35 s, about 60% at 45 s, and bank death at 45-60 s.
- **What is measured.** The shapes and ratios are measured; every tick-level number is our scaling choice. One real day (SVB) squeezed into 60 s is about 1,440x, so 1 tick is about 6 real minutes.

## 2. Ranked recommendations

**1. Remove the self-rising fear (0.042 per tick) and replace it with slow decay.**
- Why: no model or dataset has fear growing alone. Fear accumulates over repeated exposures and fades between them ([Dodds-Watts](https://arxiv.org/abs/cond-mat/0403699)). In real runs most depositors never run at all: 5.4% and 2.9% in [Iyer-Puri](https://www.nber.org/papers/w14280), about 4% in [Iyer-Puri-Ryan](https://rajkamaliyer.github.io/Tale.pdf).
- Expected effect: this alone stops the "everyone in line in 5 s" result, because nobody queues without social input.
- Confidence: high. Effort: small.

**2. Give every agent its own threshold, plus 2-3 seeded early runners.**
- Why: the outcome depends on the whole spread of thresholds, not the average. Removing the single zero-threshold instigator stops the cascade ([Granovetter](https://sociology.stanford.edu/publications/threshold-models-collective-behavior)).
- With 3-4 friends each, thresholds of about 0.25-0.4 of friends sit inside the cascade window, and outcomes near the edge are "little or everything" ([Watts 2002](https://pmc.ncbi.nlm.nih.gov/articles/PMC122850/)).
- In real runs insiders and uninsured depositors moved first ([Iyer-Puri-Ryan](https://rajkamaliyer.github.io/Tale.pdf)).
- Expected effect: a visible slow start, then a tipping point.
- Confidence: high on the rule, medium on the numbers. Effort: small.

**3. Only about 40% read the headline, with a skewed delay; the rest hear second-hand or never.**
- Why: 50% of early knowers heard the Kennedy news from a person ([Greenberg 1964](https://aphelis.net/wp-content/uploads/2011/06/Greenberg_1964_Kennedy_Assassination.pdf)), and 41% heard of bin Laden's death that way ([Talarico et al.](https://sites.lafayette.edu/talaricj/files/2017/06/TalaricoKrahaSelfBoals2017-preprint.pdf)).
- About 54% of US adults get news from social media at least sometimes, and 28% never do ([Pew](https://www.pewresearch.org/journalism/fact-sheet/social-media-and-news-fact-sheet/)).
- Post reach is right-skewed: median half-life 79.5 min, 10th to 90th percentile 7 to 342 min ([Pfeffer et al.](https://arxiv.org/abs/2302.09654)).
- A peer-only rumor leaves about 20% never hearing it ([Maki-Thompson](https://arxiv.org/abs/2002.06821)).
- Those two news events were far more salient than a bank rumor, so I set direct share below their 50-59%.
- Expected effect: staggered heads-down-on-phone moments, and a patchy first 15 s.
- Confidence: medium. Effort: small.

**4. Make one read worth much less, and make friends and the queue the main driver.**
- Why: acting needs reinforcement from two or more contacts, and spreads better in clustered networks ([Centola 2010](https://pubmed.ncbi.nlm.nih.gov/20813952)).
- A network member who ran raises a depositor's hazard about 3x ([Iyer-Puri-Ryan](https://rajkamaliyer.github.io/Tale.pdf)).
- Seeing withdrawals raises run probability in lab runs ([Kiss et al.](https://ideas.repec.org/a/eee/jeborg/v101y2014icp87-99.html)).
- Crowd pull grows smoothly and saturates: fitted maximum 66%, half-maximum at group size 7, exponent 1.38, and only within about 2 m ([Gallup et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC3358867)).
- Rule: a read lifts fear by about 0.25, not 0.48. A queueing friend adds 0.20. The queue adds up to 0.30 through the Gallup curve, only for agents who can see the door.
- Expected effect: a median agent needs a read plus two friends, or two friends plus a visible queue. That is the S-curve.
- Confidence: medium on direction, low on exact weights. Effort: medium.

**5. Add a delay between deciding and walking.**
- Why: pre-movement times in unannounced evacuation drills were in most cases fitted by lognormal or loglogistic curves, with a rapid early rise and a slower tail ([Forssberg et al.](https://www.springerprofessional.de/en/the-variation-of-pre-movement-time-in-building-evacuation/16926104)). That data is mostly cinemas, some fits were Weibull or gamma, and no parameters were retrieved.
- Stop and start delays in walking are about 0.4-0.5 s ([motion-capture study](https://trid.trb.org/View/2238305)).
- At population level real hear-to-act lag is hours ([Fed SVB review](https://www.federalreserve.gov/publications/2023-april-svb-executive-summary.htm)). At 1,440x, one real hour is 2.5 s.
- Expected effect: no synchronised turn-and-march.
- Confidence: medium on shape, low on numbers. Effort: small.

**6. Verified Pass (insured-like) agents get a higher threshold, not immunity.**
- Why: being uninsured adds 20-30 points to a 3-4% base rate ([Iyer-Puri](https://www.nber.org/papers/w14280)) and 14.7-18 points in a failing US bank ([Martin-Puri-Ufier](https://www.nber.org/papers/w24589.pdf)).
- A simulated SVB gives 81.3% uninsured versus 34.5% insured withdrawals ([Rajan and Ruano](https://arxiv.org/html/2602.15066v1)).
- Insured depositors still ran at 4%, and after the 12 March 2023 guarantee large depositors still ran ([NY Fed](https://www.newyorkfed.org/medialibrary/media/research/staff_reports/sr1104.pdf)).
- Expected effect: pass holders join at roughly 0.4x the rate of others, and a mostly-pass crowd fizzles.
- Confidence: medium. Effort: small.

**7. Reassurance works slowly, and mainly before the tipping point.**
- Why: Bank of East Asia calmed in about a day with a credible statement plus liquidity ([HKMA](https://www.hkma.gov.hk/eng/news-and-media/press-releases/2008/09/20080925-3/)).
- Northern Rock's guarantee came after about 3 days and queues were still there that evening ([NPR](https://www.npr.org/2007/09/17/14478983/british-government-moves-to-ease-bank-crisis)).
- An announcement can reveal trouble and start the queue ([Shin 2009](https://www.bis.org/publ/shin_2009.pdf)).
- Confidence: low on numbers. Effort: medium.

**8. Make it look real: vary everything, and look before moving.**
- Walk speed is about 1.34 m/s, hurrying under 1.5 m/s ([Helbing et al.](https://arxiv.org/abs/cond-mat/0009448)). The 0.26 m/s spread is from a secondary source only.
- Viewers spot cloned looks more easily than cloned motion; colour, orientation and motion variety hide it ([McDonnell et al.](https://research.gold.ac.uk/id/eprint/15203)).
- Heads should turn toward the queue for about 2 s before an agent moves, and only near it ([Gallup et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC3358867)).
- Door arching only appears above 1.5 m/s with pushing, so it is a staging choice, not something bank queues are shown to do.
- Confidence: medium. Effort: medium.

## 3. What the best existing simulations do

- **[Rajan and Ruano 2026](https://arxiv.org/html/2602.15066v1)** is the closest match: 50 depositors per bank, rounds of about 4 hours, and a one-round delay between hearing and acting.
  - Each agent draws its own weights on fundamentals and on social information, both uniform 0.3-0.7.
  - The tipping point is set by one coupling strength, and above it the cascade completes in 5-6 rounds.
  - Copy this: one global coupling dial, and per-agent random weights.
- **LLM market-panic sims** ([Trading Agents or Market Crashers](https://arxiv.org/abs/2609.19705), [OASIS](https://arxiv.org/html/2411.11581v3), [TwinMarket](https://arxiv.org/html/2502.01506v1)) inject news to everyone at once. That is the flaw RUN has today, so do not copy their exposure model.
- **[Fake News, Real Crashes](https://arxiv.org/abs/2610.26438)** shows credibility cues (named source, BREAKING tag) decide whether a fake story lands. That supports a per-agent credibility multiplier on the read.
- **[He and Manela](https://www.nber.org/papers/W18513)** has depositors with weaker signals wait, then run gradually. Only the qualitative finding was retrieved.
- **[Helbing-Farkas-Vicsek](https://arxiv.org/abs/cond-mat/0009448)** moves a crowd from calm to panic with one herding weight, and a mix beats either extreme.
- **[Left 4 Dead's director](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf)** paces in build-up, peak and relax, not a straight ramp. No timings were found.

## 4. Where the evidence disagrees, and what we do not know

- **Social media at SVB is contested.** The [Fed's 2023 review](https://www.federalreserve.gov/publications/files/svb-review-20230428.pdf) says the run was "fueled by social media". A [2026 review cited by Bowman](https://www.federalreserve.gov/newsevents/speech/bowman20260918b.htm) says social media neither triggered nor sped it up, with 96% of chatter coming after failure was inevitable. The common ground is a small, dense founder and VC network using private chats, email and calls ([Fortune](https://fortune.com/2023/03/30/how-did-silicon-valley-bank-fail-whatsapp-chats-messages-twitter/)).
- **No hour-by-hour SVB curve exists in what we found.** The "$42B in 10 hours" line is press arithmetic; the Fed says "over $40 billion on March 9".
- **No study measures direct versus second-hand shares for a financial rumor.** We only have Kennedy and bin Laden.
- **Real contagion is usually weak.** Per-contact transmission averaged 3-5% in [Iyer-Puri](https://www.nber.org/papers/w14280). Our weights are deliberately set to the SVB-like extreme.
- **Nobody has measured how much one more person in a queue raises joining.** The Gallup curve measures gaze-copying, not queue-joining.
- **Relationship depth flips sign.** Loan holders stayed in a low-risk shock and ran more when solvency risk was real ([Iyer-Puri-Ryan](https://rajkamaliyer.github.io/Tale.pdf)).
- **The 25% tipping point is from a naming game in small groups, not banks** ([Centola 2018](https://www.scientificamerican.com/article/the-25-revolution-how-big-does-a-minority-have-to-be-to-reshape-society/)). Do not present it as a bank fact.
- **No fitted delay parameters.** The lognormal medians and sigmas below are ours. Evacuation drills are also not rumor reactions.
- **Not found:** central-bank bank-run models with published parameters, game crowd-system internals, queue spacing at a bank door.

## 5. Cheap experiments

1. **Headless sweep.** Run the rule loop without rendering, 200 random seeds per setting. Log seconds to 10%, 50% and 90% queued and to bank death. Pass: median death at 45-60 s, 10% point at 12-18 s, 50% point at 30-38 s.
2. **Coupling dial.** Multiply friend and queue weights by 0.6 to 1.4 in steps of 0.1. You should see a sharp flip from "fizzles" to "fails". Park the undefended bank just above the flip.
3. **Instigator test.** Remove the 2-3 seeds. The run should mostly fail to start. If it still runs, the direct read is too strong.
4. **Channel ablation.** Turn off friends, then the queue. Each should slow or stop the cascade. If neither matters, the headline is still doing the work.
5. **Pass test.** Set 0%, 50% and 100% of agents to Verified Pass. Check pass holders queue at about 0.4x the rate, and that the 100% case ends with only a minority running.
6. **Blind viewing.** Show the old and new 60 s clips to five people and ask "when did it tip?". Answers should cluster near 30-35 s for the new clip.

## 6. Parameter table for RUN

Time scale is our choice: 60 s of screen is about one real day (1,440x), so 1 s is about 24 min and 1 tick about 6 min. Under "Basis", "Measured" means a real-world number and "Scaled" means our choice.

| Parameter | Value for the sim | Basis | Source | Confidence |
|---|---|---|---|---|
| Direct-exposure share | 40% read the headline; 45% can only hear second-hand; 15% unreachable | Measured: 50-59% learn from media, 41-50% from a person; 28% never get news on social. Scaled: 40%, lowered for a less salient story | [Greenberg](https://aphelis.net/wp-content/uploads/2011/06/Greenberg_1964_Kennedy_Assassination.pdf), [Talarico](https://sites.lafayette.edu/talaricj/files/2017/06/TalaricoKrahaSelfBoals2017-preprint.pdf), [Pew](https://www.pewresearch.org/journalism/fact-sheet/social-media-and-news-fact-sheet/) | Medium |
| Exposure-time distribution | Lognormal, median 6 s (24 ticks), sigma 0.9, capped at 45 s; about 10% by 2 s, 90% by 19 s | Measured: right-skewed reach, front-loaded S-curve with long tail. Scaled: median and sigma | [Pfeffer](https://arxiv.org/abs/2302.09654), [Greenberg](https://aphelis.net/wp-content/uploads/2011/06/Greenberg_1964_Kennedy_Assassination.pdf) | Medium shape, low numbers |
| Fear from one direct read | +0.25 times a per-agent credibility of 0.6-1.2 (was +0.48) | Scaled. Supported by small share who run on news alone | [Iyer-Puri](https://www.nber.org/papers/w14280), [Fake News, Real Crashes](https://arxiv.org/abs/2610.26438) | Low |
| Self-rising fear | Remove. Fear decays 0.004 per tick with no new input | Scaled. Supported by accumulate-and-decay models | [Dodds-Watts](https://arxiv.org/abs/cond-mat/0403699) | High on removal, low on rate |
| Queue threshold per agent | Normal, mean 0.70, SD 0.12, clipped 0.45-0.95. Worried at half the agent's own threshold | Measured: spread decides the outcome; SD 0.05-0.1 tested in models. Scaled: values | [Granovetter](https://sociology.stanford.edu/publications/threshold-models-collective-behavior), [Watts](https://pmc.ncbi.nlm.nih.gov/articles/PMC122850/) | Medium |
| Early runners | 2-3 agents (5-7%) with threshold 0.30, all direct readers, placed in the hub cluster | Measured: 3-5% run in typical runs; insiders first. Scaled: count | [Iyer-Puri](https://www.nber.org/papers/w14280), [Iyer-Puri-Ryan](https://rajkamaliyer.github.io/Tale.pdf) | Medium |
| Friend network | Mean 3.5 friends, clustered in triangles, plus 3-4 hubs with 6-8 friends | Measured: cascade window near 1 to 1/threshold; clustering helps. Scaled: hub sizes | [Watts](https://pmc.ncbi.nlm.nih.gov/articles/PMC122850/), [Centola](https://pubmed.ncbi.nlm.nih.gov/20813952), [Rajan-Ruano](https://arxiv.org/html/2602.15066v1) | Medium |
| Friend contagion weight | Queueing friend: +0.20 once per friend (0.8 of a read). Worried friend who tells you: +0.10 (0.4 of a read). Message delay lognormal, median 3 s, sigma 0.7 | Measured: 3x hazard if a contact ran; 3-5% mean transmission, up to 21-52%. Scaled: weights, set to the SVB-like extreme | [Iyer-Puri-Ryan](https://rajkamaliyer.github.io/Tale.pdf), [Iyer-Puri](https://www.nber.org/papers/w14280) | Low |
| Visible-queue weight | Fear term = 0.30 × q^1.38 / (7^1.38 + q^1.38), q = people in line; only for agents with sight of the door. Gives 0.07 at 3, 0.15 at 7, 0.22 at 15 | Measured: curve shape, half-max 7, exponent 1.38, local only (gaze-copying). Scaled: 0.30 ceiling and mapping to fear | [Gallup](https://pmc.ncbi.nlm.nih.gov/articles/PMC3358867), [Kiss](https://ideas.repec.org/a/eee/jeborg/v101y2014icp87-99.html) | Medium shape, low weight |
| Global coupling dial | One multiplier on friend and queue weights, start at 1.0, tune by sweep | Measured in a sim: tipping set by coupling strength | [Rajan-Ruano](https://arxiv.org/html/2602.15066v1) | Medium |
| Decision-to-action delay | Lognormal, median 2.5 s (10 ticks), sigma 0.6, clipped 0.5-10 s; then a 2 s look toward the queue and a 0.4-0.5 s start-up | Measured: skewed pre-movement shape; 0.39-0.58 s start and stop delays; hours at population level. Scaled: median and sigma | [Forssberg](https://www.springerprofessional.de/en/the-variation-of-pre-movement-time-in-building-evacuation/16926104), [TRID study](https://trid.trb.org/View/2238305), [Fed](https://www.federalreserve.gov/publications/2023-april-svb-executive-summary.htm) | Medium shape, low numbers |
| Verified Pass / insured | Threshold +0.20 (cap 0.98); tune so pass holders queue at about 0.4x the rate of others; never zero | Measured: +15 to +30 points for uninsured; insured still ran at 4%. Sim: 81.3% vs 34.5% | [Iyer-Puri](https://www.nber.org/papers/w14280), [Martin-Puri-Ufier](https://www.nber.org/papers/w24589.pdf), [Rajan-Ruano](https://arxiv.org/html/2602.15066v1) | Medium |
| Official reassurance | Reaches agents through the same staggered exposure; halves new fear bumps and triples decay; about 30% as effective once over 25% are queueing; +0.05 fear for agents who had not heard anything | Measured: works in about a day when credible and early; weak when late; can backfire. Scaled: all numbers | [HKMA](https://www.hkma.gov.hk/eng/news-and-media/press-releases/2008/09/20080925-3/), [Shin](https://www.bis.org/publ/shin_2009.pdf), [NY Fed](https://www.newyorkfed.org/medialibrary/media/research/staff_reports/sr1104.pdf) | Low |
| Walk speed | Per agent 1.34 m/s with spread 0.26; hurry up to 1.5 m/s once decided | Measured: 1.34 mean, under 1.5 nervous. Spread from a secondary source | [Helbing et al.](https://arxiv.org/abs/cond-mat/0009448) | Medium |
| S-curve timing | Share of crowd decided to run: about 12% at 15 s, 39% at 32 s (tipping, queue of about 7-10), 61% at 45 s, 76% at 60 s; about 15-20% never queue | Measured: imitation-to-innovation ratio about 13; about 20% never hear a rumor. Scaled: peak at 32 s and the 85% ceiling | [Bass](https://en.wikipedia.org/wiki/Bass_diffusion_model), [Maki-Thompson](https://arxiv.org/abs/2002.06821) | Medium shape, low timing |
| Bank death | 45-60 s; set reserves so it dies when about 25-35% of deposits are out and most others are queued | Measured: SVB 25% out on day one, about 85% out or queued; 35% seizure threshold in a sim. Scaled: screen time | [St. Louis Fed](https://www.stlouisfed.org/on-the-economy/2023/may/understanding-the-speed-and-size-of-bank-runs-in-historical-comparison), [Rajan-Ruano](https://arxiv.org/html/2602.15066v1) | Medium |