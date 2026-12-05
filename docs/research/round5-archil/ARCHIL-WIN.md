# >>> FINAL ARCHIL PLAN — UNLIMITED USAGE EDITION (Dec 5, 12:00 PM) <<<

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
- **Checkpoint & branch creation are CLI-only** (`archil checkpoints create`, `archil branches create --from-checkpoint`) and require a mounted Linux disk (no Windows mount client). Run these CLI commands inside a persistent Linux Archil sandbox called from Node.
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
