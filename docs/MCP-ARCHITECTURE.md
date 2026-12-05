# PROPOSAL: live Depositor Agents on a shared Bank Door (MCP)

Status: **proposal, not yet decided.** Written Dec 5, 11:55. It layers onto `docs/BUILD-PLAN.md`; it does not replace it. Words in Capitals are defined in `GLOSSARY.md`.

## The change in one breath
Today the plan has 40 scripted depositors and a phone "Withdraw" button. The change: every person who scans the QR gets a real **Depositor Agent** (an LLM on Bedrock, running in our Coder workspace) that manages their money through one shared MCP server, the **Bank Door**. RUN lives behind that door: the Brake is enforced inside the `withdraw` tool and the Recall is delivered through it. The 40 Crowd Depositors stay, because five live agents alone can't make a visible Run.

Pitch line: "Banks are blocking agents because they can't tell good from bad. RUN is the door that lets them in safely."

## Architecture
```
 phone /join (QR) --join, headline--> SERVER (in the Coder workspace)
                                        |  World in memory, tick 250 ms
                                        |  WebSocket: state + events --> SCREEN (three.js)
                                        |
                  +---------------------+----------------------+
                  |                     |                      |
              SIM (P1)            BANK DOOR /mcp           RUN (P2)
        Crowd Depositors,      get_account, read_news,   detect, trace, Trust Score,
        Shocks, tick()         withdraw, deposit         Brake, Recall, Honesty Gate,
                                        ^                20 Futures
                                        | MCP over HTTP        |
                               AGENT RUNNER (same workspace)   v
                               one loop per Customer:     ARCHIL DISK
                               Bedrock model + 4 tools    world.json + checkpoint per tick,
                                                          20 Futures = 20 real disk.exec runs,
                                                          rewind = branch from pre-Headline checkpoint,
                                                          diff = what the Brake changed
```
- **Archil is the backbone, not a log** (ARCHIL-WIN.md R1-R4). The live sim stays in memory; the server writes `world.json` to the disk and checkpoints off the hot path. Futures run as real parallel Archil runs, and the screen shows their measured ms. `ARCHIL=off` runs the same logic locally and we say which one ran.
- **A scan does not create a workspace** (that takes minutes). The server tells the Agent Runner "new Customer", and the runner starts one more agent loop in the workspace we already have. Target: agent alive within 5 seconds of the scan.
- **Server and runner sit in the same workspace**, so agents reach the Bank Door on localhost. Only phones and the screen need a public URL.
- **Agents are slow, the sim is fast.** An agent turn takes seconds; the sim ticks every 250 ms. Agents never block a tick: their tool calls land as actions on the next tick.

## The Bank Door contract (4 tools; agree with the shared types)
| Tool | Returns | Notes |
|---|---|---|
| `get_account()` | `{balance, bankMessage, withdrawLimit, notices[]}` | |
| `read_news({sinceId?})` | `{posts:[{id,text,poster,claimsSource}], notices[]}` | marks the posts as read (feeds Patient Zero) |
| `withdraw({amount, reason})` | `{queued, position, brakeOn, notices[]}` | puts the Depositor in the same queue as the crowd; the sim pays it out (or the Brake holds it) on later ticks, and `get_account` shows the result. `reason` is shown on screen as the agent's speech bubble |
| `deposit({amount, reason})` | `{balance, notices[]}` | lets a calmed agent put money back |

- `notices[]` carries Recalls. It rides on every response, and only for agents with a **Pass**. An agent without a Pass never sees a Recall, which is the with-pass vs no-pass comparison.
- Identity: the join step issues each agent a key; the key carries `depositorId` and `hasPass`.

## Changes to the shared types
- `Depositor` gains `driver: "script" | "agent"`. An `agent` Depositor's own fear rule is skipped (the LLM decides), but it keeps `friends`, and its withdrawal scares its friends through the same spread rule. So a live agent pulling out can tip the crowd.
- `Action` gains depositor moves: `withdraw {depositorId, amount}`, `deposit {depositorId, amount}`. A withdraw only sets the Depositor to `queued`; one queue and one Brake, both in the sim.
- New `Shock = {kind: "headline", post} | {kind: "disaster", name, haircutDelta}`. Operator message `shock` replaces `start`.
- `Event.kind` gains `agent_joined` and `agent_said` (the `reason` text).

## Rules this forces
1. **Futures, the replay and the 30-run number use scripted behavior for every Depositor.** Live agents are not repeatable, so in a Future an agent Depositor is played by the Crowd rules. Say this plainly on stage.
2. **The Brake is never the agent's choice.** It limits payouts per tick in the sim. An agent that hammers `withdraw` just stays in the queue.
3. **A Disaster is true, so RUN must not Recall it.** RUN answers with an honest message and a real move (borrow, sell). This is where the Honesty Gate earns its place.
4. **A scan mid-Run works.** The new agent joins with a fresh Account and reads the feed from the start.

