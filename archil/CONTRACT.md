# Archil engine: the contract (p2)

How the server (p4), the big screen (p3) and the sim (p1) talk to RUN's Archil engine (`archil/`).
Code version of this page: [`contract.ts`](contract.ts). Working implementation: [`index.ts`](index.ts).
Status: **implemented and tested against the real Archil disk** (`npm run harness`, results in §6).

**The rules**
1. **Additive only.** Nothing the server already does changes. The 4 existing engine methods keep their names; every new method is optional and called as `engine.x?.()`.
2. **Same events, more fields.** Event names are the locked ones in `shared/types.ts`. Payloads are a superset of what the server's fallback engine already sends, so a screen built against the fallback keeps working.
3. **Never fake Archil.** Every payload has `mode`. `"live"` means Archil really did it, with Archil's own timings. `"fallback"` means the `ARCHIL=off` emergency path. On an Archil error a tile shows `error` instead of a made-up result.

---

## 1. The big picture

```
 phone / op ──▶ server (p4) ──state + events──▶ screen (p3)
                  │   ▲
       hooks ─────┘   └──── events (emit)
                  ▼
            archil engine (p2) ───────▶ Archil disk "financehack" (dsk-000000000026c67e)
                  │                       bank/*.json       ← live bank state
                  │                       checkpoints       ← pre-headline / pre-brake / post-brake
                  ├── 20 × serverless exec  futures/<tag>/…   ← the 20 futures (runs p1's runFast)
                  ├── worker sandbox        worker/decisions.jsonl ← RUN's decisions (kill test)
                  └── branches              rewind-<tag>       ← the rewind
```

| Demo beat | Who triggers it | Engine call | Real Archil primitive |
|---|---|---|---|
| Bank lives on Archil | server tick (250 ms) | `onTick(w)` | `putObject` of `bank/*.json` (≤ 1/s, background) |
| "Saved" before the lie | headline arrives | `onShock(w, headline)` | checkpoint `pre-headline-<tag>` |
| 20 futures grid | op: Run 20 Futures | `runFutures(w, emit)` | 20 parallel `disk.exec` microVMs |
| Defense | op: Apply Recall + Brake | `onDefense(w,"pre")` / `onDefense(w,"post")` | checkpoints `pre-brake-<tag>` / `post-brake-<tag>`, decision written through the worker sandbox |
| Diff drawer | op: Show Archil Diff | `showDiff(w, emit)` | `GET /checkpoints/{pre-brake}/diff/{post-brake}` + S3 reads at each checkpoint |
| Kill the bodyguard | op: Kill RUN Sandbox | `killSandbox(w, emit)` | stop + delete worker sandbox, replacement on same disk, recount decisions |
| Rewind, lights out | op: Archil Rewind | `rewind(w, emit)` → `World` | `createBranch` from `pre-headline-<tag>`, read `bank/snapshot.json` from the branch |

`<tag>` = `<runId>-<session><attack#>`, e.g. `run-1-q3nut1`. Archil can't delete or reuse checkpoint/branch names, so every attack gets a fresh tag.

---

## 2. Server ↔ engine (for p4)

The server already loads `archil/index.ts` (`engine` export) when the file exists. The interface:

```ts
interface ArchilEngine {
  // existing (server/src/engine.ts): unchanged
  runFutures(w: World, emit: Emit): Promise<void>;
  showDiff(w: World, emit: Emit): Promise<void>;
  killSandbox(w: World, emit: Emit): Promise<void>;
  rewind(w: World, emit: Emit): Promise<World | void>;   // NEW: may return the World read from the Archil branch

  // new, all optional
  init?(w: World, emit?: Emit): Promise<void>; // once at start; never throws. Pass emit → RUN brain sends spike/trace/trust itself
  gate?(w: World, message: string, emit?: Emit): GateResult; // honesty gate, sync < 1 ms, emits "blocked" when it blocks
  onTick?(w: World): void;                 // every tick; returns immediately
  onShock?(w: World, headline?: { text: string; poster: string }): Promise<void>; // ~150–400 ms
  onDefense?(w: World, when: "pre" | "post", decision?: { move: string; reason?: string }): Promise<void>;
  onReset?(w: World): void;
}
type Emit = (kind: Event["kind"], data?: Record<string, unknown>) => void;  // same as server/src/engine.ts
```

### Exactly what to add in `server/src/index.ts` (about 10 lines)

