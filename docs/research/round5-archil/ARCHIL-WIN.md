# >>> FINAL ARCHIL PLAN — UNLIMITED USAGE EDITION (Dec 5, 12:00 PM) <<<

> **NOTE (Dec 5, p2's spike): the workspace `RUN` was measured on the Free plan (5 concurrent sandboxes, 1,000 tool calls), not unlimited. Confirm with Hunter before relying on the banner below.**
>
> **UPDATE: WE HAVE UNLIMITED ARCHIL USAGE TODAY.**
> Ignore all earlier free-tier limits (5 concurrent sandboxes, 1,000 serverless calls, 1 sandbox hour, call-counting, rehearsing in `ARCHIL=off`).
> **Go ALL-IN on real Archil primitives** — 20 real concurrent sandbox forks / parallel runs, real checkpoints, real diff, live Kill-the-Bodyguard sandbox kill test, real rewind branch, and **unlimited rehearsals on REAL Archil**.

## The 6 Unmistakable Archil Beats (Build All 6, Show All 6 Live on Screen)
1. **15-min spike first (P2):**
   - Create the shared bank Archil disk (`bank-disk`).
   - Benchmark **both** 20 parallel `base.fork({name})` sandboxes AND 20 parallel `disk.exec` Firecracker runs; log median/p95 ms and pick whichever feels snappiest and most reliable for the live 3D grid!
   - Inside a Linux Archil sandbox: mount disk, test `archil checkpoints create`, `archil branches create --from-checkpoint`, and REST diff (`GET /api/disks/{id}/checkpoints/{from}/diff/{to}?branch=`).
   - Log every real ms for the on-screen HUD and README.
2. **R1 (CENTERPIECE): 20 Futures = 20 REAL concurrent Archil runs** (`sandbox.fork()` across 20 concurrent sandboxes OR 20 parallel `disk.exec` microVMs — no concurrency cap!). Each applies 1 of 5 bank moves × 4 world scenarios against the bank disk, writes `/futures/NN/result.json`, and streams its **real measured `ms`** straight onto the glowing 5×4 3D futures grid.
3. **R2 (REWIND → LIGHTS OUT): Checkpoint before the headline → rewind on a new Archil branch:**
   - Before the fake headline lands, create `pre-headline-<runId>` (unique per run; checkpoints/branches cannot be deleted).
   - For the finale, create a real branch `archil branches create <DISK_ID> rewind-<runId> --from-checkpoint pre-headline-<runId>`, load the exact pre-headline state (via mount or S3 `GetObject` with `versionId=<checkpoint>`), flip RUN OFF, and replay until the bank lights go out.
4. **R3 (FORENSICS): Real Archil Diff:**
   - Checkpoint `pre-brake-<runId>` and `post-brake-<runId>` **on the same branch**.
   - Call `GET /api/disks/{id}/checkpoints/{from}/diff/{to}?branch=` (retry loop on `503 checkpoint_not_flushed`), read changed file contents via S3/disk, and display the real diff in the big screen's slide-in Diff Drawer.
5. **R4 (TELEPORT-STYLE SHOWSTOPPER): Live Kill-the-Bodyguard Test:**
   - RUN's worker runs in a real Archil sandbox mounted to the shared bank disk.
   - Click **"KILL RUN SANDBOX"** live on stage -> terminate that sandbox for real -> boot a replacement attached to the same disk -> resume immediately -> HUD increments `SANDBOXES KILLED: 1 · DECISIONS LOST: 0`.
6. **R5 (README PROOF): "What we learned about Archil" table:**
   - Real measured timings (median/p95 for 20 parallel runs, checkpoint ms, branch ms, diff ms, kill recovery ms) + real technical surprises we hit during the build (Teleport's winning format).

## Technical Gotchas (Still True Even With Unlimited Usage!)
- **Checkpoint creation needs a mounted disk; branch creation does not.** `archil checkpoints create <mountpoint> <name>` runs against a mounted Linux disk (no Windows mount client). Branches can be made from Node with `(await archil.getDisk(id)).createBranch({ name, fromCheckpoint })` (used in Archil's own benchmark script), or with `archil branches create`. Running it inside `disk.exec(...)` works: p2's spike measured 15-20 ms, and `disk.createBranch` took 11 ms (see `archil/PLAN.md`, `archil/MEASURED.json`). No long-lived sandbox is needed for checkpoints. *(Corrected Dec 5 from the docs and p2's spike.)*
- **A sandbox fork isolates only its root disk.** Mounted disks (like `bank-disk`) are shared with every fork. For truly isolated futures use disk branches (see "Refinements" below), or write only to `/futures/NN/`.
- **Mount `bank-disk` with `conditional: true` in sandboxes and exec.** The default mount is exclusive; if that sandbox dies uncleanly its whole-disk lock stays until `archil mount --force` or `disk.revokeDelegation()`. `fsync` every decision-log write.
- **`stop()` is graceful, not a crash.** For "Kill the Bodyguard", `kill -9` the worker process (or `proc.kill()` on an exec), then show the replacement reading the same disk. Do not present a clean stop as a crash.
- **Serverless limits:** 5 min per command, 100 KiB command length, 4 MiB output per stream. Default exec image may not have Node; if needed pass `baseImage: "node:22"` and warm it before the demo (custom images boot on demand and show a higher `queueMs`).
- **Run the server in the disk's region** (`aws-us-east-1`); Archil's 82 ms exec figure includes ~40 ms of internet round trip.
- **Unique names every run:** checkpoints and branches cannot be deleted, so suffix every name with `runId` (e.g., `pre-headline-1764954000`).
- **Stop before forking a mounted sandbox:** a sandbox with mounted disks must be stopped before `sandbox.fork()` or you get `409 sandbox_fork_mounted`.
- **Same-branch diff only + flush retry:** diff only compares two checkpoints on the same branch, can briefly return `503 checkpoint_not_flushed` (add a 250ms retry loop), and returns metadata only (fetch contents via S3/disk for the UI preview).
- **Keep the 250ms visual tick in server memory** while syncing checkpoints/state to Archil off the hot path so the 3D screen stays butter-smooth 60fps.
- **Emergency switch only:** keep `ARCHIL=off` ONLY in case venue Wi-Fi dies completely on stage. With unlimited usage, ALWAYS develop and rehearse with `ARCHIL=on`!

## DON'T (Judges Spot Fake Archil Instantly)
- Never use Archil as just a passive log while real state lives only elsewhere.
- Never compute the 20 futures locally and pretend they were Archil runs.
- Never run 20 fake branch labels inside one local process.
- Never quote Archil's marketing numbers (13ms / 33ms / 90ms) — ALWAYS display our own measured ms!
- Never fake `archil diff` with a local JSON diff.
- Never name-drop features we didn't actually invoke.

## The 30-Second Stage Line (Archil Showstopper)
> "Your fake headline just hit. Before RUN touches the bank, watch: 20 real parallel Archil futures fan out off the bank's live Archil disk — [X] ms median, nothing mocked. Watch the dying futures go dark while Recall + Brake survives 4 of 4 worlds. Here's the real Archil diff of the exact bytes that defense changed on disk. Now let's kill RUN's live Archil sandbox mid-crisis — replacement attaches to the same disk, 0 decisions lost. And because we checkpointed the Archil disk right before your headline, we branch back to that exact millisecond, turn RUN off, and watch the bank die."

---

## Reference: Why This Wins Archil ($20k credits + Mac mini)
- **Hunter Leath (@jhleath, Archil founder) is judging today.** His post this morning: *"how you store that data and how you enable your agents to access it will determine how well your agents perform."*
- **Past Archil Hackathon Winners (Nov 10 SF):**
  - **Best Use of Archil — Teleport:** One shared Archil disk as the sole state; killed machines mid-run with 0 work lost; live kill dashboard; README with tested "What we learned about Archil" table.
  - **Best Overall — Model Derby:** Parallel forked Archil sandboxes racing live while the audience participates.
  - **Technical Execution — Day Route Planner:** One branch/fork per candidate plan with live fork timeline, measured fork ms, and storage saved vs full copies.
- **RUN combines ALL THREE winning patterns** into one cinema-grade 3D live demo:
  1. Shared disk + live sandbox kill test (**Teleport**)
  2. 20 real parallel futures + audience participation (**Model Derby**)
  3. Live fork telemetry + real diff + measured timings (**Day Route Planner**)

## Key SDK & CLI Calls (`npm i disk`, Node 22.19+)
- **Env:** `ARCHIL_API_KEY`, `ARCHIL_REGION=aws-us-east-1`
- **Disk & Serverless Exec:**
  - `npx disk create bank-disk` / `archil.getDisk(id)`
  - `disk.exec("node /mnt/archil/run-future.mjs ...")` (returns real `timing`)
  - `disk.getObject(key)` / S3 `GetObject` with `versionId=<checkpoint>`
- **Sandboxes & Forking:**
  - `const sb = await archil.createSandbox({ name, baseImage, vcpuCount, memSizeMiB })`
  - `await sb.exec("...")`
  - `const child = await sb.fork({ name: "future-7" })` *(stop first if a disk is mounted)*
- **Checkpoints, Branches & Diff (inside Linux sandbox with disk mounted):**
  - `archil checkpoints create <MOUNT_OR_DISK> pre-headline-<runId>`
  - `archil branches create <DISK_ID> rewind-<runId> --from-checkpoint pre-headline-<runId>`
  - `GET /api/disks/{id}/checkpoints/{from}/diff/{to}?branch=<branch>` (or `archil diff`)

---

## Refinements (research pass, Dec 5) — approved to make the Archil judge say "wow"

Everything here is sourced from docs.archil.com / archil.com. Items marked SPIKE are unverified until run on our account.

### Priority order
1. **R1 upgrade — 20 futures as real copy-on-write branches.** One checkpoint (`pre-futures-<runId>`), then 20 branches (`disk.createBranch`, ~33 ms each, can be fired in parallel). Each future writes only to its own branch. Screen shows the live fork tree (`archil branches list --json`) and a "storage: X MB vs Y MB if copied" counter. Archil's own example: 1 checkpoint + 50 branches = 1.7 s and 350 GiB, vs hours and ~5,100 GiB for copies. Read results back through the S3 bucket `dsk-…<branch>` (no mount needed). SPIKE: can `disk.exec` mount a branch? If not, run each future on the shared disk under `/futures/NN/` with `conditional: true` and keep branches for the rewind beat only.
2. **Scrubbable crisis timeline.** Checkpoint about once a second (`run-<id>-t<sec>`, ~13 ms, copy-on-write, names can't be deleted). The screen reads `world.json` at any second with S3 `GetObject?versionId=<checkpoint>`; branch only for the final RUN-off replay. Checkpoint creation runs on the worker (mounted disk), off the 250 ms tick.
3. **Scale the futures far past 20 (only after the plan upgrade is confirmed).** On the Free plan one full demo run is about 25 calls, so a 1,000-run fan-out would use the whole 1,000-call monthly cap in one go. Futures are seeded and deterministic, so run 5 moves x N seeded worlds as N parallel `disk.exec` calls (docs: hundreds in parallel, thousands on request). HUD shows `survived X/1000`, p50 and p95 of `timing.queueMs` / `timing.executeMs`. The 5x4 grid stays as a window onto the full run. Ramp 20 -> 100 -> 500 -> 1000 in the spike; handle 429s with retry. "Unlimited" is not in the public docs, so confirm the ceiling with Archil staff before relying on 1000.
4. **Kill things for real.** `proc.kill()` on 5 of the running futures mid-write, rerun, show identical results. Bodyguard kill via `kill -9` on the worker sandbox's process. Honest guarantee: `fsync`'d writes survive, unflushed ones are best-effort.
5. **One disk per judge.** On QR join, `createDisk` for that judge's agent (~10 ms) and store their state and headline there. HUD: `DISKS CREATED LIVE: n`. Archil's own best practice is "a disk is the unit of isolation".
6. **The screen reads from Archil.** The audit panel reads `world.json` over the strongly consistent S3 API. End with a QR to a read-only share URL (max 7 days) of the audit trail.
7. **README = bug report + benchmark.** Teleport-style "What we learned" table with our own p50/p95 (exec, checkpoint, branch, diff, kill recovery), plus a one-command `bench.sh` Archil staff can rerun.

### Spike checklist
Done by p2 (Dec 5 12:47, real team disk; numbers in `archil/MEASURED.json`):
- [x] `disk.exec` works (~110 ms); node v24 and archil CLI v0.10.9 are in the default exec image.
- [x] `archil checkpoints create` inside exec: 15-20 ms. `createBranch`: 11 ms. Diff with retry: 616 ms. Read at checkpoint via `versionId`: 16 ms. Read from branch: 327 ms first read.
- [x] 20 parallel execs: 1.75 s total, median 298 ms, p95 1.74 s (one slow tail). Stream each `future_done` as it lands.
- [x] Kill and replacement: stop 2.5 s, replacement 506 ms to first exec, same state, 0 lost.

Still open:
- [ ] 100 and 500 parallel `exec` (needs a plan upgrade first); record p50/p95 and error rate.
- [ ] Can `exec` or a sandbox mount a branch (`archil mount --branch`) so futures are isolated by branch?
- [ ] Sandbox with a `conditional` mount: `fsync` write, `kill -9` the worker process (not `stop()`), start a replacement, read back.
- [ ] Per-judge `createDisk` timing from the server.

### Integration gaps (p2 already asked p4 for the first two hooks in `status/p2.md`; the event-name mismatch still needs a decision in status/decisions.md)
- `Engine` (server/src/engine.ts) has no hooks for the pre-headline, pre-brake and post-brake checkpoints or for persisting `world.json`. Add `onShock(world)`, `onDefense(world, phase)`, `persist(world)`.
- `rewind` in server/src/index.ts restores `structuredClone(preHeadline)` from RAM. It should restore the `World` read back from the rewind branch.
- Event names differ: shared/types.ts emits `futures_start / future_done / futures_complete`, but screen/src/store.ts handles `forks`, `decision`, `report`. P3 and P4 need to agree.

### Prize facts
- Public Holiday Hackathon (Dec 3-14, winners Dec 22): 9 prizes = Mac mini, 3 headphones, 5 x $2,000 credits ($10,000 total). Entry needs: built on Archil, public GitHub repo with README, public YouTube demo, X post tagging @archildata with #ArchilHolidayHack. `START-HERE.md` says "$20k credits"; that does not match the public page (may be a separate sponsor prize at the on-site event; unconfirmed).
- Free plan caps: 5 concurrent sandboxes, 1,000 tool calls, 5 disks of 10 GB, no external mounts. Developer ($10/mo min) gives 20 sandboxes.
