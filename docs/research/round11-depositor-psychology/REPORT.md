# How one depositor's mind goes from "heard it" to "at the counter": research report and agent state machine

**Read this first.** Of all the claims in the research dossier, only two went through fact-checking: one was supported and one was overstated, and I softened that one. The rest are unchecked, and many were read only as abstracts or search summaries. Every number below is tagged **[M]** (measured in a study or real event) or **[C]** (our modelling choice). Nothing outside the dossier was added.

---

## 1. The answer

- **People do not panic; they stall, check, then copy.** The measured sequence is hear, understand, believe, personalise ("this means me"), decide, act. Uncertainty adds a loop of checking with other people ([Mileti & Peek 2000](https://hazards.colorado.edu/uploads/publications/57_2000_Mileti_Peek.pdf), [Lindell & Perry 2012](https://econpapers.repec.org/RePEc:wly:riskan:v:32:y:2012:i:4:p:616-632)).
- **Delays are lopsided.** Most people move fairly soon and a long tail waits a long time. Most people never act at all: about 4% fully ran in one Indian bank's run week, about 23% withdrew at UBS in 2007-09, and about 20% of US account holders moved money after SVB.
- **Other people's visible actions are the main trigger, and one calm voice counts for a lot.** The effect of others flattens out quickly; it is not a tipping point. In lab bank runs, seeing withdrawals raised withdrawal from about 31% to 55-67%. Hearing two people say "I'm staying" cut it to about 13%.
- **Who runs first is about exposure and ties, not nerves.** Uninsured balance, a young account and heavy recent activity predict running. Financial literacy and gender did not in the data found, and no depositor-level data on trait anxiety was found.
- **Reassurance only partly works.** Belief never returns to the pre-rumour level, and delay weakens a correction. No study measured second-wave panic after a false reassurance, so that rule is ours.

---

## 2. Ranked recommendations

### 1. Build the agent around the six-step chain, with a checking loop
- **What:** stages `unaware → heard → checking → alarmed → decided → acting`, plus `reassured` and `relapsed`. Checking repeats until the agent has enough confirmations.
- **Why:** this is the standard warning-response model. Ambiguity creates a repeat cycle of "decide, then seek more information". People confirm with friends and relatives, and confirming makes them more likely to take the warning personally ([National Academies 2018](https://www.nationalacademies.org/read/24935/chapter/3), [PADM summary](https://workforce.libretexts.org/Bookshelves/Safety_and_Emergency_Management/Fundamentals_of_Emergency_Management/4%3A_Risk_Perception_and_Communication/4.3%3A_The_Protective_Action_Decision_Model)).
- **Caveat:** few people follow every step in order, and no per-stage timings were found, only totals.
- **Expected effect:** the street shows a visible "everyone is on their phone asking" phase before any queue forms. That matches SVB founder accounts ([Fortune](https://fortune.com/2023/03/30/how-did-silicon-valley-bank-fail-whatsapp-chats-messages-twitter/)).
- **Confidence:** high on the shape, low on per-stage numbers. **Effort:** small.

### 2. Draw every delay from a right-skewed (lognormal) distribution
- **What:** each transition gets a lognormal delay with its own median and a wide spread.
- **Why:** 40 unannounced evacuation drills (2,486 data points) fit lognormal or log-logistic best ([Forssberg et al. 2019](https://link.springer.com/article/10.1007/s10694-019-00881-1)). Real evacuation simulators take the delay as a user-supplied distribution in the same way ([NIST TN 1664](https://www.nist.gov/document/tn1664pdf)).
- **Do not make checking the only source of delay.** In a real 32-storey office fire, waiting added 1.56 minutes per action, helping 1.16 and preparing 0.59. Information-seeking added only 0.24 minutes and was not significant ([NIST TN 1664](https://www.nist.gov/document/tn1664pdf)).
- **Expected effect:** a few early movers, a main bulge and stragglers, instead of everyone moving at once.
- **Confidence:** high on shape, low on parameters (the fitted values were not retrievable). **Effort:** small.

### 3. Make social proof a flattening curve with a short range, and let dissent work
- **What:** the chance of acting rises with the number of visible withdrawers but flattens. Only agents within about 2 metres count for sight. One "I'm staying" from a trusted contact pulls the chance down hard.
- **Why:**
  - Lab bank runs: withdrawal was about 31% with nothing observed, 55% after one withdrawal, 67% after two, 28% after one "I'm staying" and 13% after two ([Kinateder, Kiss, Pinter 2020](https://rd.springer.com/content/pdf/10.1007/s10683-020-09646-y.pdf)).
  - Street copying: about 27% copied overall, with a ceiling near 66%, half of that reached at about 7 people, and most of the effect within 2 metres ([Gallup et al. 2012](https://pmc.ncbi.nlm.nih.gov/articles/PMC3358867)).
  - Conformity: one opponent barely moves people, 2-3 move them a lot, more adds nothing, and one ally nearly removes the effect ([Asch summary](https://en.wikipedia.org/wiki/Asch_conformity_experiments), [Franzen & Mader 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10686423/)).
  - Cascades are fragile: people go against their own information only when the odds against it are about 2 to 1 ([Weizsacker 2010](https://ideas.repec.org/p/ehl/lserod/4945.html)).
- **Expected effect:** queues grow in clumps near other queues, and a calm cluster can stay calm.
- **Confidence:** medium. **Effort:** medium.

### 4. No stampede: agents queue, wait and stay orderly, and most never act
- **Why:** over 50 years of evidence says emergency crowds are structured and cooperative ([Drury et al. 2013](https://www.csap.cam.ac.uk/media/uploads/files/1/10.1111-jasp.12176-disaster-myths-as-published-early-view.pdf)). Under-reaction is the more common failure. Yes Bank and Northern Rock reports show queuing, not rioting ([Business Standard](https://www.business-standard.com/article/pti-stories/yes-bank-customers-scramble-for-cash-withdrawal-at-branches-most-atms-run-dry-120030700689_1.html), [HuffPost](https://huffingtonpost.co.uk/amp/entry/five-years-on-from-the-no_n_1881606)).
- **Share who act:**
  - About 4% liquidated in the run week ([Iyer, Puri, Ryan 2016](https://bfi.uchicago.edu/wp-content/uploads/2016-11.pdf)).
  - About 23% withdrew in the UBS survey sample ([Bank Underground](https://bankunderground.co.uk/2017/08/30/who-withdraws-money-from-distressed-banks/)).
  - About 20% moved money after SVB ([Morning Consult](https://intel.morningconsult.com/mc-content/instant-intel/silicon-valley-bank-collapse-consumer-trust)).
- **Expected effect:** a believable demo where roughly a fifth to a quarter of agents end up withdrawing unless the shock is severe.
- **Confidence:** high. **Effort:** small.

### 5. Reassurance removes only part of the fear, and timing and messenger decide how much
- **Why:**
  - Corrections never fully erase the effect. They work worse when the rumour came from a credible source, was repeated first, or the correction came late ([Walter & Tukachinsky 2020](https://digitalcommons.chapman.edu/comm_articles/61)).
  - A bare "this is false" barely works; a detailed message does better ([Chan et al. 2017](https://www.psychologicalscience.org/news/releases/counterarguments-are-critical-to-debunking-misinformation.html)).
  - Denials with strong arguments and a calming tone got "some support" ([Bordia et al. 2005](https://researchportalplus.anu.edu.au/en/publications/rumors-denials-as-persuasive-messages-effects-of-personal-relevan/)).
  - Full deposit cover prevents lab runs, 75% cover does not, and 25% makes them worse ([Madies 2006](https://econpapers.repec.org/RePEc:hal:journl:halshs-00095420)).
  - Northern Rock queues shortened only after the government guarantee, and many people still withdrew ([Irish Times](https://www.irishtimes.com/news/when-the-cash-and-the-trust-ran-out-1.964812)).
  - At SVB the CEO's "ample liquidity" call leaked within 30 minutes and fed the run ([Pragmatic Engineer](https://newsletter.pragmaticengineer.com/i/108199307/friday-downfall-of-svb)).
- **A denial making things worse should be rare.** The "backfire effect" did not replicate ([Wood & Porter 2019](https://www.doi.org/10.1007/s11109-018-9443-y)). Northern Rock looks like backfire, but it was the content of the message (emergency support revealed trouble), not psychology ([Shin 2009](https://ideas.repec.org/a/aea/jecper/v23y2009i1p101-19.html)).
- **Expected effect:** an early, detailed, guarantee-style message stops most of the run. A late bare denial barely dents it.
- **Confidence:** medium on direction, low on sizes. **Effort:** medium.

### 6. Define personality types by exposure and relationship, not by "anxious vs calm"
- **Why:**
  - Depositors above the insurance limit were 21 percentage points more likely to run.
  - Each extra year of account age cut running by about 0.72 points on a 4% base.
  - Active transactors ran more.
  - Loan holders and staff ran less in a mild shock but more in a severe one, at +4.7 points ([Iyer, Puri, Ryan 2016](https://bfi.uchicago.edu/wp-content/uploads/2016-11.pdf)).
  - Single-account clients withdrew far less ([Bank Underground](https://bankunderground.co.uk/2017/08/30/who-withdraws-money-from-distressed-banks/)).
  - People who lived through a banking crisis are about 11 points less likely to use banks later ([Osili & Paulson 2014](https://econpapers.repec.org/RePEc:eee:jfinec:v:111:y:2014:i:3:p:646-660)).
- **Expected effect:** you can explain each agent's behaviour in one honest sentence ("she has more than the insured limit and opened the account last year").
- **Confidence:** medium-high on the ranking, low on shares (no source gives population shares). **Effort:** small.

### 7. Fear fades quickly unless something re-triggers it, and mood contagion is a weak nudge
- **Why:** fear is among the shortest emotions. It lasts longer when the event matters more, starts stronger, or the trigger reappears ([Verduyn & Lavrijsen 2015](https://www.eurekalert.org/news-releases/512305), [Verduyn et al. 2009](https://www.typeset.io/pdf/predicting-the-duration-of-emotional-experience-two-1mobyrkhnx.pdf)). The Facebook contagion effect was tiny, at about 0.1% shifts in word use ([Kramer et al. 2014](https://pubmed.ncbi.nlm.nih.gov/24889601/)).
- **What:** a fear value that decays on its own and resets on every new exposure. Fear raises perceived risk ([Fischhoff et al. 2005](https://par.nsf.gov/biblio/10088184)); induced fear raised lab withdrawals ([Dijk 2017](https://ideas.repec.org/a/eee/jeborg/v144y2017icp87-96.html)).
- **Confidence:** medium on direction; no decay constant was found. **Effort:** small.

### 8. In the "decide" rule, weight losses about twice as much as gains
- **Why:** the average loss-aversion estimate across 607 studies is about 1.96, not the famous 2.25 ([Brown et al. 2024](https://www.aeaweb.org/doi/10.1257/jel.20221698)). Emotional outcomes make people overweight small chances of loss ([Rottenstreich & Hsee 2001](https://www.psychologicalscience.org/journals/psychological-science/1467-9280.00334/)).
- **The agent's reasoning:** "small chance I lose everything versus a certain small hassle" tips toward withdrawing. One SVB founder chat put it as "Only upside. No downside."
- **Weak spot:** "first come, first served makes running rational" rests on background knowledge in this run, not a primary source that was read.
- **Confidence:** medium. **Effort:** small.

---

## 3. What the best existing models and real cases actually do

**Evacuation simulators**
- They do not compute hesitation. The user supplies a delay distribution ([NIST TN 1664](https://www.nist.gov/document/tn1664pdf)).
- LEGION offers preset pre-movement distributions from a British standard, with a custom override ([LEGION docs](https://DOCS.BENTLEY.COM/LiveContent/web/LEGION%20Model%20Builder%20Help-v4/en/GUID-F4E28EC6-A7CC-4CDE-B75E-0C8DD90D8CE6.html)).
- Aamks uses a lognormal delay outside the fire room and a uniform one inside it ([Aamks paper](https://arxiv.org/pdf/1711.09229)).

**Lab bank-run experiments**
- They put 3 or more depositors in a line, let later ones see earlier choices, and pay real money.
- Runs are rare when withdrawal demand is known and frequent when it is random ([Garratt & Keister 2009](https://econpapers.repec.org/RePEc:eee:jeborg:v:71:y:2009:i:2:p:300-317)).
- Opening withdrawal rates sit near 40% whatever the group size ([Belotti et al. 2024](https://iris.uniroma1.it/bitstream/11573/1728735/1/Belotti_Coordination_2024.pdf)).

**SVB, March 2023 (networked, mostly uninsured)**
- People heard through private chats and friend calls, not public media. One founder woke to 265 messages ([Fortune](https://fortune.com/2023/03/30/how-did-silicon-valley-bank-fail-whatsapp-chats-messages-twitter/)).
- One founder's day: chat at 10:00, cancelled his meeting at 10:50, requested wires at 12:30, cleared at 12:38 ([Pragmatic Engineer](https://newsletter.pragmaticengineer.com/i/108199307/friday-downfall-of-svb)).
- Over $40B left on day one, about 24% of deposits. The Fed's "85%" adds outflows that were only expected for day two ([Fed review](https://www.federalreserve.gov/publications/files/svb-review-20230428.pdf)).
- The fact-check softened one claim. The speed is supported. Blaming instant digital withdrawal alone is not; the Fed says the combination "may have" changed run speed.
- SVB says nothing about ordinary retail depositors (checked, supported).

**Northern Rock, 2007 (retail, branches)**
- The news broke in the evening and queues formed the next morning, roughly 12-14 hours later.
- About 5% of deposits left on day one and about £2B by Monday. The queues were gone the day after the government guarantee ([Wikipedia](https://en.wikipedia.org/wiki/Nationalisation_of_Northern_Rock)).
- A reader recollection says people joined a queue when they saw one (weak source).

**Metro Bank, 2019**
- A false WhatsApp rumour produced Saturday queues. The bank said its denial reassured the vast majority, but no customer-side evidence was found ([Wolf Street](https://wolfstreet.com/2019/05/13/after-shares-collapse-mini-bank-run-begins-as-uk-lender-counts-cost-of-broken-trust/)).

**Slow runs**
- Wachovia lost about $10B over 8 days and WaMu about $19B over 16 days; both are estimates ([Fed review](https://www.federalreserve.gov/publications/files/svb-review-20230428.pdf)).
- First Republic's run took weeks ([Wikipedia](https://en.wikipedia.org/wiki/First_Republic_Bank)).

---

## 4. Where the evidence disagrees, and what we do not know

**Famous findings that shrank, failed or are disputed**

| Finding | Status |
|---|---|
| Milgram 1969 crowd-gaze (about 80-90% copy with 5 people) | Shrank a lot. The 2012 street replication found about 27% overall, a ceiling near 66% and half-max near 7 people ([Gallup 2012](https://pmc.ncbi.nlm.nih.gov/articles/PMC3358867)). Milgram's per-size numbers are inconsistent across secondary sources. |
| Backfire effect (a correction increases belief) | Failed to replicate across 5 experiments and over 10,100 people ([Wood & Porter 2019](https://www.doi.org/10.1007/s11109-018-9443-y), [Swire-Thompson 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7462781)). Model it as a rare tail. |
| Asch conformity | Replicates at about 33% of trials ([Franzen & Mader 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10686423/)). The textbook "75% conform" means "at least once in 12 trials"; most answers defy the group. |
| Bystander effect (10% vs 75% in the smoke room) | Real in ambiguous settings, weaker or reversed in clear danger. CCTV shows someone helps in about 90% of real conflicts ([summary](https://en.wikipedia.org/wiki/Bystander_effect)). |
| Information cascades (rigid herding) | Over-predicted. In long lab sequences a cascade formed and held in under 7% ([Goeree et al.](https://economics.sas.upenn.edu/sites/default/files/filevault/u4/cascade_exp_041604.wpversion.pdf)). |
| Loss aversion of 2.25 | Average is about 1.96, and some argue it is not general at all ([Gal & Rucker 2018](https://papers.ssrn.com/abstract=3049660)). Prospect theory's patterns replicate in 19 countries ([Ruggeri 2020](https://ora.ox.ac.uk/objects/uuid:9da308a9-010d-4e44-9943-9cbd989e5e01)). |
| Facebook emotional contagion | Tiny effect, a word-count measure that is not felt mood, no informed consent, and an editorial expression of concern ([PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC4066473)). |
| Power-posing style priming | Failed to replicate. Do not lean on any single priming effect size. |
| Cry-wolf effect | Lab yes ([LeClerc & Joslyn 2015](https://ideas.repec.org/a/wly/riskan/v35y2015i3p385-395.html)); field mixed, and one study found the opposite ([Lim et al. 2019](https://start.umd.edu/publication/cry-wolf-effect-evaluating-impact-false-alarms-public-responses-tornado-alerts)). |
| "Mass panic" | A myth. People endorse it in surveys while also saying crowds cooperate. |
| 25% committed-minority tipping point (Centola 2018) | A coordination-game result with no replication found. Do not use it as a panic threshold. |
| "People check with 3-5 others before acting" | Not found in any accessible source. Treat it as folklore until sourced. |
| "Normalcy bias" as a named effect | No primary source found. Use it only as shorthand for slow believing. |

**Live disagreements that affect the rules**
- **Does checking cause delay?** One World Trade Center study says yes. The office-fire study says waiting and preparing matter more.
- **Does seeing others help or hurt?** Theory says visibility should prevent runs. The lab shows seeing a withdrawal increases them ([Kiss et al. 2014](https://econpapers.repec.org/RePEc:eee:jeborg:v:101:y:2014:i:c:p:87-99)).
- **Loans and staff:** protective in a mild shock, the reverse in a severe one.
- **Knowledge:** assumed to calm people, but newspaper readers and people who knew their deposit rate ran more.
- **Extreme anxiety:** at very high anxiety people pass rumours on whether or not they believe them (secondary sources only), so a correction may not reach the most frightened agents.
- **Detailed corrections:** they debunk more but also leave more of the original belief behind.
- **One odd lab cell:** after three observed withdrawals, 77% kept their money in. It is unexplained; do not extrapolate past two.

**What we still do not know (all [C] in the model)**
- Timing of each stage separately.
- How many contacts a person checks.
- Any ranking of whom people believe about money (friend vs bank vs anonymous account). Only a stated-trust survey was found ("someone like me" 74%, [Edelman 2024](https://www.edelman.com/sites/g/files/aatuss191/files/2024-02/2024%20Edelman%20Trust%20Barometer%20Global%20Report_FINAL.pdf)).
- Size of relief after reassurance, and any measurement of second-wave panic.
- A fear decay constant.
- Trait anxiety or age effects on run timing.
- Decision-to-action delay by channel (app vs branch).
- Minutes from first post to withdrawal on any social channel.
- Population shares of depositor types.

---

## 5. Cheap experiments with our own sim

Run each as a batch of at least 50 seeded runs and log every agent's stage changes with timestamps.

1. **Share-who-act check.** Default settings, no reassurance. Pass if 15-30% of agents withdraw (real anchors: 20% and 23%). A mild-shock preset should land near 4-10%.
2. **Curve-shape check.** Plot the histogram of hear-to-act times. Pass if it is right-skewed with a long tail. Fail if it is a spike or a bell.
3. **Two presets against real aggregates.** "Networked uninsured" should reach about 25% of deposits out within one simulated day (SVB). "Retail branch" should reach about 5% on day one and about 10% by day two (Northern Rock). The targets are deposit-weighted, so give agents balances.
4. **Social-proof ablation.** Turn off seeing others. If the run barely changes, the social rule is not doing any work.
5. **Dissent test.** Plant 2 calm "I'm staying" agents next to the first queue. Expect a clear drop nearby, matching the lab direction (31% to 13%).
6. **Reassurance timing sweep.** Fire the official message at 10%, 30% and 60% of the way through, in bare and detailed-guarantee versions. Expect early and detailed to beat late and bare, and nobody already withdrawn to come back (only up to 11% of real runners re-deposited, [Iyer & Puri](https://www.fdic.gov/analysis/cfr/working-papers/2008/2008-11.pdf)).
7. **False-reassurance test.** Reassure, then reveal it was false. Compare relapse speed with the first wave. This is our invention, so present it as a "what if", not a finding.
8. **Type-mix sweep.** Double the Exposed Sprinters from 10% to 20%. Expect a much faster, bigger run.
9. **Severity flip.** Switch from mild to severe. Insiders and loan-holders should change from last to first.
10. **Five-person hallway test.** Show five people the fake headline about their own bank. Ask "what do you do in the next 10 minutes?" and count how many say "ask someone" first. It is a cheap check on the checking stage and on the thought lines.

---

## 6. The agent state machine

**Time scale [C]:** real delays are in minutes. For the demo, compress 1 real minute to 1 sim second, so a 2-hour run plays in 2 minutes.

**Every delay** is lognormal around the stated median with a wide spread (shape [M], numbers [C]).

### 6.1 Stages and transitions

| From → To | Trigger | Typical delay or probability | Basis |
|---|---|---|---|
| `unaware → heard` | A message, a neighbour within earshot, or seeing a queue within 2 m | Set by the diffusion layer (other research run). Queue noticing: `0.66 × N / (N + 7)` for N queuers within 2 m | [M] curve and 2 m range from Gallup 2012 (gaze copying). Using it for "notices the queue" is [C]. |
| `heard → heard` (dismiss) | First exposure from a weak source | 50% shrug it off until a second independent exposure | [C], anchored on "There are rumors about everything" (SVB founder) and under-reaction being the common failure |
| `heard → checking` | Not dismissed, or a 2nd exposure arrives | Median 5 min | [C]. Repetition raises belief modestly ([Pennycook et al. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6279465)) [M]. |
| `checking` loop | Ask a contact or look at the street; each check returns "withdrawing", "staying" or "don't know" | About 2 min per check; needs K confirmations (default K = 2, by type 0-4) | K is [C]. Asch: 1 voice does little, 2-3 a lot, more adds nothing [M, line-judging task]. SVB founders checked 1-3 chat groups (anecdote). |
| `checking → alarmed` | K "withdrawing" signals, or a trusted call | Belief multiplier on the type's base rate: saw 1 withdrawal ×1.8, saw 2 ×2.2, heard 1 "staying" ×0.9, heard 2 "staying" ×0.4. Cap at 2 observed. | Ratios computed from Kinateder 2020 (31 / 55 / 67 / 28 / 13%) [M lab]. Applying them as multipliers is [C]. |
| `checking → unaware-ish` (stand down) | 2 "staying" signals and no queue in sight, or fear decays to zero | Fear half-life 20 min, reset by any new exposure | Decay and reset direction [M] (Verduyn). The half-life is [C]. |
| `alarmed → decided` | "It's my money at risk" check: perceived loss × 2 beats hassle cost | Sprinters: near-certain. Insured long-tenure: rare. Median 3 min. | Loss weight about 2 [M]. Uninsured +21 points, tenure -0.72 points per year [M]. The rule form is [C]. |
| `decided → acting` | Finish 1-3 preparation steps (tell spouse, find card, cancel a meeting) | 0.6 min per prep step, 1.6 min per "wait and see" step. Over 90% do at least one prep step, 65% at least one wait. | [M] from an office-fire study ([NIST TN 1664](https://www.nist.gov/document/tn1664pdf)). Transfer to banking is [C]. One SVB founder took 100 min from deciding to wiring (anecdote). |
| `acting → withdrawn` (terminal) | App: near-instant unless the system is down. Branch: walk, join the queue, get served in order. | Queue is orderly, no pushing. Withdrawn agents almost never return. | Orderly [M]. Channel delays [C] (no data). Only up to 11% re-deposit [M]. |
| `checking / alarmed / decided → reassured` | Official message arrives | Calmed: bare denial 20%, detailed calming message from a trusted source 50%, full guarantee 75%. Halve each if the message arrives after the agent has seen a queue. Insured agents +15 points. | Ordering [M] (Chan, Bordia, Madies, Walter & Tukachinsky, Northern Rock). All percentages [C]. |
| `acting → reassured` | Same message while in the queue | Half the rates above; many stay in line | [C], anchored on Northern Rock ("many still withdrew") |
| Reassurance read as alarm | Message reveals trouble (for example "emergency support") | Treat it as a new alarming exposure, not a calming one. Pure psychological backfire: 2%. | Northern Rock and SVB cases [M anecdotal]. Backfire is rare [M]. The 2% is [C]. |
| `reassured → relapsed` | Reassurance shown false, a 2nd alarm, or the queue keeps growing for 10+ min | Residual belief stays at 30% of peak. On relapse: skip checking (K = 0), halve all delays, go straight to `decided`. | Residual belief exists [M]; the 30% is [C]. The whole relapse rule is [C]: no study measured it, and cry-wolf evidence is mixed. |
| `relapsed → acting → withdrawn` | As above, faster | A second reassurance works at half strength | [C] |

**Global rules**
- Fear spreads only as a small nudge: +5% to a neighbour's alarm chance per fearful agent within 2 m [C]. Contagion is real but small [M].
- Never animate a stampede. Agents walk, queue, talk and help [M].
- Severity switch: in the "severe" preset, Insiders and loan-holders flip from calm to first movers [M].

### 6.2 Personality types

Shares are our modelling choice; no source measures them. The differences between types are anchored on measured effects.

| Type | Share | Of 48 / of 40 | Who they are | Rule differences | Target share who withdraw (no reassurance, moderate shock) [C] | Anchor |
|---|---|---|---|---|---|---|
| **Exposed Sprinter** | 10% | 5 / 4 | Balance above the insured limit, newish account, uses the app daily | K = 1, never dismisses, delays ×0.5, acts by app | 80% | Uninsured +21 points; active transactors run more; only 1-6.6% were above the limit in the Indian bank [M] |
| **Networked Checker** | 25% | 12 / 10 | Mid balance, lives in group chats, copies peers | K = 2, checks most, strongest response to seeing others, a calm friend works well | 30% | Peer-withdrawal hazard, SVB chat accounts, lab observability [M] |
| **Loyal Waiter** | 30% | 14 / 12 | Old account, one bank, often older, trusts branch staff | K = 3-4, dismisses the first exposure, delays ×2, goes to the branch, reassurance +15 points | 5% | Tenure -0.72 points per year; single-account clients withdraw less [M] |
| **Burned Veteran** | 10% | 5 / 4 | Lived through a bank failure before | K = 0-1, low trust in official messages (reassurance ×0.5), relapses easily | 50% | 11 points less bank use after a crisis, larger for older people [M]. Applying it to run timing is an extrapolation [C]. |
| **Insured Shrugger** | 20% | 10 / 8 | Small insured balance, knows it is covered, or does not care | Usually stops at `heard`; needs a queue of 7+ in view to even check | 0-2% | Most people never move; full insurance prevents lab runs [M] |
| **Insider** | 5% | 2 / 2 | Staff, loan-holder, or someone who "knows someone" | Mild shock: calm, and tells others "I'm staying". Severe shock: first out, K = 0. | 10% mild, 80% severe | Loan-holders -1.2 points mild, +4.7 severe; staff similar [M] |

- Blended target: about 22% withdraw in a moderate shock, matching the 20-23% anchors.
- Not used as type drivers, on purpose: gender (men and women started lab runs equally), financial literacy (not significant at UBS) and trait anxiety (no depositor data found). If you want a "nervous" look, add it as flavour, not as a rule.

### 6.3 First-person thought lines

All lines are written for the sim and tied to a finding. Lines marked * are real quotes from SVB depositors or chats ([Fortune](https://fortune.com/2023/03/30/how-did-silicon-valley-bank-fail-whatsapp-chats-messages-twitter/), [Pragmatic Engineer](https://newsletter.pragmaticengineer.com/i/108199307/friday-downfall-of-svb)).

**unaware**
1. "Rent goes out Friday. Fine."
2. "I should move some money into savings one day."
3. "Same bank for years. Never thought about it."
4. "Coffee, then the post office."
5. "My phone keeps buzzing. Later."
6. "Is that a queue? Probably a new account offer."
7. "The bank's the one thing I don't worry about."
8. "Why is everyone looking at their phones?"

**heard**
1. "There are rumors about everything." *
2. "Some account with no name posted it. Probably nothing."
3. "Wait, which bank? Mine?"
4. "If it were real it would be on the news."
5. "That's the second time I've seen this today."
6. "It's a big bank. Banks like that don't just fail."
7. "I'll sort it out tomorrow if it's still a thing."
8. "Okay, that one came from someone I actually know."
9. "I don't want to be the idiot who fell for a fake headline."

**checking**
1. "Has anyone else seen this? Is it true?"
2. "Let me call my sister. She'll know."
3. "What are you doing? Are you taking yours out?"
4. "The group chat has 200 new messages."
5. "One person says run, one says relax. Great."
6. "I'll look at the branch. If there's no queue, it's fine."
7. "The bank's app still works. That's something."
8. "Nobody official has said anything. Why not?"
9. "He says he's staying put. Okay. Maybe I'm overreacting."
10. "Three people I trust have now said the same thing."

**alarmed**
1. "This is my money. This is actually about me."
2. "I have more in there than the insured amount."
3. "If I'm wrong, I lose an hour. If I'm right and wait, I lose everything."
4. "It's probably fine. But 'probably' isn't good enough for my savings."
5. "They pay out in order. I don't want to be last."
6. "My stomach just dropped."
7. "Everyone I asked is moving theirs."
8. "I simply can't risk it."
9. "I'm insured up to the limit. So how much do I really stand to lose?"

**decided**
1. "Only upside. No downside." *
2. "Right. I'm taking it out."
3. "Cancel the meeting. This first."
4. "Where's my card? Where's my ID?"
5. "I'll text my partner so they move theirs too."
6. "App first. If it's down, I walk to the branch."
7. "Just the amount over the limit. The rest can stay."
8. "I'll feel silly tomorrow. I'd rather feel silly."
9. "Let me tell my mum before I go."

**acting**
1. "The queue's already past the corner."
2. "Everyone's calm. Nobody's pushing. We just all want the same thing."
3. "More people coming every minute."
4. "The app keeps logging me out."
5. "The staff are being kind. They say everyone will be served."
6. "Surreal." *
7. "Should I hold her place while she gets her kid?"
8. "If they close the doors before I get in..."
9. "Transfer sent. Now I wait for it to land."
10. "Done. It's out. I can breathe."

**reassured**
1. "The government says every deposit is covered. Okay."
2. "That was a proper explanation, not just 'it's false'."
3. "The lady at the counter was calm. That helped more than the tweet."
4. "I feel a bit daft now."
5. "I believe them. Mostly."
6. "I'll leave it in. But I'm watching."
7. "If it was nothing, why did it take them so long to say so?"
8. "I'm out of the queue, but I'm not deleting that chat."
9. "My friend stayed and she's fine. I'll stay too."

**relapsed**
1. "They said it was fine. It was not fine."
2. "I'm not asking anyone this time. I'm going."
3. "Fool me once."
4. "The queue's back, and it's longer."
5. "Why would they announce emergency support if nothing was wrong?"
6. "I should have gone the first time."
7. "I don't care what the statement says now."
8. "Last time I waited. Not again."
9. "Everyone who left early got their money. I'm leaving early."