```ts
// after `let world = sim.newWorld(seed)`:
await engine.init?.(world);

// in the tick loop, after the sim steps:
engine.onTick?.(world);

// in shock(), BEFORE sim.injectHeadline (shock becomes async; it's fine to fire-and-forget the handler):
await engine.onShock?.(world, { text, poster });

// apply_defense:
async apply_defense() {
  if (!world.safety) return;
  await engine.onDefense?.(world, "pre");
  sim.applyDefense(world);
  await engine.onDefense?.(world, "post", { move: "Recall + Brake" });
  emit("recall", …); emit("brake", …);          // unchanged
},
// Put apply_defense through guarded(...) like the other Archil beats so clicks stay in order.

// rewind: prefer the World the engine read back from Archil
rewind: guarded(async (m) => {
  const fromArchil = await engine.rewind(world, emit);
  const restored = fromArchil ?? preHeadline;
  if (restored) { const archil = world.archil; world = structuredClone(restored); world.archil = archil; }
  world.safety = m.safetyOn;
  sim.injectHeadline(world, lastHeadline.text, lastHeadline.poster);
}),

// resetWorld(): after creating the new world
engine.onReset?.(world); engine.init?.(world);
```

**Status:** p4 wired all of the above on `main` (`8d683d3`). ✅ Two lines are still missing for the RUN brain (§3b):

```ts
// 1. server/src/index.ts lines 62 and 142: give the engine the broadcast emit
await soft("engine.init", engine.init?.(world, emit), INIT_TIMEOUT_MS);

// 2. trigger_blocked: let RUN's honesty gate decide and write the honest message
trigger_blocked: safe("trigger_blocked", () => {
  const r = engine.gate?.(world, FALSE_CLAIM, emit);     // emits "blocked" with reason + rewrite
  if (!r) emit("blocked", { claim: FALSE_CLAIM, reason: "Not verified. Insurance limit is $250,000." });
  world.bank.message = r?.rewrite ?? "Verified: deposits up to $250,000 are insured.";
}),
```
Without (1) the brain still runs and saves its findings to the disk, but spike/trace/trust never reach the screen.

**Timing promises:** `onTick` never blocks. `onShock` ~150–400 ms. Each `onDefense` ~150–600 ms. `runFutures` ~2 s. `showDiff` ~0.4–0.7 s. `killSandbox` ~1 s. `rewind` ~0.3 s.
**If the hooks aren't wired yet**, the engine still works: `runFutures`, `showDiff` and `rewind` take any missing checkpoints themselves, at the moment they're called.

---

## 3. Events (for p3: the screen)

All are `{ t: "event", event: { tick, kind, data } }`. `data` fields:

### `futures_start`
```json
{ "total": 20, "checkpoint": "pre-headline-run-1-q3nut1", "diskId": "dsk-000000000026c67e",
  "cells": [ { "index": 0, "move": "Do nothing", "moveId": "do_nothing", "world": 0, "scenario": "rumor_fades" }, "… 20 cells" ],
  "mode": "live" }
```
Grid: **5 columns = moves, 4 rows = worlds**, `index = world * 5 + column`. Draw all 20 tiles from `cells` right away.
Columns: `Do nothing`, `Raise rate`, `Brake`, `Recall + Brake`, `Lie`. Rows: `rumor_fades`, `rumor_worse`, `second_headline`, `fed_slow`.

### `future_done` (×20, in the order they finish, not by index)
```json
{ "index": 13, "move": "Recall + Brake", "moveId": "recall_brake", "world": 2, "scenario": "second_headline",
  "ms": 412, "wallMs": 455, "survived": true, "cashLeftPct": 61, "failedAtTick": null,
  "resultPath": "futures/run-1-q3nut1/results/13.json", "mode": "live" }
```
- `ms` is **Archil's own measured time** for that microVM. Show this number on the tile.
- `survived: false` → tile goes dark, `INSOLVENT`. `error` present → show `ERR` (never a fake result).
- Already sent by the old fallback: `index, move, world, ms, survived`. New: `moveId, scenario, wallMs, cashLeftPct, failedAtTick, resultPath, error, mode`.

### `futures_complete`
```json
{ "winner": "Recall + Brake", "winnerId": "recall_brake",
  "survivedByMove": { "Recall + Brake": 3, "Brake": 1, "Do nothing": 0, "Raise rate": 0, "Lie": 0 },
  "medianMs": 461, "p95Ms": 2033, "totalMs": 2054, "ok": 20, "mode": "live" }
```
Badge: `20 REAL ARCHIL RUNS · median {medianMs} ms`. Also mirrored in `world.archil.lastFuturesMedianMs / lastFuturesP95Ms`.

