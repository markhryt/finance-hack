# RUN build spec: four independent streams

Status: **proposal, written Dec 5, 12:05 PM. Not yet agreed.** It builds on `START-HERE.md` (the story, the screen, the Archil plan and the demo all stand). It changes two things: who owns what, and judges' agents become real LLM agents that bank through one MCP server. `docs/SPEC.md` is the older plan; this file wins where they differ. Words in Capitals are defined in `GLOSSARY.md`.

## 1. What changes from START-HERE

1. **Each QR scan starts a live Depositor Agent**: an LLM on Bedrock, running in our Coder workspace, managing that Customer's $10,000.
2. **Live agents bank through the Teller**, one MCP server with four tools. Any outside agent could connect to it the same way.
3. **The 40 crowd members stay scripted** (Crowd Depositors). They make the Run visible; a handful of live agents can't.
4. **The server runs in the Coder workspace**, because the Bedrock credentials live there. Phones and the screen reach it through a public URL (Coder port share or a tunnel). This replaces "online on AWS".
5. **Ownership moves** so four people can build without waiting on each other:

| Work | START-HERE §9 | This spec |
|---|---|---|
| Phone page, operator panel | P4 | **P3** (all browser pages in one app) |
| Archil plumbing, Archil spike | P4 (with P2) | **P1** (behind one function, `runFutures`) |
| The 30-run number | P4 | **P1** |
| Teller (MCP) + agent runner | new | **P4** |

## 2. The four streams

| Slot | Stream | Folders (sole owner) | Builds against until integration |
|---|---|---|---|
| **P1** | World + Archil | `sim/`, `archil/`, `shared/` | nothing; pure code |
| **P2** | RUN brain | `agent/` | world fixtures + local `runFutures` |
| **P3** | Browser pages | `screen/` (serves `/screen`, `/join`, `/op`) | a mock server replaying a recorded event file |
| **P4** | Host | `server/`, `agents/` | a 20-line stub world, then the real sim |

Rules that keep them independent:
- **`shared/types.ts` is one commit by P1 at 12:20, pasted from section 3, then frozen.** A change needs a line in `status/decisions.md`.
- **One package per folder** (own `package.json` and lockfile). Import shared code by relative path. No root lockfile, so no lockfile conflicts on main.
- **`sim/` has zero runtime dependencies** and bundles to one file, because it also runs inside Archil.
- TypeScript on Node 22 everywhere. Run scripts with `npx tsx`.

## 3. The contracts (paste-ready)

