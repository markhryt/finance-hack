# Agentic Finance Hack: final pick after 3 rounds (Dec 4 2026, evening)

Sources:
- Round 1: research/agentic-finance-hack-ideas-2026-12-04/REPORT.md (51 ideas)
- Round 2: research/agentic-finance-unusual-ideas-2026-12-04/REPORT.md (31 ideas)
- Round 3 (this folder): X read while logged in; parallel agents on fintech winners, startups + GitHub, and 30 cross-domain mixes.

## What the evidence says wins, and what is saturated
- **Saturated** (explicitly, per the Arc recaps and dozens of Syndicate, Airwallex and Chainlink builds):
  - x402 integration
  - agent wallets
  - "AI proposes, gate approves"
  - spend limits
  - reputation scores
  - approval hashes and audit logs
  - red-team agents (Gauntlet already won with this)
  - Firedrill-style failure simulations (already run at a tokens& event)
- **Rare patterns that beat the field:**
  - A physical or real-world result. 5 of 12 Algorand winners had one, and a hardware wallet won the Solana Cypherpunk grand prize.
  - A sharp measured number.
  - Cross-domain mixes.
  - Live audience participation: no finance winner has used it yet, so the lane is open.
- **tokens& rewards:**
  - Self-improving agents (Pioneer winner).
  - Several people's agents coordinating (Pantry, 2nd place).
  - Blast radius as a framing.
- **Judges:**
  - Archil founder just shipped git on Archil with a 0-second copy-on-write clone, and Archil forks a root disk in about 33 ms.
  - Gensyn CTO talks Delphi: an AI prediction market that pays agents for evidence that improves the forecast.
- **Hottest live debate on X:** the "agentic bank run".
  - Apollo's chief economist: 3.6K likes, https://x.com/AndrewCurran_/status/2104291953127092489
  - Polymarket: 3.4K, https://x.com/Polymarket/status/2104249323269894366
  - Singapore central bank warning, Nov 19: 1.6K, https://x.com/Polymarket/status/2123403165827547403
  - UK banks locking agents out: 428, https://x.com/IntCyberDigest/status/2119652451133563022
  - Counter-take: Haseeb Qureshi, 768, "banks seed the narrative". https://x.com/hosseeb/status/2113269688029646855
  - Research: LLM depositors run faster on dense networks, honest personal messages cut withdrawals, and contagion between banks flips sharply near 0.10 (arXiv 2602.15066; Kazinnik, Management Science).

## THE PICK: "RUN" — a live agentic bank run that the judges cause and an agent has to stop

**A mix of 5 mechanics that no single winner combined:**
1. The X debate: the agentic bank run.
2. Live audience participation: the judges are depositors.
3. Archil copy-on-write forked futures: the bank's world is a git repo, forked many times in about 0 seconds.
4. Delphi-style forecaster agents stake on which fork survives, and lose weight when wrong.
5. An honesty constraint: no false reassurance.

**How it works**
- A 3D bank (three.js) holds about 40 LLM depositors. Each depositor has its own "personal finance agent" that sweeps money toward yield, which is exactly the fear Apollo and the Singapore central bank describe.
- The judges join by QR code. Their phones become depositors with their own agents.
- Optional (your strength): judges raise a hand on the webcam to pull money out in person.
- A rumor drops (pulled live from You.com, or seeded). Withdrawals start and the queue forms.
- The bank's treasury agent must act boldly in real time. Its options:
  - raise the deposit rate
  - post a message
  - sell assets at a haircut
  - borrow from the Fed window
  - slow-gate withdrawals legally
- **Before each action**, the bank's ledger state (a git repo on Archil) is forked into about 20 parallel futures. Each future replays the next few minutes of depositor behavior under a different action.
- Forecaster agents stake play money on which fork keeps the bank solvent. Only the winning fork's action executes.
- **Safety:** a fact-check gate refuses any message the balance sheet can't back ("all deposits guaranteed" is refused in red). The agent must find a calming message that is also true.
- **Afterwards:** reality is compared with each fork. Forecasters who bet wrong lose influence (Cognee keeps their track records). The run gets a score: survived or failed, $ lost, minutes to calm.

**Why this is bold and safe (the theme, literally)**
- It acts at machine speed under a live attack.
- It can only take actions that survived simulated futures, and it is not allowed to lie.

**Why nobody else will build it**
- It needs real-time multiplayer, 3D, a crowd and multi-agent simulation, all of them your proven stack from the Gemini 4 win and past real-time multiplayer work.
- Most teams will build a payment gate.

**Partner prizes**
- Archil (the core of the build; the $20k Best Use): forks, persistent bank state, git.
- MongoDB (1st place $1k cash): live withdrawals over change streams, plus the deposit ledger.
- Cognee: forecaster and depositor memory.
- You.com: the cited rumor and the cited facts the bank may quote.
- Gemini: depositor personas and the treasury agent.

**Demo, 3 minutes**
1. Judges scan the QR code (20 s).
2. The rumor hits and the queue grows (30 s).
3. The treasury agent's first draft lies and is blocked in red (15 s).
4. A grid of forks shows 20 futures, forecasters stake, and the winning action executes (45 s).
5. The queue slows and the bank survives (20 s).
6. Replay with the gate off: the agent lies, depositors find out, the second wave kills the bank (30 s).
7. Number: survival across N overnight runs with the gate on vs off (20 s).

**Risks and how to cut**
- If Archil fork limits block the build, fork in-process (copy the JSON state) and keep Archil for persistent state and git history.
- If 40 LLM depositors are too slow, use 40 cheap rule-based depositors plus 6 LLM "influencers".
- Webcam hand-raise is optional.
- Freeze at 3:15 and record the video by 4:15.

**Tonight**
- Run the bank sim headless with 40 depositors. Check that a run happens without the agent and that a truthful message slows it. If a calm message changes nothing, strengthen the rumor so the contrast is visible.
- Check the Archil free-tier fork API (skill.md lists 1,000 exec calls and 1 sandbox hour).

## Backups (all unusual, ranked)
2. **The Floor in the Vault** (smallest build, high confidence). Judges try to talk a negotiating agent below its price floor. In research, every floor kept in the prompt broke and every floor enforced in code held (NeurIPS 2026 listing; Anthropic Project Deal).
3. **Hairdryer Guard** (best stage prop). A real hairdryer on a USB temperature sensor spikes the "oracle". The settlement agent cross-checks neighbor stations and freezes the payout. Seed: Météo-France complaint over the CDG sensor in the Polymarket bet. Ties to the Delphi speaker.
4. **Mirror Ledger** (Archil honeypot). When an agent looks prompt-injected (the bunq €0.01 memo attack), it is silently swapped into a copy-on-write clone with fake funds. The attacker sees "transfer succeeded" while real balances stay untouched.
5. **Futarchy Fork / Bond and Bounty.** These are folded into RUN as the forecaster-stake mechanic.

## Corrections
- The x402 "58% of 4,235 delivered" figure comes from one Reddit post (r/dataisbeautiful). An independent self-test found 94.9% of 3,618 calls returned 2xx, but wrong answers were still billed. Treat 58% as one person's claim.
- X was read logged in, read-only. Nothing was posted, liked or followed.