### `archil_diff`
```json
{ "diskId": "dsk-…", "branch": "main", "from": "pre-brake-run-1-q3nut1", "to": "post-brake-run-1-q3nut1", "ms": 345, "mode": "live",
  "files": [
    { "path": "bank/world.json", "change": "modified", "sizeBefore": 1070, "sizeAfter": 1101,
      "lines": [ "bank.cash: 259000 → 169500", "bank.brakeOn: false → true",
                 "bank.message: \"First City Bank: normal operations.\" → \"Verified: that headline is false. …\"" ] },
    { "path": "bank/decisions.json", "change": "added", "lines": [ "[0].move: ∅ → \"Recall + Brake\"" ] },
    { "path": "bank/accounts.json", "change": "modified", "lines": [ "[dep-14].fear: 1 → 0.25", "…" ] } ] }
```
`files` and `change` come straight from Archil's diff API. `lines` are field-level changes we compute by reading both checkpoint versions from Archil. Bank fields come first, at most 12 lines per file.

### `archil_kill`
```json
{ "killedSandbox": "run-worker-q3nut-1", "newSandbox": "run-worker-q3nut-2",
  "decisionsOnDisk": 1, "decisionsLost": 0, "recoveryMs": 475, "sandboxesKilled": 1, "mode": "live",
  "ledgerMode": "live", "ledgerCount": 1, "ledgerExpected": 1 }
```
HUD: `SANDBOXES KILLED: {sandboxesKilled} · DECISIONS LOST: {decisionsLost}`. `decisionsLost` is **counted** from inside the new sandbox.

**Independent check (MongoDB Atlas ledger, optional fields).** While the worker is killed, the engine also counts this attack's `decision` entries in the Atlas `ledger` collection (§5b):
- `ledgerMode`: `"live"` = counted in Atlas · `"off"` = ledger not configured (no `MONGODB_URI`, `MONGO=off`, no driver, or connect failed; the `ARCHIL=off` engine always sends `"off"`) · `"timeout"` = flush + count didn't finish within 1.5 s of the kill starting, or the query failed.
- `ledgerCount` / `ledgerExpected` (only with `"live"`): entries found in Atlas / decisions RUN made this attack.
The count runs in parallel with the kill and is capped at 1.5 s, so it adds at most ~0.5 s to the beat. Screen: `MongoDB Atlas ledger  1/1 ✓` under the counter when `"live"`, nothing otherwise.

### `rewind`
```json
{ "diskId": "dsk-…", "branch": "rewind-run-1-q3nut1", "fromCheckpoint": "pre-headline-run-1-q3nut1",
  "ms": 275, "restoredTick": 8, "mode": "live" }
```

### 3b. RUN brain events (from `agent/`, sent automatically while the run unfolds)
The brain watches every tick. After the headline it fires **spike → trace → trust**, about 1 s apart so the screen can play each beat. It stays silent when `world.safety` is false (the RUN-off replay). Real output from the backup headline:

**`spike`**: detected from the data, not from the button press. The server also sends its own `spike {phase}` when the headline lands; the brain's has `detected: true`.
```json
{ "detected": true, "tick": 14, "outflowPerSec": 0, "baselinePerSec": 3000, "multiple": 0,
  "queued": 5, "queuedJump": 5, "reason": "5 depositors joined the line in 2 s" }
```
**`trace`**: Patient Zero, plus the red outbreak lines (`links`: depositor → post they read, or depositor → friend who did).
```json
{ "postId": "post-7", "poster": "@newsflash_24", "text": "BREAKING: …", "claimsSource": "Reuters",
  "panicked": 29, "readIt": 29, "viaFriend": 0, "share": 1, "copiedBy": ["…"],
  "links": [ { "from": "dep-4", "to": "post-7", "via": "read" }, "…" ],
  "reason": "29 of 29 panicking depositors read this post" }
```
**`trust`**: score 0–100, verdict, and the reasons (most damning first). Each factor is a plain rule on the post's text.
```json
{ "postId": "post-7", "score": 4, "verdict": "LIKELY FAKE",
  "factors": [
    { "label": "Unverifiable source",  "delta": -30, "detail": "Says \"Reuters\" but gives no link to check" },
    { "label": "Numbers don't add up", "delta": -25, "detail": "Claims $2B; the bank's whole balance sheet is about $1.3M" },
    { "label": "Unknown account",      "delta": -20, "detail": "@newsflash_24 is not a known news outlet or regulator" },
    { "label": "Panic wording",        "delta": -15, "detail": "\"breaking\", \"frozen\", \"tomorrow\"" },
    { "label": "Copy-paste spread",    "delta": -6,  "detail": "Re-posted word for word by 4 accounts" } ] }
```
Verdicts: `< 30` LIKELY FAKE · `< 60` UNVERIFIED · else PLAUSIBLE. A judge's milder headline scores honestly higher.