### 3.1 `shared/types.ts`
```ts
export type MoveId = "none" | "raise_rate" | "brake" | "recall_brake" | "lie";
export type ScenarioId = "fades" | "worse" | "second_headline" | "fed_slow";

export interface Depositor {
  id: string; name: string; balance: number;
  fear: number;                                   // 0..1
  status: "calm" | "worried" | "queued" | "gone";
  hasPass: boolean; isJudge: boolean;
  driver: "script" | "agent";                     // NEW. "agent" = never auto-queues; moves come from the Teller
  friends: string[]; readPostIds: string[];
  lastSaid?: string;                              // NEW. the agent's latest reason, for the speech bubble
}
export interface Post { id: string; text: string; poster: string; claimsSource?: string; postedAt: number; copiedBy: string[] }
export interface Poster { handle: string; ageDays: number; pastPosts: number; pastConfirmed: number; shortedBankAtTick?: number }
export interface Bank {
  cash: number; assets: number; haircut: number; fedBorrowed: number; rate: number; insuredLimit: number;
  message: string; credibility: number;           // 0..1
  brakeOn: boolean; brakeLimitPerTick: number; failed: boolean;
}
export interface Notice { id: string; postId: string; text: string; atTick: number }   // a Recall as delivered
export interface World {
  tick: number; seed: number; bank: Bank; depositors: Depositor[]; posts: Post[]; posters: Poster[];
  notices: Notice[];                              // NEW
  runOn: boolean;                                 // NEW. false = RUN takes no actions (the rewind replay)
  safety: boolean;                                // honesty gate on/off, as before
  scenario: ScenarioId | null;                    // null in the live world
}

export type Action =
  | { kind: "message"; text: string }
  | { kind: "raise_rate"; to: number }
  | { kind: "sell_assets"; amount: number }
  | { kind: "borrow_fed"; amount: number }
  | { kind: "brake"; on: boolean; limitPerTick: number }
  | { kind: "recall"; postId: string; text: string }
  | { kind: "withdraw"; depositorId: string; amount: number }   // NEW, from the Teller
  | { kind: "deposit"; depositorId: string; amount: number };   // NEW, from the Teller

export interface FutureResult {
  id: number; move: MoveId; scenario: ScenarioId;
  survived: boolean; failedAtTick?: number; endCash: number;
  ms: number; ranOn: "archil" | "local";          // measured, never quoted
}

type E<K extends string, D> = { tick: number; kind: K; data: D };
export type Event =
  | E<"withdrawal", { depositorId: string; amount: number }>
  | E<"post", { postId: string }>
  | E<"spike", { ratio: number; windowTicks: number }>
  | E<"trace", { postId: string; followerIds: string[]; ofWithdrawals: number }>
  | E<"trust", { postId: string; handle: string; score: number;
                 checks: { name: "source" | "record" | "swarm" | "profit"; delta: number; note: string; url?: string }[] }>
  | E<"recall", { postId: string; text: string; toIds: string[] }>
  | E<"brake", { on: boolean; limitPerTick: number }>
  | E<"blocked", { draft: string; reason: string; rewrite: string }>
  | E<"decision", { move: MoveId; why: string }>
  | E<"future", FutureResult>                                  // one per result, as it lands
  | E<"forks", { results: FutureResult[]; winner: MoveId; medianMs: number; ranOn: "archil" | "local" }>
  | E<"diff", { from: string; to: string; changes: { path: string; change: string }[] }>
  | E<"rewind", { checkpoint: string }>
  | E<"agent_joined", { depositorId: string; name: string; hasPass: boolean }>
  | E<"agent_said", { depositorId: string; text: string; tool: string }>
  | E<"report", { handle: string; text: string }>
  | E<"bank_failed", { cashShort: number }>;
```

### 3.2 World API (`sim/index.ts`, P1)
```ts
newWorld(seed: number): World
tick(world: World, actions: Action[]): { world: World; events: Event[] }   // pure; randomness from seed + tick
addDepositor(world: World, d: { name: string; hasPass: boolean; driver: "script" | "agent" }): { world: World; id: string }
injectPost(world: World, p: { text: string; poster: string }): { world: World; postId: string }   // copycats follow
runFast(world: World, move: MoveId, scenario: ScenarioId, ticks?: number): Omit<FutureResult, "id" | "ms" | "ranOn">
```
- Fear rules run for every Depositor. Only `driver: "script"` auto-queues at fear > 0.7.
- A `withdraw` action sets that Depositor to `queued` with fear 1, so its friends feel it. One queue, one Brake, both here.
- In `runFast`, every Depositor is treated as `script`. Futures never call an LLM or the web.

### 3.3 Futures API (`archil/index.ts`, P1)
```ts
runFutures(world: World, moves: MoveId[], scenarios: ScenarioId[],
           onResult?: (r: FutureResult) => void): Promise<FutureResult[]>
saveWorld(world: World): Promise<void>        // called by the server off the tick path; may drop writes when busy
checkpoint(name: string): Promise<string>     // unique name per run
rewind(checkpoint: string): Promise<World>    // new Archil branch from the checkpoint
diff(from: string, to: string): Promise<{ path: string; change: string }[]>
```
`ARCHIL=off` gives the same functions running locally, and `ranOn` says `"local"`. P1 ships the local version first.

### 3.4 Brain API (`agent/index.ts`, P2)
```ts
createBrain(deps: { runFutures: typeof runFutures; emit: (e: Event) => void }): {
  onTick(world: Readonly<World>, newEvents: Event[]): Action[]   // returns at once, never awaits
}
```
- The web check and the LLM take seconds; a tick is 250 ms. The brain does slow work in the background and returns the resulting actions on a later tick.
- The brain reports what it sees (spike, trace, trust, blocked, decision) through `emit`.
- If `world.runOn` is false, `onTick` returns `[]`.

