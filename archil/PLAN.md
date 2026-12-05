# P2: Archil engine + thin RUN (`archil/`, `agent/`)

Owner: p2 (Mark). Works on the Coder workspace `mark-p2`. Branch `p2/archil`.

## Measured on the real team disk (`financehack`, dsk-000000000026c67e, aws-us-east-1), Dec 5 ~12:47
Raw output: `archil/MEASURED.json`. Re-run: `cd archil && npm run spike`.

| Primitive | How we call it | Measured |
|---|---|---|
| 1 serverless exec (node v24 + archil CLI v0.10.9 inside) | `disk.exec(cmd)` | ~110 ms total (38 queue + 72 run) |
| **20 parallel execs** (the 20 futures) | `Promise.all(20 × disk.exec)` | **all 20 in 1.75 s**; median 298 ms, p95 1.74 s (one slow tail), queue median 49 ms |
| Checkpoint | `archil checkpoints create /mnt/archil <name>` **inside** an exec | **15–20 ms** (exec around it ~135 ms) |
| Diff (same branch) | `GET /api/disks/{id}/checkpoints/{a}/diff/{b}` | 616 ms incl. 2× `503 checkpoint_not_flushed` retries; shows `bank/world.json` modified + `bank/decision.json` added |
| Branch from checkpoint (rewind) | `disk.createBranch({ name, fromCheckpoint })` (SDK, no CLI) | **11 ms** |
| Read state from branch | S3 `GET /{disk}.{branch}/bank/world.json` | 327 ms (first read) |
| Read state at checkpoint | S3 `GET /{disk}/bank/world.json?versionId=<cp>` | 16 ms |
| Sandbox with bank disk mounted | `createSandbox({ mounts:[{disk, path}] })` | create 1.4 s + first exec 0.29 s |
| Kill | `sb.stop()` + `sb.delete()` | stop 2.5 s, delete 14 ms |
| Replacement on same disk | `createSandbox` again | **506 ms to first exec**, reads the same state (0 lost) |

## What we learned (for the README table)
- Checkpoints don't need a mount token or a long-lived sandbox: the `archil` CLI is preinstalled in every exec microVM and the disk is already mounted.
- The TS SDK has `disk.createBranch()` (docs say CLI-only; SDK v1.19.0 has it).
- Diff returns `503 checkpoint_not_flushed` for ~0.5 s right after a checkpoint; retry every 250 ms.
- Diff is metadata only (sizes, modes); fetch contents via S3 (`?versionId=<cp>`) for the drawer preview.
- 20 parallel execs: one tail run took ~1.7 s while the rest were ~0.3 s. Stream each `future_done` as it lands rather than waiting for all 20.
- Stopping a disk-mounted sandbox takes ~2.5 s; the replacement boots in ~0.5 s. To make recovery fast on stage, start the replacement's create (it waits up to `queueMs` for the disk's exclusive mount) while the old one stops.
- Workspace is on the **Free plan** (5 concurrent sandboxes, 1,000 calls). One full demo run is ~25 exec calls. Ask Archil to upgrade workspace `RUN` before heavy rehearsal.

## Architecture
```
server (p4) ──calls──▶ archil/index.ts  `engine`
                         ├─ state.ts       world → bank/{world,accounts,feed,decisions}.json via putObject (off the 250 ms tick, debounced)
                         ├─ checkpoint.ts  exec "archil checkpoints create /mnt/archil <name>-<runId>"
                         ├─ futures.ts     20 × disk.exec("node /mnt/archil/runtime/future.mjs <move> <world> <runId>")
                         │                 → futures/<runId>/NN.json, emit future_done per result with real timing.totalMs
                         ├─ diff.ts        REST diff pre-brake→post-brake + S3 previews → archil_diff
                         ├─ worker.ts      RUN worker sandbox on the bank disk; kill = stop+delete, replacement created in parallel → archil_kill
                         └─ rewind.ts      createBranch(rewind-<runId>, from pre-headline-<runId>) → read world.json from branch → return World
agent/index.ts  pure + deterministic: detectSpike, patientZero, trustScore, honestyGate
```

## Order of work
1. ~~Spike~~ done (above).
2. `state.ts` + `checkpoint.ts` + engine hooks (`onShock`, `onDefense`). Needs p4 hook call sites.
3. `futures.ts` + `future.mjs` (stub `runFast` until p1 exports the real one).
4. `diff.ts`. 5. `rewind.ts`. 6. `worker.ts` kill test. 7. `agent/`.

## Requests
- **p4:** call `engine.onShock?.(world)` before `sim.injectHeadline`, and `engine.onDefense?.(world, "pre"|"post")` around `sim.applyDefense`; let `engine.rewind()` return the `World` to load (fall back to the in-memory clone if it returns nothing).
- **p1:** export a pure `runFast(world, move, scenario) → { survived, cashLeft, ticks, curve }` with no Node imports, so it can be bundled into `future.mjs`.
- **Team:** ask Archil (Hunter) to upgrade workspace `RUN` (org_3N3uza59ZI8DCaYCiVvN3REFb6K) off the Free plan.