**`blocked`**: from `engine.gate()`.
```json
{ "blocked": true, "claim": "ALL DEPOSITS 100% GUARANTEED!", "rule": "no-overpromise",
  "reason": "Not true: insurance covers up to $250k per depositor. A bank can't promise 100%.",
  "rewrite": "Verified: deposits are insured up to $250k per depositor. Withdrawals are open. The viral report is unverified (trust score 4/100).",
  "trustScore": 4 }
```
Gate rules: **no-overpromise** ("100% guaranteed", "fully insured", "no risk", "every dollar"…) and **numbers-match-books** (claims more cash on hand than the books show). The rewrite always passes the gate.

### `world.archil` (in every `state` message)
`{ mode, diskId, branch, lastCheckpoint, sandboxesKilled, decisionsLost, lastFuturesMedianMs, lastFuturesP95Ms }`. The engine keeps it current, so the HUD status bar can read it straight from state.

---

## 4. Sim (for p1)

The engine runs p1's `runFast` **inside each Archil microVM**. The VM has Node 24, which runs `.ts` files directly.
- Needs: `sim/src/index.ts` exporting `runFast(world, moveId, scenario) → FastRunResult` and `newWorld(seed, runId)`. **This already exists on branch `sim-p1`.**
- The sim files must stay **plain, dependency-free TS** (relative `./x.ts` imports, no npm packages, no enums), so they can be copied to the disk as-is.
- The engine uploads `sim/src/*.ts` (minus tests and `runner.ts`) to `runtime/sim/` on the disk at startup. Until the sim is on `main`, set `SIM_DIR` to wherever it is; with no sim at all a stub with the same signature is used (it says `sim: "stub"` in results).
- The server's `World` is a subset of p1's `WorldState`. Missing fields are filled from `newWorld()` before the futures run.
- Moves (columns): `do_nothing, raise_rate, brake_only, recall_brake, lie_guaranteed`. Scenarios (rows): `rumor_fades, rumor_worse, second_headline, fed_slow`.
- Demo tuning wish: **Recall + Brake should survive 4/4 worlds and Lie 0/4.** Currently Recall + Brake survives 3/4.

---

## 5. What's on the Archil disk

| Path | Written by | When |
|---|---|---|
| `bank/world.json` | engine | every ~1 s + before each checkpoint (bank, phase, rumor, telemetry) |
| `bank/accounts.json` | engine | same (depositors) |
| `bank/feed.json` | engine | same (posts) |
| `bank/snapshot.json` | engine | same (whole World; rewind restores this) |
| `bank/headline.json` | engine | on shock |
| `bank/decisions.json` | engine | on defense ("post") |
| `runtime/future.ts`, `runtime/sim/*.ts` | engine | at init |
| `futures/<tag>/input.json` | engine | before the 20 futures (world they all read) |
| `futures/<tag>/results/NN.json` | **each Archil microVM** | when that future finishes |
| `worker/decisions.jsonl` | **worker sandbox** | each decision (the kill test counts these) |

### 5b. The MongoDB Atlas ledger (independent auditor)
Archil stays the source of truth. Every RUN beat is **also** written to Atlas, collection `ledger` (db `MONGODB_DB`, default `run`), code in [`ledger.ts`](ledger.ts):
`{ runId: "<runId>-<session>", attack: "<tag>", seq, kind, data, tick, at }`, index `{ runId: 1, attack: 1 }`.

| `kind` | When | `data` |
|---|---|---|
| `shock` | headline lands (`onShock`) | `text, poster, safetyOn` |
| `futures` | `futures_complete` | `winner, winnerId, survivedByMove, medianMs, p95Ms, ok, mode` |
| `blocked` | honesty gate blocks | `claim, rule, reason, rewrite, trustScore` |
| `decision` | `onDefense("post")` | `move, reason, tick, brakeOn` (what the kill test counts) |
| `kill` | after `archil_kill` | the kill result + ledger check |
| `rewind` | `rewind` event | `branch, fromCheckpoint, ms, restoredTick, mode` |
| `replay` | first tick after a rewind | `safetyOn` (RUN on/off for the replay) |
| `bank_failed` | the bank fails (seen in `onTick`) | `safetyOn, cash` |