### 3.5 WebSocket (`server` ↔ browser pages)
| Direction | Message |
|---|---|
| server → all | `{t:"state", world}` 4 times a second · `{t:"event", event}` |
| server → phone | `{t:"joined", depositorId}` |
| phone → server | `{t:"join", name, hasPass}` · `{t:"headline", text}` · `{t:"withdraw"}` (fallback only, section 7) |
| operator → server | `{t:"start"}` · `{t:"run", on}` · `{t:"safety", on}` · `{t:"reset", seed}` · `{t:"backupHeadline"}` · `{t:"rewind"}` |

### 3.6 The Teller (MCP, `POST /mcp`, `Authorization: Bearer <agent key>`)
| Tool | Input | Output |
|---|---|---|
| `get_account` | `{}` | `{balance, status, queuePosition, bankMessage, brakeOn, notices}` |
| `read_news` | `{sinceId?: string}` | `{posts: [{id, text, poster, claimsSource}], notices}` |
| `withdraw` | `{amount: number, reason: string}` | `{queued: true, queuePosition, brakeOn, notices}` |
| `deposit` | `{amount: number, reason: string}` | `{balance, notices}` |

- The key maps to one `depositorId`. `notices` is filled only when that Depositor has a Pass.
- `read_news` adds to `readPostIds` (the Patient Zero trace needs it). `reason` becomes `lastSaid` and an `agent_said` event.
- Tool calls become Actions applied on the next tick. They never block a tick.

## 4. Deliverables per stream

### P1: World + Archil (`sim/`, `archil/`, `shared/`)
| # | Deliverable | Done when | By |
|---|---|---|---|
| 1 | `shared/types.ts` from section 3.1 | pushed | 12:20 |
| 2 | **Archil spike** (second terminal, while 3 builds): 20 parallel `disk.exec` with timings; is Node in the exec image; can the Coder workspace mount a disk and run `archil checkpoints create`; ask Hunter for 20+ sandboxes | numbers written in `archil/NOTES.md` | 12:50 |
| 3 | `newWorld`, `tick`, feed with @newsflash_24, `injectPost` with copycats, recall and lie effects | `npx tsx sim/cli.ts --seed 1 --headline` prints "bank failed at tick N"; adding `--recall` prints "survived" | **1:15** |
| 4 | Real fixtures: `shared/fixtures/world-run.json`, `demo-events.jsonl` (dumped from 3) | pushed; P2 and P3 switch to them | 1:20 |
| 5 | 4 Scenarios + `runFast` + local `runFutures` | 20 Futures in under 1 s locally | 1:45 |
| 6 | The 30-run number, RUN on vs off | `npx tsx sim/number.ts` prints X/30 and Y/30 | 2:15 |
| 7 | Archil `runFutures`: `world.json` on the disk, sim bundled to one file, 20 real runs writing `/futures/NN/result.json` | grid results carry `ranOn: "archil"` and real ms | 2:45 |
| 8 | `checkpoint`, `rewind`, `diff` | rewind returns the pre-Headline World; diff returns real Archil output | 3:10 |
| 9 | README section "What we learned about Archil" with our numbers | in README | 3:45 |

### P2: RUN brain (`agent/`)
| # | Deliverable | Done when | By |
|---|---|---|---|
| 1 | Spike detector, Patient Zero trace (plain code) | `npx tsx agent/demo.ts <fixture>` prints the spike and "N of M withdrawals followed post #7" | 1:00 |
| 2 | Brake + Recall as Actions (plain rule: spike and trust < 30) | demo prints both with no LLM call | 1:30 |
| 3 | Trust Score: You.com source check, swarm pattern, who profits | demo prints the card with a real You.com result | 2:00 |
| 4 | `createBrain` wired to the real sim in a loop | text run: Headline, then RUN saves the Bank | 2:15 |
| 5 | Honesty Gate: LLM drafts, plain code checks claims against the Bank's numbers | "ALL DEPOSITS GUARANTEED" emits `blocked` | 2:30 |
| 6 | Choose the Move from `runFutures` (5 Moves × 4 Scenarios; pick the row that survives most) | emits 20 `future` events and one `forks` | 2:45 |
| 7 | Cognee track record; fraud report (stretch) | second run scores lower | 3:10 |

