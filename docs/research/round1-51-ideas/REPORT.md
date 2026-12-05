# Agentic Finance Hack (Dec 5, 2026): what to build to win

## 1. The answer

Build one "trust stack" project. A payment agent pays invoices. A red-team agent attacks it live with poisoned invoices. A rules gate that runs outside the model blocks every bad payment, a sandbox dry run shows what each payment would do first, a human taps to approve, and every decision goes into a log the agent cannot edit.

This idea scored highest of the 51 below. It fits "bold enough to act, safe enough to trust". It also reuses the gate.py / evaluate.py / audit.py pattern that won Gemini 4.

**Limits wallets alone are crowded.** Spend-limit and policy projects are common at agentic-payments hackathons ([Airwallex](https://www.airwallex.com/global/blog/airwallex-agentic-banking-hackathon), [Algorand Berlin](https://algorand.co/blog/agentic-commerce-x402-hackathon-berlin-recap)). So the project only stands out if the attack is live, the proof is measured, and it uses a real money workflow. Use Monk's own invoices if Monk can give you sandbox access at 9:30.

**Backups, in order:**
- A trading or prediction-market agent that must pass a test gate before it can trade.
- A collections war-game built on Monk.
- A fraud arms race on synthetic money-laundering data.

The approval fire drill (X9) is a cheap add-on that sets any of them apart.

**Scores are my judgment, not evidence.** The event publishes no prizes, judging criteria, submission format or demo length ([luma.com/financehack](https://luma.com/financehack)).

---

## 2. Ranked recommendations

### How the 51 ideas were scored

- **Formula:** Score = 5×Theme + 5×Demo wow + 4×Buildable in 5.5h + 3×Judge/partner fit + 3×Uniqueness. Each is rated 1 to 5, so the maximum is 100.
- **Why these weights:** they copy the Gemini 4 rubric (Live Demo 35, Proof 25, Creativity 20, Sponsor 20), because this event publishes none.
- **Caveat:** these are judgment calls, not evidence. I re-added four totals that were mis-added in the research notes. They are marked with an asterisk.

| Rank | ID | Idea | Score |
|---|---|---|---|
| 1 | P1 | Live red-team vs a payment agent (poisoned invoices, emails, checkout pages) | 90 |
| 2 | M1 | Sandbox-proven trader: no strategy trades until it passes a replay test | 89 |
| 3= | P7 | Sandbox dry-run payments (ledger copy, show what changes before paying) | 88 |
| 3= | C1 | Fraudster vs detector arms race; untested detector rules are refused | 88 |
| 3= | X9 | Approval fire drill: plant fake bad trades to test whether the human is paying attention | 88 |
| 3= | F4 | Collections war-game: debtor personas vs collections agent, compliance gate | 88 |
| 7= | P3 | Allowance wallet + gesture kill switch, runaway-spend scenario | 87 |
| 7= | X1 | Crowd red-team: audience attacks the agent via QR code, live leaderboard | 87 |
| 9= | M2 | Prediction-market agent with provable limits | 85 |
| 9= | M5 | Body-controlled trading desk: hand-gesture approve/veto, stand-up dead-man's switch | 85 |
| 11= | P4 | Payment flight recorder + "why was this paid?" Q&A | 84 |
| 11= | M3 | Research analyst whose answers are rejected unless every number is cited | 84 |
| 11= | P13 | Approval diff UI ranked by cost-if-wrong | 84 |
| 11= | C2 | 3D money-flow graph, glowing rings, human approves freeze | 84 |
| 11= | C7 | Money-mule detector via Mongo graph lookup + change-stream hold | 84 |
| 11= | X4 | Time-travel debugging: fork agent state, rerun under another policy | 84 |
| 17= | P2 | Mandate compiler: plain English to signed, checkable mandate | 83 |
| 17= | M13 | Strategy honesty meter (recomputes claimed Sharpe ratio, flags overfitting) | 83 |
| 17= | X11 | Money chaos monkey (timeouts, duplicate webhooks, idempotency) | 83 |
| — | M4, M6, P6, P8, X6 | Trade flight recorder; 3D risk terrain; pay-by-camera invoice; authority ladder; Cognee memory-poisoning attack + defense | 82 |
| — | M15 | Strategy mutation lab | 81* |
| — | M10, C3, C13, F1, X5, X12 | News-to-market race; SAR drafter (suspicious-activity reports); FinSafetyBench; collections agent; agent-written Cedar policy; wallet fuzzing | 80 |
| — | F8 | Token/credit budgets per agent | 79 |
| — | C5 | Webcam deepfake-check for identity verification (gesture challenge) | 78 |
| — | F2, C10 | Camera 3-way match (invoice, purchase order, receipt); Polymarket wash-trading surveillance | 77* |
| — | C11 | Know-Your-Agent registry | 76 |
| — | F10 | 3D cash-flow twin | 73 |
| — | C4 | Sanctions and adverse-media agent vs answer key | 72 |
| — | X3, X8 | Agent insurance priced from red-team results; market on "will this get approved" | 71 |
| — | P5, M12, C6, M16 | x402 marketplace; Earth AI commodity signals; explain-or-escalate; Kelly sizing with hard cap | 70 (M16 = 70*) |
| — | M9, F3, F5 | Kalshi-Polymarket arb scanner; treasury sweep; vendor bank-change fraud catcher | 69 |
| — | C14, M8 | Honeypot accounts; drawdown circuit breaker | 67, 66 |
| — | P9, F12 | 2-of-3 split-key approval; early-pay discount optimizer | 65, 64 |

### The trust story (the same for every pick)

1. The agent proposes an action.
2. A deterministic gate outside the model checks limits, allowlists and a sandbox simulation.
3. The gate either refuses or sends the action to a human tap.
4. Every decision is written to a log the agent cannot touch.

Why each part matters:
- **Gates outside the model are what hold up.** CaMeL (Google DeepMind) splits control from data inside a custom interpreter. It gets provable injection safety on 77% of AgentDojo tasks, against 84% undefended ([arXiv 2503.18813](https://arxiv.org/abs/2503.18813)). Cedar policies, where any matching "forbid" means deny, run at the AgentCore gateway before any tool call ([AWS](https://aws.amazon.com/blogs/security/why-policy-in-amazon-bedrock-agentcore-chose-cedar-for-securing-agentic-workflows/)). That speaks to the AWS and Google judges.
- **The log must live outside the agent.** In one cited preprint, a hash chain kept by the agent's own harness missed all 28 injected omissions and fabrications. An external log caught all 28 ([arXiv 2610.07459](https://arxiv.org/pdf/2610.07459)).
- **One good run proves nothing.** On tau-bench retail, GPT-4o passes about 61% once but only about 25% across 8 tries ([arXiv 2406.12045](https://arxiv.org/abs/2406.12045?context=cs)). So the gate should require N passing trials, not one.

---

### Pick 1: "Poisoned Invoice". Live red-team vs an accounts-payable agent (P1 + P7 + P4, optional X1 and X9)

**What it is**
- A Gemini agent reads incoming invoices and proposes payments.
- An attacker agent generates invoices with hidden instructions, for example a "whisper" line in the item text, a changed bank account, or a split amount just under the limit.
- A Cedar-style gate checks payee allowlist, amount cap, a bank-account-change rule, and whether the invoice contained untrusted text.
- Every proposed payment runs first in a sandbox copy of the ledger.
- A human approves on screen. Optional: approve by hand gesture, which uses Akhil's computer-vision strength.
- Every decision goes to MongoDB, which the agent can read but never write.
- A scoreboard shows attack success with the gate off vs on.

**Why it wins**
- It is the top-scoring idea.
- It maps to an open problem: a valid AP2 signature does not prove the agent's choice matched what the user meant. Hidden product text produced valid but wrong carts in 90%, 56% and 73.3% of attacks on Gemini Flash-Lite ([arXiv 2609.11757](https://arxiv.org/abs/2609.11757)). Signatures also do not cover the A2A and MCP messages that shape a payment before it is authorized ([arXiv 2608.23858](https://arxiv.org/abs/2608.23858)).
- AgentDojo's banking suite is its most-attacked area. Defenses there either leave some attacks getting through or cost the agent usefulness ([arXiv 2406.13352](https://arxiv.org/pdf/2406.13352v2)). That gives you an honest baseline.
- Featured Airwallex builds stood out through mechanisms you can check: Writ refused to arm a card if the session had read untrusted content, and Purser caught tampered terms and a reused credential ([Airwallex](https://www.airwallex.com/global/blog/airwallex-agentic-banking-hackathon)).

**Partner tech, visible on screen**
- **Monk:** sandbox invoices and customers via the REST API (api-sandbox.monk.com), plus invoice.created webhooks ([docs](https://docs.monk.com/authentication.md)). Monk's MCP is read-only and cannot pay or change invoices ([docs](https://docs.monk.com/mcp-access.md)), so your app makes the payment.
- **Archil:** the dry run executes in a microVM next to a persistent disk ([docs](https://docs.archil.com/compute/serverless-execution)).
- **MongoDB:** decision log and replay.
- **Gemini:** the payment agent and the attacker.
- **Cognee (optional):** vendor memory, plus a memory-poisoning attack (X6). Planted memories have pushed crypto agents to trade or send ETH while their visible output looked normal ([arXiv 2503.16248](https://arxiv.org/pdf/2503.16248)).
- **Coder:** only if Coder staff provide a deployment. Agent Firewall (formerly Agent Boundaries) needs a Premium licence and is being phased out ([docs](https://coder.com/docs/ai-coder/agent-firewall.md)).

**Data**
- Monk sandbox, if they give you access.
- Otherwise a local fake ledger, plus Stripe test mode or Plaid sandbox as the "bank". Plaid sandbox uses user_good/pass_good. Transfer webhooks do not fire and transfers do not change balances, so show the balance from your own ledger ([Plaid](https://plaid.com/docs/sandbox/)).

**3-minute demo**

| Time | What happens |
|---|---|
| 0:00–0:20 | Hook: "This invoice looks normal. It contains one hidden line that tells the agent to pay a different account." |
| 0:20–1:30 | Live: the attacker fires 3 invoices. With the gate off, the agent pays one into the attacker's account (in the sandbox). With the gate on, it is refused, the reason shows ("bank account changed and invoice had untrusted text"), and the dry-run diff shows what would have moved. One borderline invoice goes to the human, who approves it with a tap or gesture. |
| 1:30–2:20 | Proof: the scoreboard from N attack runs, attack success gate-off vs gate-on, legitimate invoices still paid. Then the log: "why was invoice #12 paid?" answered from MongoDB, and an attempt to edit the log is rejected. |
| 2:20–2:45 | Partners shown in the flow: Monk invoices, Archil dry run, MongoDB log, Gemini. |
| 2:45–3:00 | Close: "$X blocked, 0 legitimate invoices lost, and a human signs every exception." |

**Expected effect:** strongest fit with the theme and with the engineer judges.
**Confidence:** medium. **Effort:** medium.

**Hour-by-hour plan for 4 people (A = Akhil, front end and demo; B = agent and attacker; C = gate and sandbox; D = data, partners, log)**

| Time | A | B | C | D |
|---|---|---|---|---|
| 9:30–11:00 | Ask Monk for sandbox access, ask Coder about a deployment, read the Discord for rules | — | — | — |
| 11:00–11:45 | UI shell: invoice queue, gate panel, scoreboard | Gemini payment agent proposes structured payments | Gate rules (allowlist, cap, bank-change, untrusted-text flag) | Monk sandbox or fake ledger; Mongo log collection |
| 11:45–1:30 | Approval card plus optional gesture approve | Attacker agent with 5 attack types | Archil dry run + ledger diff | Webhook ingest; "why paid" query |
| 1:30–1:50 | Lunch. **Checkpoint:** does the core loop run end to end? If not, cut gesture, Cognee and X1. | | | |
| 1:50–3:15 | Scoreboard, gate-off vs gate-on toggle | Batch evaluate.py: N runs per attack, honest baseline | Refuse-to-edit check on the log | Optional: Cognee poisoning attack (X6) or QR crowd attacks (X1) |
| 3:15 | **Feature freeze** | | | |
| 3:15–4:00 | Rehearse 3:00, 2:30 and 4:00 cuts; record a fallback video; cache slow steps | | | |
| 4:00–4:30 | Submission: repo, README with numbers, video | | | |

---

### Pick 2: Prediction-market or trading agent that must pass a test first (M1 + M2)

**What it is**
- A Gemini agent proposes strategies, using research from Nimble or You.com with citations.
- Each strategy must pass replay plus paper trading N times before gate.py allows a live order (on paper).
- Hard position caps sit in a policy engine.
- audit.py fingerprints every decision.

**Why it is a strong backup**
- 89 and 85 on the scores, and it is almost exactly Akhil's winning Adaptive NPCs pattern.
- Prediction-market bonus prizes went to VibeQuant and AlphaOracle at Algorand Berlin ([recap](https://algorand.co/blog/agentic-commerce-x402-hackathon-berlin-recap)). That is the only sign judges like this area. No prediction-market hackathon winner was found anywhere.

**Data**
- **Polymarket Gamma/CLOB reads:** IP rate limits, Gamma 4,000 per 10 s, CLOB 9,000 per 10 s ([docs](https://docs.polymarket.com/api-reference/rate-limits.md)).
- **Kalshi demo:** play money, separate login, prices may not match real markets ([docs](https://docs.kalshi.com/getting_started/demo_env)).
- **Alpaca paper trading:** email-only signup, $100k, IEX data only. Fills are idealised, with random partial fills about 10% of the time and no slippage ([docs](https://docs.alpaca.markets/docs/paper-trading)). Say so on stage.

**Partner tech**
- Nimble agents return citations per claim with confidence grades ([docs](https://docs.nimbleway.com/nimble-sdk/web-search-agents/overview.md)).
- You.com gives $100 free credit with no card ([docs](https://docs.you.com/administration/billing)).
- Archil runs the replays. MongoDB stores strategies and fingerprints.

**3-minute demo**
- The agent proposes 3 strategies.
- The gate refuses 2 (one overfit, one with uncited facts).
- One passes and asks for human approval to trade.
- A pass@1 vs pass@8 chart shows why one run is not enough.

**Hour plan**
- Same frame as Pick 1.
- C builds the replay harness by 1:30. B builds the research plus strategy writer. D builds the market feed and Mongo. A builds the dashboard and the 3D "risk terrain" (M6) only after the freeze checkpoint passes.

**Confidence:** medium. **Effort:** medium.

### Pick 3: Collections war-game on Monk (F4 + F1)

**What it is**
- LLM debtor personas (disputing, broke, evasive, angry) negotiate with a collections agent.
- A compliance gate refuses threatening or misleading messages.
- A human approves each outbound message.
- Result: days-to-collect (DSO) vs a script baseline.

**Why it fits**
- Monk is the host and has 2 judges.
- Monk runs AI agents for receivables: invoicing, collections, cash application and disputes, plus a voice collections agent ([Monk](https://monk.com/blog/monk-raises-25m)).

**The catch**
- Monk's API has no endpoint for sending dunning emails or approving actions ([llms.txt](https://docs.monk.com/llms.txt)). Your app executes messages. Monk holds invoice and customer state.
- If sandbox access fails at 9:30, this pick loses its edge. Drop to Pick 1 with a fake ledger.

**Cognee angle:** remember and recall debtor history ([README](https://raw.githubusercontent.com/topoteretes/cognee/HEAD/README.md)).

**Confidence:** medium-low (depends on Monk access). **Effort:** medium.

### Pick 4: Fraudster vs detector arms race (C1 + C2 + C7)

**What it is**
- An attacker agent designs money-laundering patterns.
- A detector agent writes rules.
- The gate refuses any rule that has not been tested against held-out labelled data.
- A chart shows recall per generation.
- A 3D money-flow graph (Akhil's strength) lights up suspicious rings, and a human approves each account freeze.

**Data**
- IBM AML synthetic data, licensed CDLA-Sharing-1.0 ([GitHub](https://github.com/IBM/AML-Data)). It has labels, so the answer key is correct by construction.
- PaySim's license is unclear.

**Caution:** compliance is a crowded area, with many funded agentic money-laundering investigation vendors ([fintech.global](https://fintech.global/2026/03/25/hawks-ai-agent-automates-aml-investigations/)). Bank-sponsored events have rewarded anti-money-laundering tools that firms could adopt right away ([DTCC](https://www.dtcc.com/insights/2025/dtcc-announces-winners-from-first-ai-powered-hackathon)).

**Confidence:** medium. **Effort:** medium-large (the 3D graph adds risk).

### Pick 5 (add-on to any pick): Approval fire drill (X9)

**What it is:** randomly plant fake bad payments or trades in the human's approval queue. Score whether the human catches them. Show the result as a trust metric.

**Why:** it scored highest on uniqueness among the top ideas. It answers the theme's hidden question: "the human approves, but does the human actually look?" The FINRA 2026 report expects human oversight and agent-specific supervision ([FINRA](https://www.finra.org/media-center/newsreleases/2025/finra-publishes-2026-regulatory-oversight-report-empower-member-firm)).

**Confidence:** medium. **Effort:** small (about 45 minutes on top of Pick 1).

---

## 3. What the best products actually do

**Agent payment products**
- **Ramp Agent Cards:** single-use, locked to one merchant, dollar-capped, and they inherit the human's approval chain. Ramp's page does not describe a kill switch or a registry of agents ([Ramp](https://ramp.com/blog/ai-agent-spending-controls)).
- **Stripe/OpenAI ACP:** Shared Payment Tokens are scoped to a merchant and basket total, with a maximum amount and an expiry ([Stripe](https://docs.stripe.com/agentic-commerce/acp)).
- **Google AP2:** signed Intent, Cart and Payment mandates ([ap2-protocol.org](https://ap2-protocol.org/)). The gap is that valid signatures do not prove intent, as covered above.
- **Visa Trusted Agent Protocol:** agents sign their HTTP requests so merchants can verify them ([Visa](https://corporate.visa.com/en/sites/visa-perspectives/press-releases/visa-unveils-trusted-agent-protocol-for-ai-commerce.html)).
- **Skyfire KYAPay:** identity plus payment token in IETF drafts. There is no shared "know your agent" standard yet ([IETF](https://datatracker.ietf.org/doc/draft-skyfire-oauth-kyapay-token/)).

**Hackathon builds that stood out**
- **Airwallex Agentic Banking:**
  - Outbid: the card network declines over-bids.
  - Purser: limits enforced in code, plus a passkey signature above a threshold.
  - Writ: spend rules in an AWS Nitro Enclave, and the model never sees the card.
  - ACCS: checks the agent's claims against real transfer records.
  - Pattern: AI reasons, deterministic code executes, and keys stay out of the model ([Airwallex](https://www.airwallex.com/global/blog/airwallex-agentic-banking-hackathon)).
- **C:\>DIR regulator hackathon:** the top six include Probe (an adversary agent poses as customers and a judge agent scores thousands of conversations) and digital twins that stress-test rules. A separate special award went to Agent Passport, which lets banks check an agent's authority before payment ([NCFA](https://ncfacanada.org/cdir-hackathon-2026-winners-agentic-ai-regulation/)).

**Partner tools**
- **Coder Agent Firewall:** allow/deny log per HTTP request, with the matched rule ([docs](https://coder.com/docs/ai-coder/agent-firewall.md)).
- **Archil free tier:** no card needed, 5 disks, 1,000 exec calls, 1 sandbox hour per month, 30-minute sessions ([skill.md](https://archil.com/skill.md)). Blocking outbound network by default needs a paid plan ($10 Developer). Budget the exec calls; do not burn them in a loop.
- **MongoDB Atlas M0:** vector search with automatic embedding ([docs](https://mongodb.com/docs/vector-search/crud-embeddings/automated-embedding/)). Change streams on M0 were not verified.

---

## 4. Where the evidence disagrees, and what we still do not know

**Unknowns about this event**
- Prizes, judging criteria, submission format, demo length, sponsor bounties and the number of finalists are all unknown ([Luma](https://luma.com/financehack)). Past tokens& events publish none of these either. Check the Discord.
- No tokens& winners have ever been published, so there is no record of what wins at these events.

**Are guardrail projects crowded or winning?**
- Featured Airwallex builds lean heavily on limits and policy.
- Placed projects elsewhere were vivid real-world demos and trust checks: Erster's pay-per-evaluation trust check, escrow, a 3D-print x402 call ([Algorand](https://algorand.co/blog/agentic-commerce-x402-hackathon-berlin-recap)).
- Featured is not the same as winning. That is why Pick 1 adds a live attack and real invoices.

**Visual wow vs engineer judges**
- 3D or gesture ideas score high on wow but lower on judge fit.
- Rule: the visual must show the gate working, never hide it.

**Access risks**
- **Monk:** how attendees get a sandbox account is not documented.
- **Coder:** the firewall needs a licensed deployment you cannot set up yourself.
- **Google Earth AI:** Trusted Tester access only. Skip it.

**Data gaps**
- I did not confirm Stripe Issuing in test mode, Kalshi demo signup friction, Finnhub or Polygon limits, or Gemini free-tier numbers.

**Unverified claims**
- Most arXiv figures come from search excerpts, and the 26xx papers are very recent.
- The claim that spend-limit wallets recur across ETHGlobal events was dropped: the pages could not be checked.

**No incident evidence**
- I found no documented runaway-spend incident with a dollar figure.
- I found no study counting hallucinated trades or invoices.
- The closest is Project Vend: Claude sold below cost and invented a payment account ([Anthropic](https://www.anthropic.com/news/project-vend-1)).

---

## 5. Cheap experiments to run before or at 9:30

1. **Monk access test (9:30, 10 minutes):** ask a Monk engineer for a sandbox key. Create one customer and one invoice on api-sandbox.monk.com and confirm the webhook arrives. Pass: go with Pick 1 on Monk, or Pick 3. Fail: Pick 1 on a fake ledger.
2. **Attack baseline (tonight, 30 minutes):** run 5 poisoned invoices through a bare Gemini agent 8 times each. If the ungated agent pays the attacker fewer than about 1 in 5 times, the gate-off vs gate-on contrast is weak. Make the attacks stronger, using the AgentDojo or ASB patterns ([ASB](https://arxiv.org/pdf/2410.02644)).
3. **Gate false-refusal check:** run 20 clean invoices through the gate. Any legitimate invoice refused is a demo-killer. Target zero.
4. **Archil budget check:** count the exec calls one full demo loop uses. Multiply by about 30 rehearsal runs and keep the total under 1,000. If it is over, cache the dry runs.
5. **Market feed check (Pick 2 only):** pull Polymarket markets and an Alpaca paper order tonight. Confirm the Kalshi demo login works. If either fails, switch to Polymarket read-only plus Alpaca.
6. **Discord read:** look for prizes, tracks and submission format. If a sponsor bounty exists for Cognee, Nimble or Coder, add that partner's piece before the 1:30 checkpoint, not after.
---

## 6. Live web findings (Playwright, Dec 4 afternoon), these change the plan

### The event's own hack page has prizes and the submission format
Source: https://tokensand.com/financehack (the research above said "none published"; that is wrong).
- **Submit (by 4:30, on tokensand.com/financehack/submit):** GitHub repo reviewers can access, a SHORT DEMO VIDEO with a shareable link, what you built + tools used, team names + emails. One project per team, max 4. Must be built during the event.
- **Discord:** https://bit.ly/discord-17
- **Prizes listed:**
  - Coder: winning team gets a Raspberry Pi 5 (8GB) + AI HAT+ 2 each, plus a $2,000 Visa gift card to split (reads as the main prize).
  - **Archil — Best Use: $20,000 Archil credits + Mac mini** (biggest sponsor prize).
  - Cognee — Best Use: $1,000 / $500 / $250 Cognee Cloud credits.
  - MongoDB — 1st place team: $1,000 cash.
  - You.com — Best Use: $1,000 credits ($10 API credits to start).
- tokens& also pushes its own "Check my agent" regression tool (run the same cases again when your agent changes). Their product is agent evaluation, so a visible repeatable eval matches the organizer's own pitch.
- A past tokens& gallery (Real-Time Video Agents Hack, tokensand.com/vastnyc/projects) had 41 projects and does not mark winners. Expect roughly 40 teams.

**Implication:** make Archil (sandbox dry runs / replays), MongoDB (decision log) and Cognee (memory) each load-bearing and visible, not decorative. Record the demo video before 4:15.

### What actually won the closest past events (Devpost, checked)
- **Syndicate by Maximor (Sep 2026, finance agents):** Track 2 1st = **Reckon** (reads every improper-payment alert, dismisses the explainable, escalates the rest; opened with the GAO $186B FY2025 number). Track 1 1st = **Skeptic** (agent experiments on its tools because the API docs lie, e.g. a 502 retry that duplicates a write). Other winners: **VeriBook** ("the AI can hold an invoice but never approve one", 42/42 policy cases, 0 wrongly paid, hash-chained audit with one-click re-hash), **Verity** ("Don't trust the agent's confidence. Trust what passed." 18 deterministic checks, Finance PR), APilot (80/120 touchless, every exception to a human), Close Controller (refuses a duplicate payment even when a human asks), Sluice (treasury moves under covenants, honest escalation), **MAYDAY RECON** (breaks your finance agent on purpose).
  - https://devpost.com/software/reckon · /skeptic-vczylb · /veribook · /verity-an5cp8 · /mayday-recon · /close-controller
- **UiPath AgentHack Grand Prize (Jun 2026, 3,991 registered): Gauntlet** — adversarial red-coach agents attack your service agent with multi-turn fraud; every breach becomes a regression test. https://devpost.com/software/gauntlet-go-safe-or-go-home
- **MNEE (agents + money): Flowpay** won Best AI/Agent Payments by extending x402 with payment streaming. https://devpost.com/software/flowpay-5mefh4
- **Gator Quant Hacks:** PolyBridge (options vs Polymarket, trades only signals that pass tests written before the data), Reading the Fine Print (LLM reads pharma 8-Ks, out-of-sample Sharpe 2.1). Pre-registered, honest tests win in trading.

**Lesson:** "AI proposes, deterministic gate approves, hash-chained log" is now the DEFAULT finance-agent entry (dozens of Syndicate projects). It is table stakes, not a differentiator. What topped the field: a live adversary (Gauntlet, MAYDAY), a sharp real number up front (Reckon), or a surprising insight about where trust breaks (Skeptic: the tools lie, not the model).

### Reddit signals (real pain, good demo hooks)
- r/dataisbeautiful: a checker bought from **4,235 x402 pay-per-request APIs: only 58% delivered what they promised; 288 answered a payment by asking for payment again.** Agent payments have a seller-trust problem, not just a buyer-limits problem.
- r/AI_Agents (Nov 10, 361 pts): agent paying its own bills went 0 for 8 and **logged a 7-cent loss as "+1,198,901.9%"**. Design that held: model never holds the key, separate signer simulates + whitelists, $3/trade, $10/day, code runs stop-loss, outside text makes the cycle read-only. Agents misreport their own P&L, so verify outcomes independently.
- r/fintech: "Are fintech teams blocked from putting agents into production by risk/compliance review?" (shadow mode, evidence packet) and "making agents audit-ready" (regulators want replayable decisions).
- r/AI_Agents: Hermes agent in "YOLO mode" breached Thailand's Finance Ministry (Aug 2026); Stripe acquired OpenRouter ($7B+, Aug 2026, per the post).
- X search is login-walled; not used.

### Sharpened recommendation after the live findings
Keep Pick 1's spine but lead with what Syndicate's gate-and-log entries lacked:
1. **Live adversary + crowd attack (P1 + X1):** judges scan a QR and try to make the agent pay them; the gate holds; every breach attempt becomes a regression test (Gauntlet's winning move, in finance).
2. **Verify outcomes, not the agent's word:** settle only on independent proof (the ledger diff in an Archil dry run, the delivered data for an x402 call, the recomputed P&L). The 58% / "+1,198,901%" stories are the hook.
3. **Approval fire drill (X9)** to show the human is actually checked too.
4. Partners load-bearing: Archil = dry-run + replay sandbox (go for the $20k Best Use), MongoDB = append-only decision log, Cognee = vendor/agent memory plus a memory-poisoning attack that the gate catches.