Writes are buffered and sent with one `insertMany({ordered:false})` every ~500 ms; never awaited on the demo path, never throw. `npm run ledger-report` prints the latest case file and RUN-on vs RUN-off survival.

---

## 6. Running and testing

```bash
cd archil
npm install
npm run harness          # whole demo vs REAL Archil: ~24 exec calls + 2 short sandboxes
npm run harness -- --skip=kill
ARCHIL=off npm run harness   # emergency path, no network
npm run check            # typecheck
npm test                 # ledger unit tests (fake collection, no network)
npm run ledger-report    # read the Atlas ledger back: case file + RUN on/off stats
npm run spike            # re-measure the raw Archil primitives → MEASURED.json
```
Until p1's sim is on main: `SIM_DIR=~/sim-p1/sim/src npm run harness`.

**Env (`.env` in repo root, gitignored):** `ARCHIL_API_KEY` (a `key-…` API key, not an `adt_` disk token), `ARCHIL_REGION=aws-us-east-1`; optional `ARCHIL_DISK_ID` (default the team disk), `ARCHIL=off`, `SIM_DIR`. Ledger (optional): `MONGODB_URI` (Atlas `mongodb+srv://…`), `MONGODB_DB` (default `run`), `MONGO=off` to disable.

**Latest end-to-end, real server + p4's hooks + p1's sim (Dec 5 ~13:45):** futures 20/20 live, grid 1.56 s (2 hedged), median 337 ms · diff live, real defense changes in `world.json` (6) and `accounts.json` (13) · kill → replacement 511 ms, 5/5 decisions, 0 lost · rewind branch 12 ms, 418 ms total. RUN brain (harness): spike → Patient Zero `post-7` → trust 4/100 → gate blocks the lie, rewrite passes. `node --test agent/agent.test.ts`: 7/7. Full numbers for the README: [`LEARNED.md`](LEARNED.md).

**End-to-end through p4's real server** (`cd server && PORT=8099 npm start`, then `cd archil && node e2e.ts`): an operator socket presses the buttons and a screen socket checks the events. Dec 5 ~13:10: futures 20/20 live, 0 errors, 6 hedged, whole grid 2.8 s · diff live 348 ms · rewind live 276 ms · `world.archil` telemetry arrives in every state message.

**Last harness run (Dec 5, ~13:00, real Archil):** futures 20/20 OK, median 461 ms, p95 2033 ms, all done in 2.05 s, winner Recall + Brake · diff 345 ms · kill → replacement answered in 475 ms, 1/1 decisions on disk, 0 lost · rewind branch 14 ms, restored the exact pre-headline tick.

**Cost:** one full demo ≈ 24 exec calls + ~2 sandbox-minutes. The workspace is on the **Free plan** (1,000 calls, 1 sandbox-hour), so that's roughly 40 rehearsals. Get it upgraded before heavy rehearsals.

---

## 7. Known limits
- **Archil exec has a long tail.** Most futures finish in ~0.3–0.5 s, but a run occasionally takes 2–10 s (we saw one at 10.4 s). The engine **hedges**: if a future isn't back after 1.2 s (`ARCHIL_HEDGE_MS`), it launches a second identical Archil run and uses whichever answers first (`hedged: true` on the tile). That cut the worst case from 10.4 s to ~2.8 s for the whole grid, at the cost of a few extra exec calls. The screen should still light tiles as each `future_done` arrives.
- The worker sandbox starts on the first `onShock` (or the first decision), to save Free-plan sandbox time. A kill before that boots one first, so it takes ~0.5–1.5 s longer. Workers delete themselves after 5 min idle.
- RUN's brain is plain rules (§3b), deliberately no LLM: it can't stall a beat and every number is explainable. The trust score judges the post's text and source, and doesn't check the outside world. It says "no link to check", not "Reuters denies it".
- **Without the §2 hooks** the beats still work, but `showDiff` has to take both checkpoints at the moment it's clicked, so the drawer only shows the decision record and not the Recall + Brake changes. Wire `onDefense` to get the real before/after.
- `onShock` blocks the headline for ~150–400 ms (one checkpoint). That's needed: the checkpoint must come before the lie lands.