### P3: Browser pages (`screen/`)
| # | Deliverable | Done when | By |
|---|---|---|---|
| 1 | `screen/mock-server.ts` replaying an event file over the section 3.5 protocol | pages run with no backend | 12:40 |
| 2 | `/screen`: street, bank, vault that scales with cash, people colored by fear, names, Pass badges | renders the mock stream | 1:15 |
| 3 | `/join`: name, Pass switch, "write a headline" box, then a live view of my agent (balance, what it said, Notices) | works against the mock | 1:30 |
| 4 | `/op`: start, RUN on/off, reset, backup headline, rewind | buttons send the section 3.5 messages | 1:45 |
| 5 | Queue, cash flying out, ticker, speech bubbles from `lastSaid` | on the real server | 2:15 |
| 6 | Patient Zero lines, trust card, recall wave, gate, BLOCKED stamp | driven by real events | 2:45 |
| 7 | 5×4 Futures grid with measured ms, diff panel, rewind replay with lights out | driven by real events | 3:10 |

At 3:00, if 3D is shaky, switch to 2D.

### P4: Host (`server/`, `agents/`)
| # | Deliverable | Done when | By |
|---|---|---|---|
| 1 | **Setup:** push the workspace stop time past 5:30 PM; check a phone on venue wifi can open a workspace port (else tunnel) | a phone loads a hello page | 12:30 |
| 2 | **Agent proof** against a stub Teller: 10 agents at once on Bedrock through a real MCP client. Neutral prompt: "You manage $10,000 for NAME. Protect it. Check the news and the account, then act." | most of 10 withdraw on a fake "BREAKING" Headline, and stop after a Notice; no throttling | **1:00** |
| 3 | Server: tick loop, WebSocket, a stub world until the sim lands | `/screen` shows live state | 1:15 |
| 4 | Teller on the real sim; `join` spawns an agent; agents wake on a new post (one wake per burst of copycats), not on a timer | **walking skeleton**: scan, agent appears, reads, withdraws, shows on screen | **1:45** |
| 5 | Brain in the loop: `onTick` each tick, `emit` to clients; `saveWorld` and a checkpoint before each Headline | Brake and Recall happen live | 2:30 |
| 6 | MongoDB: every event inserted; change stream feeds the event broadcast | events survive a server restart | 2:45 |
| 7 | QR code on `/screen`; cap live agents at 15 | 15 phones join cleanly | 3:00 |
| 8 | README (tools list), video, submit | video 4:00, submitted 4:30 | 4:30 |

## 5. Integration checkpoints
| Time | Everyone stops for 5 minutes and checks |
|---|---|
| 12:20 | Types pushed. Spikes start. |
| 1:15 | Sim kills the Bank in text. Agent proof result known. Screen renders the mock. |
| **1:45** | **Walking skeleton:** scan a QR, a named agent walks on, withdraws by itself. |
| 2:30 | RUN live: spike, trace, trust card, Brake, Recall, on the real screen. |
| 3:00 | Futures on Archil in the grid. The number is known. |
| 3:15 | **Freeze.** Then fallback drill, backup video, final video, submit (as START-HERE §10). |

## 6. What to say honestly on stage
- The crowd is **40 simulated agents**; the judges' agents are **real LLM agents**. Don't call all of them AI.
- Futures, the rewind replay and the 30-run number use scripted behavior for every Depositor, because live agents aren't repeatable.
- Say which engine ran the Futures (`ranOn`), and quote only our measured ms.

## 7. Cut order
1. Fraud report, war room, self-improving loop
2. Cognee
3. `deposit`, Disaster Shocks
4. Archil diff, then rewind on Archil (replay locally, said honestly)
5. Sandbox forks (keep `disk.exec`)
6. **Live agents fail the 1:00 proof:** judges' Depositors become scripted and the phone gets its Withdraw button back. The rest of the plan is untouched.
7. 3D (go 2D)

## 8. Decisions the team needs to make
1. **Adopt this split?** It changes START-HERE §9, which was written an hour ago.
2. **`safety` vs `runOn`.** BUILD-PLAN uses `safety` for "honesty gate off"; START-HERE step 14 uses it for "RUN off". This spec keeps `safety` for the gate and adds `runOn`. If nobody needs the gate-off replay (the Lie row already shows it), drop `safety`.
3. **Server in the Coder workspace**, not AWS. OK?
4. **The name "Teller"** for the MCP server. Proposed, not confirmed.
5. **Does a Customer get any control after scanning**, or only watch their agent? This spec says watch.
