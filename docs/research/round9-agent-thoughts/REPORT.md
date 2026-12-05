# How to show what each agent is thinking: research report for RUN

## 1. The answer

No one has published a tested recipe for showing per-agent reasoning in a live stage demo, so the plan below is assembled from proven pieces and is not a copy of a winning demo. Three sources agree on the pieces:

- **Scene:** a tiny glyph over every character, with full text only for the one you select ([Smallville, Sec 3.1.1](https://ar5iv.labs.arxiv.org/html/2304.03442)).
- **Wording:** a short first-person line plus signed numbers for each reason ([RimWorld thoughts](https://rimworldwiki.com/wiki/Thoughts/Memory_Misc)).
- **Decision:** a threshold over what friends did ([Granovetter-style models](https://pmc.ncbi.nlm.nih.gov/articles/PMC7343878/)).

For RUN, colour all 40 agents by status and pin one hero agent with a large "why" card. The card is at most 2 lines of about 42 characters, built only from the rule that fired. Keep a 3-line feed of recent rule firings as a secondary element.

Label it plainly: "Thoughts are generated from each agent's rules. No LLM." A templated rule trace is faithful by construction, whereas LLM reasoning text often is not ([Turpin et al.](https://arxiv.org/abs/2305.04388v2)). There is no evidence that judges score this disclosure as a strength, so make the live demo the centrepiece and add one honest limitation line.

## 2. Ranked recommendations

### 1. Pinned hero agent with a large "why" card

**What to do.** Pick one agent and keep its card on screen. The card has four parts:

- Name and status.
- One first-person line.
- Two or three signed reasons.
- One decision line showing the number against the threshold.

Limit it to 2 lines of free text at about 42 characters per line. Hold each card 4 to 6 seconds. Switch hero two or three times in the 3 minutes: one who panics early, one who holds because of the Verified Pass, and one who is tipped by friends.

**Why.** A back-row audience can follow one agent but not 40. Single-factor explanations test as too short, so show two or three factors ([Winikoff and Sidorenko, AAMAS 2023](https://www.southampton.ac.uk/~eg/AAMAS2023/pdfs/p2283.pdf), seen in summary only).

**Evidence.**

- RimWorld lists each thought as a short label, a signed integer and a first-person caption. One example is "Ate without table -3", with the caption "I had to eat a meal off the ground. Can't we get a table around here?" ([wiki](https://rimworldwiki.com/wiki/Thoughts/Memory_Misc), a fan wiki and not the developer).
- RimWorld also shows a mood bar chasing a target, with visible break lines at 5, 20 and 35 percent ([wiki](https://rimworldwiki.com/wiki/Mood)). That is a number against a threshold made visible.
- Tynan Sylvester's rule: "Anything in the Game Model that doesn't copy into the Player Model is worthless" ([The Simulation Dream](https://gamedeveloper.com/design/the-simulation-dream)).
- Netflix's English subtitle limits are 42 characters per line, 2 lines, and up to 20 characters per second ([Netflix style guide](https://partnerhelp.netflixstudios.com/hc/en-us/articles/217350977)). A 40-character line therefore needs about 2 seconds of reading. The 4 to 6 second hold is our inference for a moving 3D scene, not a tested number.
- For text size, guidance ranges from an 18 pt floor to 24 pt or more for large rooms ([Microsoft](https://support.microsoft.com/office/tips-for-creating-and-delivering-an-effective-presentation-f43156b0-20d2-4c51-8345-0c337cefb88b), [UF/IFAS](https://edis.ifas.ufl.edu/publication/WC104/pdf)). One rule of thumb puts text height at about 4.4% of screen height ([PPTFAQ](https://www.rdpslides.com/pptfaq/FAQ00125_How_big_should_text_be-_What-s_the_ideal_font_size-.htm), opinion and not a study).
- PostHog advises zooming the UI to 125-150% for the back row ([PostHog](https://posthog.com/newsletter/how-to-demo.md)).

**Expected effect.** Judges see one individual make a decision for a stated, checkable reason. This is the mentor's ask.

**Confidence:** medium. The parts are well documented, but the combination is untested on a stage.
**Effort:** small.

### 2. Colour all 40 by status, with a tiny glyph over each head

**What to do.** Use one colour per status: calm, worried, queued, gone. Optionally add one small icon over the head when the status changes, and let it expire after a few seconds. Do not put sentences over heads.

**Why.** This is the standard way to make a crowd readable at a glance, and it gives the hero card its context.

**Evidence.**

- Smallville shows each agent's action as emojis in a speech bubble over the avatar, with full text only on click ([paper](https://ar5iv.labs.arxiv.org/html/2304.03442)).
- Mesa, a Python agent-modelling framework, colours agents by attribute as its standard pattern ([Mesa docs](https://mesa.readthedocs.io/stable/apis/visualization.html)).
- AI Town's data model gives each activity an optional emoji and an expiry time, so on-map status clears itself. This was seen in a fork, not the official repo ([fork code](https://huggingface.co/spaces/hackathonM/Matou-Garou/blob/9a87bcf3d11b31995352d8f64f72aa2d991b842c/src/components/Player.tsx)).
- Sims players complain when bubbles stack up or seem unrelated to what just happened ([EA forum](https://forums.ea.com/discussions/the-sims-4-general-discussion-en/details-on-thought-bubbles/1192589/replies/1192597), anecdotal). So show one glyph, tied to a real state change.

**Expected effect.** The audience sees the panic spread without reading anything.

**Confidence:** medium-high.
**Effort:** small.

### 3. Click any agent to open the same card

**What to do.** Clicking a character pins it as the hero and shows its full state: fear, status, friends queued out of total, posts read, balance, Verified Pass, and the last rule that fired. Use it in Q&A: "pick any agent."

**Why.** It shows that every agent has real state, not just the three you rehearsed. It is the most common pattern across the tools reviewed.

**Evidence.**

- NetLogo's agent monitor shows all variables for one agent, opened by right-click "inspect" ([NetLogo docs](https://ccl.northwestern.edu/netlogo/6.4.0/docs/interfacetab.html)).
- One copy of AI Town's code has a side panel with name, description, current activity and conversation, opened by clicking an agent ([PlayerDetails.tsx](https://huggingface.co/spaces/awacke1/ai-town/blob/main/patches/PlayerDetails.tsx)). This is a user's copy, not the official repo.
- Alpha Arena's reasoning is reportedly opened by clicking into a model's chat message ([mirror of Nof1 post](https://dyor.pages.dev/blog/TechPost1), seen as a search quote only).
- MiroFish and OASIS offer "chat with any agent" ([MiroFish README](https://raw.githubusercontent.com/666ghj/MiroFish/main/README.md), [OASIS agent code](https://raw.githubusercontent.com/camel-ai/oasis/main/oasis/social_agent/agent.py)). Those answers are generated on demand, whereas ours would be the actual state.

**Expected effect.** Credibility under questioning.

**Confidence:** medium-high.
**Effort:** small, if 3D picking already works. Otherwise add number keys or a "next agent" button.

### 4. Honest label plus the exact rule

**What to do.**

- Keep a small permanent tag on the card: "Rule trace. No LLM."
- Build every line only from the fields and thresholds that actually triggered the action.
- Use the same operator on the card as in the code (">" or ">=").
- If your withdrawal step has a random element, say so on the card ("chance to run: 80%").
- In the pitch, state one limitation, such as "these are simple rules, not real people."

**Why.** Backlash comes from implying capability that is not there, not from using scripted parts.

**Evidence.**

- Faithful and convincing are different things ([Jacovi and Goldberg](https://aclanthology.org/2020.acl-main.386)).
- LLM reasoning text can leave out what really drove the answer ([Turpin et al.](https://arxiv.org/abs/2305.04388v2), [Anthropic](https://www.anthropic.com/research/reasoning-models-dont-say-think)).
- Google's Gemini video and Tesla's Optimus demo drew sustained criticism for overstating what was live or autonomous ([TechCrunch](https://techcrunch.com/2023/12/07/googles-best-gemini-demo-was-faked/), [Fortune](https://fortune.com/2024/10/13/elon-musk-tesla-optimus-robot-tele-operated-robotaxi/)).
- One judge's notes say "Admitting a limitation raised scores in my sheets" and that a running demo was the biggest differentiator ([dev.to](https://dev.to/kurbaitaev/what-judges-actually-score-notes-from-a-year-of-hackathon-judging-3p4l), one person's experience).
- The agent-modelling documentation standard says "Describe what the program does, not what you think the model does" ([ODD protocol](https://www.jasss.org/23/2/7.html)).
- A hackathon team labelled each demo segment as real, simulated or replayed ([AWS Zukki post](https://builder.aws.com/content/3Ldxb69f5vGaHNtb3DX9fP4vtSA/what-building-zukki-taught-us-about-honest-ai-demos)).

**Expected effect.** It removes the "is this faked?" question and turns rule-based into a traceability point.

**Confidence:** medium that it protects you; low that it wins points by itself.
**Effort:** small.

### 5. Side feed of the last 3 rule firings

**What to do.** In a corner, show three lines, newest on top, each with a timestamp, a name and one reason. Add a new line only on a status change, never on a timer. Keep it secondary to the hero card.

**Why.** It shows that many agents are deciding, not just the hero. It mirrors the timestamped entry format of live agent products.

**Evidence.**

- A review of Alpha Arena describes timestamped entries such as "12/03 21:50:56: Entering long AMZN to recover 57% drawdown" ([review](https://www.onedayadvisor.com/2025/12/nof1ai-alpha-arena-review-season-15.html), secondary source).
- Claude Plays Pokemon reportedly puts reasoning text on the left and the game on the right ([viewer write-up](https://dev.to/aaronmccollum/watching-claude-play-pokemon-1bie)).
- Cities: Skylines 2 uses a Chirper feed for citizen complaints, and they can repeat until fixed ([PC Gamer](https://pcgamer.com/chirper-might-actually-be-useful-for-keeping-track-of-your-citizens-lifepaths-in-cities-skylines-2)). So remove duplicate lines.

**Expected effect.** A sense of a living crowd. The risk is that it pulls eyes off the hero.

**Confidence:** low-medium. No source measures feed against pinned card.
**Effort:** small.

### Skip for the demo: an LLM that rephrases the rule trace

One small study found LLM text built from a decision path helped users predict actions better than a template. In the same study, participants could not detect the LLM's hallucinations ([arXiv 2504.05625](https://arxiv.org/html/2504.05625v2)). It adds a failure point on stage and weakens the "no LLM, exact rule" claim.

## 3. What the best products actually do

**Research simulations (LLM agents)**

- **LLM bank-run paper.** Each depositor outputs strict JSON with three fields: `decision` (withdraw or stay), `reasoning` (1-2 first-person sentences) and `post` (1-2 sentences). Inputs are profile, bank state, neighbours' posts and last round's withdrawal rate ([arXiv 2602.15066](https://arxiv.org/html/2602.15066v1)). The paper publishes the schema but no example outputs. It never tests whether the stated reasons match the real drivers.
- **OASIS.** The log table has only `user_id, created_at, action, info`, with no reason field ([trace.sql](https://raw.githubusercontent.com/camel-ai/oasis/main/oasis/social_platform/schema/trace.sql)). The "why" comes from a separate interview action.
- **TwinMarket.** A Belief-Desire-Intention loop: a belief score on five dimensions, queries with a reason, then a trade action. Individual reasoning appears only as short appendix excerpts, for example "Although I'm a technical trader, seeing many forum discussions ... made me a little nervous" ([arXiv 2502.01506](https://arxiv.org/html/2502.01506v5)).
- **AgentSociety.** Six emotions rated 0-10, including fear, plus a keyword and a thought. It has a monitoring GUI and chat with agents ([arXiv 2502.08691](https://arxiv.org/html/2502.08691v1)). Its GUI layout was not confirmed.

**Little-people-in-a-world viewers**

- **Smallville.** Emoji bubble over each head, with full text on click ([paper](https://ar5iv.labs.arxiv.org/html/2304.03442)). A community write-up describes a bottom row of avatars and a "State Details" dump of the agent's record ([forum post](https://scanalyst.fourmilab.ch/t/moore-is-different-generative-agents-interactive-simulacra-of-human-behavior/3039)).
- **AI Town.** A click-to-open side panel in the copy we read. In one fork the only on-map bubble was a generic speech icon. What the official version shows over sprites is unverified.
- **Project Sid.** In the portion read, the paper shows only analysis charts and no in-world thought display ([arXiv 2411.00114](https://arxiv.org/html/2411.00114v1)).

**Live agent products**

- **Alpha Arena.** Per decision: coin, direction, size and leverage, plus a short justification, a 0-1 confidence and an exit plan ([mirror of Nof1 post](https://dyor.pages.dev/blog/TechPost1), search quote only). The takeaway is a fixed schema tied to a visible action.
- **AI Village.** A shared group chat panel beside the agents' activity ([blog](https://aivillageblog.substack.com/p/how-the-ai-village-works)).
- **Kaggle Game Arena.** Human commentators are the legibility layer on stream ([Google blog](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/kaggle-game-arena-updates/)). On stage, your own voice-over plays that role.

**Games with rule-driven characters (closest to RUN)**

- **RimWorld.** Itemised thoughts with signed numbers. "Observed corpse" is -4 with the caption "I saw a dead body laying on the ground. It was disturbing." "Witnessed ally's death" is -5. Each has a duration and a stack limit ([wiki](https://rimworldwiki.com/wiki/Thoughts/Memory_Misc)).
- **Dwarf Fortress.** Templated third-person sentences with the numbers hidden, such as "He felt satisfied upon improving mining" ([wiki](https://dwarffortresswiki.org/index.php/Thought), from search snippets).
- **The Sims.** Icon bubbles first, text on hover ([EA](https://www.ea.com/en/games/the-sims/the-sims-4/news/whims-aspirations-goals)).

**Classic agent-based modelling**

- Tools show state colour plus a one-agent inspector, and document the rules separately.
- One rule-based bank-run model gates withdrawal on two thresholds: personal scar and perceived rumour must both pass, with thresholds typically 0.4 to 0.7. The final withdrawal is then a probability ([arXiv 2602.16186](https://arxiv.org/html/2602.16186v1)). It is one paper, not a standard, and it logs only system-level numbers.
- The only run-time "why did this agent act" precedent found is dependency provenance for NetLogo ([Chen, Plale, Evans 2013](https://scholarworks.iu.edu/dspace/items/7e9c3908-fb2d-49e0-a7f8-f1a10e06e07d)).
- Threshold rules over friends are a standard approach in bank-run models ([JEIC 2025](https://ideas.repec.org/a/spr/jeicoo/v20y2025i4d10.1007_s11403-025-00452-4.html)).

## 4. Where the evidence disagrees, and what we still do not know

**Disagreements**

- **Numbers or no numbers.** RimWorld shows exact integers and Dwarf Fortress hides them. Both are considered readable. Showing a number is a choice; we recommend it because judges can check it.
- **Icons or text.** The Sims uses icons, RimWorld uses text. No source tests one against the other.
- **Show less or show reasons.** Sylvester argues for showing a simple simulation and letting viewers infer emotion. That pulls against listing reasons for every decision. The compromise is short lines, few numbers, one agent.
- **Is rule-based a strength?** One paper says LLM agents are "too expressive, detailed and intractable" for social simulation ([arXiv 2507.06310](https://arxiv.org/abs/2507.06310)). It does not recommend rule-based agents. The LLM bank-run paper calls hard-coded rules "brittle and arbitrary" and claims auditability for its own LLM approach. A judge who knows that literature may expect LLM depositors.
- **First-person wording.** A 954-person survey found no overall trust effect from human-like descriptions ([arXiv 2404.16047](https://arxiv.org/html/2404.16047v1)). Commentaries warn of over-trust. There is no hard rule, so first-person plus a label is a judgment call.
- **Live or recorded.** Hackathon guides split. For a rule-based sim, a live run on a fixed random seed with a recorded backup covers both.
- **Text size.** Sources range from 18 pt to 24 pt and above. There is no single standard.
- **Judging rubrics.** Some AI hackathons score transparency and explainability ([CGU rubric](https://research.cgu.edu/hackathon/home/judging-rubric/), seen in snippet). A NYC finance-agent rubric reportedly scores running code and innovation, but that page could not be opened, so treat it as unverified.

**What we do not know**

- Any verified hackathon winner whose stage demo showed per-agent reasoning, with counts, sizes or pacing.
- Any judge or audience reaction to "our agents are rule-based, not LLM."
- The rubric for Agentic Finance Hack itself.
- How many text items an audience can read at once over a moving 3D scene, and the right dwell time.
- Exact Alpha Arena Model Chat entries and layout, which came only from secondhand descriptions.
- What official AI Town and the Smallville replay actually render over sprites.
- Crusader Kings tooltips, Shadow of Mordor, Prison Architect, Concordia, and evacuation tools' per-agent colouring. None were confirmed.
- Any bank-run model, rule-based or LLM, with a live per-agent reason viewer. None was found, so RUN's card would be new, not a copy.

## 5. Cheap experiments with our own data

1. **Back-row test (10 minutes).** Put the demo on the largest screen you have. Stand as far back as the venue's back row. Check whether you can read the hero card in one pass. If not, raise the size until you can, starting from roughly 4-5% of screen height.
2. **Five-second test (10 minutes).** Show a card to someone who has not seen the project for 5 seconds, then hide it. Ask: "Why did she run?" If they cannot say, cut words or drop a factor.
3. **Faithfulness check (15 minutes).** Log every status change with the rule values that caused it. For 20 random changes, compare the card text with the log. Every number and operator must match. Any mismatch is a bug in the template.
4. **Feed on or off (10 minutes).** Run the 3-minute script once with the side feed and once without, for two viewers each. Ask each to retell one agent's story. Keep the feed only if retelling does not get worse.
5. **Dwell time (10 minutes).** Try 3, 5 and 7 second holds on the hero card while you narrate. Pick the shortest hold at which a first-time viewer finishes reading before it changes.
6. **Seeded dry run (15 minutes).** Fix the random seed, pick the three hero agents in advance, and run the full 3 minutes twice. Confirm the same agents tip at the same moments. Record one run as the backup.

## Build list: 5 patterns, each under 30 minutes, from existing state

The example lines are ours. They assume fear rises from posts read and friends queued, and that a threshold triggers queueing. Swap in your real rule and numbers.

**1. Pinned hero "why" card** (fear, status, friends, posts read, Verified Pass)

```
MAYA · QUEUED                      Rule trace. No LLM.
"Four of my friends are already in line."
  Read the headline            +0.20
  4 of 6 friends queued        +0.35
  No Verified Pass             +0.10
  Fear 0.72 > 0.55  ->  joined the queue
```

A calm case:

```
SAM · CALM
"My Verified Pass says the bank is fine."
  Read the headline            +0.20
  Verified Pass                -0.30
  Fear 0.31 < 0.55  ->  stays home
```

**2. Status colour plus one glyph over each head** (status). Use four colours for calm, worried, queued and gone. On a change, show one icon for about 3 seconds: "!" for worried, a running figure for queued, a shield when a Verified Pass holds an agent back. No sentences in the scene.

**3. Click to inspect** (all fields). The same card plus a raw state row:

```
fear 0.72 · friends queued 4/6 · posts read 2 · balance $8,400 · Verified Pass: no
```

**4. Honesty label and limitation line** (no data needed). A permanent tag on the card reads "Rule trace. No LLM." The spoken line is: "Every thought you see is the exact rule that fired, with its numbers. These are simple rules, not real people."

**5. Last-3 feed of rule firings** (status changes)

```
00:41  Maya queued    4 of 6 friends in line
00:43  Raj worried    read 2 posts, fear 0.48
00:47  Sam stayed     Verified Pass, fear 0.31
```