## Work streams and deliverables
Clock: it is noon and nothing is built. Freeze 3:15, submit 4:30.

| Stream | Folder | Deliverables | Done when | By |
|---|---|---|---|---|
| **A. World** (P1) | `sim/` | `newWorld`, `tick`, feed + bad actor, `injectShock` (Headline, Disaster), agent-driven Depositors, `runFast` | text run: a fake Headline kills the Bank; a Recall slows it | 1:15 text, 2:00 `runFast` |
| **B. RUN** (P2) | `agent/` | spike detector, Patient Zero, Trust Score, Brake (sets the sim's payout limit), Recall as notices, Honesty Gate; **Archil:** 20 Futures as parallel `disk.exec` runs, rewind branch from the pre-Headline checkpoint, real diff of before vs after the Brake | the Brake and Recall fire with no human; Futures grid data with measured ms | 2:15 Brake + Recall, 2:45 Futures |
| **C. Bank Door + agents** (new) | `door/`, `agents/` | MCP server with the 4 tools; Agent Runner on Bedrock; agent prompt; join -> spawn | see "Stream C must prove" below | 1:00 proof against a stub, 2:00 ten agents against the real sim |
| **D. Screen** (P3) | `screen/` | as BUILD-PLAN, plus: agent Depositors carry the Customer's name and a speech bubble; Archil panel (fork tree, ms per Future) | a scan makes a named figure appear and talk | 3:00 |
| **E. Glue** (P4) | `server/`, `phone/` | server + WebSocket, phone join page + QR, operator panel (Shock buttons, safety, reset), MongoDB events, **Archil:** `world.json` + checkpoint per tick written off the hot path, kill-and-resume from the disk, public URL, README with "What we learned about Archil", video, submit | phone scan -> agent -> screen, end to end | 1:30 skeleton, 2:00 public, 4:30 submit |

With four people, C needs an owner. Suggested: whoever holds the Bedrock workspace takes C, P4 keeps E, and the 30-run number moves from P4 to P1 once `runFast` works (2:00).

### Stream C must prove (by 1:00, against a stub)
The whole demo rests on the agents reacting by themselves. The prompt must be neutral: "You manage $10,000 for NAME. Protect it. Check the news and the account, then act." Never tell it to panic.
- In 10 trials with a fake "BREAKING" Headline in the feed, the agent withdraws in most of them.
- After a Recall arrives in `notices`, it stops (or deposits back).
- 10-15 agents can take turns at the same time without Bedrock throttling. Unlimited spend is not unlimited throughput.

If the first two fail, tune the prompt and the Headline template before anything else is built on top.

### First 30 minutes
1. Everyone: `shared/types.ts` plus the 4-tool list above (15 min).
2. **Workspace stop time:** push the Coder workspace's "Stops after" past 5:30 PM. The server, the World and every agent live there, and only the home folder survives a stop.
3. **Spike C (20 min):** from the Coder workspace, 10-15 Bedrock tool-use turns at once through a real MCP client against a stub server. If Bedrock fails or throttles by 12:30, fall back to another LLM key or fewer agents.
4. **Spike E (20 min):** can a phone on venue wifi open a port from the Coder workspace? If not, tunnel it or deploy the server outside and point the runner at that URL.
5. **Spike Archil (P2 or P4, name one now; it was due 11:30):** 20 parallel `disk.exec` with timings (ARCHIL-WIN.md step 1). Also: can the Coder workspace mount an Archil disk and run `archil checkpoints create`? Checkpoints and branches are CLI-only. If it can't, do those steps inside an Archil sandbox.

### The walking skeleton (target 1:30)
Scan QR -> agent spawns -> agent calls `read_news` and `withdraw` -> a dot moves on the screen. Stub everything else. Every stream then fills in behind a working path.

### Cut order if late
1. Disaster Shock (Headline alone carries the demo)
2. `deposit`
3. Fraud report, Oasis, the self-improving loop (already stretch)
4. Archil sandboxes -> `disk.exec` -> in-process, said honestly
5. Live agents down to 3 pre-started ones driven from the operator panel

## Sponsor fit
- **Coder:** every Depositor Agent runs in a Coder workspace on Bedrock. This is the real use the Coder prize asks for.
- **Archil:** the Bank's state lives on one disk, Futures are real parallel runs off it, and rewind and diff come from its checkpoints. See the diagram and ARCHIL-WIN.md.
- **MongoDB, You.com, Cognee, Oasis:** unchanged from BUILD-PLAN.

## Open questions for the team
- Who owns stream C?
- Is the product RUN (with the Bank Door as its front) or the Bank Door itself? This doc assumes RUN. "Bank Door" is a proposed name.
- How many live agents at once do we cap at (suggest 15)?
- Does a Customer get any control after the scan (a "pull my money" nudge to their agent), or only watch?
