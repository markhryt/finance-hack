# What we learned about Archil (measured, ready for the README)

All numbers are ours, measured on our team disk `financehack` (`aws-us-east-1`, **Free plan**) from a Coder workspace on Dec 5. Raw spike output: [`MEASURED.json`](MEASURED.json). Not Archil's marketing numbers.

## How RUN uses Archil (exactly these calls, nothing else)
| Beat | Archil call |
|---|---|
| Bank state | `disk.putObject` of `bank/*.json` (≤ 1/s, off the 250 ms tick) |
| Checkpoints | `disk.exec("archil checkpoints create /mnt/archil <name>")` |
| 20 futures | 20 parallel `disk.exec("node runtime/future.ts …")` (serverless microVMs, **not** `sandbox.fork()`) |
| Diff | `GET /api/disks/{id}/checkpoints/{from}/diff/{to}` + S3 `GET …?versionId=<checkpoint>` |
| Kill test | `createSandbox` (disk mounted) → `stop()` + `delete()` → `createSandbox` again |
| Rewind | `disk.createBranch({ name, fromCheckpoint })` + S3 `GET` from bucket `<disk>.<branch>` |

## Measured
| What | Measured | Runs |
|---|---|---|
| One serverless exec | ~110 ms total (≈38 ms queue + 72 ms run) | spike |
| **20 futures, whole grid, with hedging** | **1.55 s, 1.56 s, 2.05 s, 2.85 s** | 4 full demo runs |
| 20 futures, per run | median 300–460 ms, p95 0.9–2.0 s | same |
| 20 futures, worst single run without hedging | **10.4 s** (others ~0.4 s) | 1 run |
| Checkpoint | 15–20 ms inside the VM; 58–67 ms round trip from our server | ~15 |
| Diff API | 77–616 ms (the slow ones include `503 checkpoint_not_flushed` retries) | 5 |
| Branch from checkpoint | **11–31 ms** | 5 |
| Rewind total (branch + read bank back) | 275–418 ms | 5 |
| Sandbox with disk mounted, first boot | ~1.4 s to created, +0.3 s first command | spike |
| Replacement sandbox on the same disk | 420–494 ms to created | 4 |
| **Kill → replacement answered** | **475–511 ms, decisions lost: 0** (recounted from inside the new sandbox) | 3 |
| Stopping a disk-mounted sandbox | ~2.5 s (we don't wait for it: replacement boots in parallel) | spike |
| Cost of one full demo | ≈ 25–30 serverless calls + ~1 sandbox-minute | — |

## Surprises (what we'd tell the next team)
1. **Checkpoints don't need a mount or a sandbox.** The docs say checkpoint creation needs a mounted disk. Every serverless exec VM already has the disk at `/mnt/archil` and the `archil` CLI preinstalled, so one exec is one checkpoint.
2. **The TypeScript SDK has `disk.createBranch()`**, although the docs present branching as CLI-only (SDK `disk` v1.19.0).
3. **Exec has a long tail.** Most runs take ~0.3 s, a few take 2–10 s. Firing a second identical run after 1.2 s and taking the first answer ("hedging") brought the 20-run grid from 10.4 s to under 3 s, for a few extra calls.
4. **Diff right after a checkpoint returns `503 checkpoint_not_flushed`** for ~0.5 s; retrying every 250 ms works. Diff is metadata only, so we read both versions through S3 `?versionId=<checkpoint>` to show field-level changes.
5. **Old state leaks between runs.** The disk keeps everything, so files from the previous rehearsal (e.g. a decision log) showed up in the next run's diff. We now reset per-attack files at the headline.
6. **Checkpoint and branch names can't be deleted or reused.** Every attack gets a fresh tag (`<runId>-<session><n>`).
7. **Stopping a mounted sandbox is slow (~2.5 s), booting one is fast (~0.45 s).** For a fast kill-and-recover, boot the replacement in parallel; its mount waits for the old one to release the disk.
8. **API key vs disk token:** `adt_…` tokens are per-disk access tokens and get `401` on the API; the SDK needs a `key-…` key from the console's API Keys page.
9. **Free plan is generous:** the console's Usage page shows 10,000,000 serverless calls, 100,000 vCPU-hours and 400,000 GiB-hours per period (we had assumed 1,000 calls). After a day of building: 229 calls, 0.42 vCPU-hours.
10. **Sandbox mounts can't overlap.** A sandbox whose mount overlaps another live sandbox's write mount fails with *"A force mount will revoke any other delegations…"*. A worker left over from a restarted server (still inside its 5-min idle TTL) broke our kill test that way. Fix: each server process mounts its own sibling folder (`workers/<session>`); sibling folders mount side by side in ~450 ms.
