# How RUN can win Best Use of Archil today

> **UPDATE (Dec 5, 12:00 PM) — UNLIMITED ARCHIL USAGE CONFIRMED:**
> All Free-tier cap warnings below (5 concurrent sandboxes, 1,000 serverless calls, 1 sandbox hour, counting calls, asking Hunter for credits, rehearsing in `ARCHIL=off`) **no longer apply**. We have **unlimited Archil usage** today — go straight to 20 real concurrent Archil sandbox forks / parallel runs, real checkpoints, real diff, live Kill Test, real rewind branch, and unrestricted rehearsals on live Archil! See `ARCHIL-WIN.md` for the updated active plan.

## 1. The answer

Make Archil the place where RUN's bank lives and the engine behind its "test 20 futures" step, not a log store bolted on at the end.

- **Before the headline:** the bank's state goes on one Archil disk and we take a checkpoint.
- **When the headline lands:** RUN fans out 20 futures as 20 parallel Archil runs on that state. Serverless exec is the minimum version. Real sandbox forks are the stretch.
- **On screen:** a live fork tree, the measured milliseconds, and the Archil diff of what the winning brake changed.
- **The close:** we "rewind the run" from the checkpoint and replay it with the brake on.

This matches what Archil pushes (fork a base, run each approach, score, keep the winner) and what the past Best Use winner did (Archil as the only state, a destructive test, honest "what we learned" notes).

The main risks are plan limits and missing APIs. The free tier allows 5 concurrent sandboxes. Checkpoint and branch creation are CLI-only. So we need a serverless-exec path and a Mongo fallback, and we should ask Hunter Leath about limits at 11:00.

## 2. Ranked recommendations

### R1. Run "20 forked futures" as 20 real Archil runs from one checkpoint, with a live fork tree
- **What to build:**
  - Put bank state (balances, agent memory, event log) as files on one Archil disk.
  - When the headline lands, fan out 20 `disk.exec` calls in parallel. Each future applies one policy (no brake, brake at X%, recall plus brake, and so on) and writes `/futures/NN/result.json`.
  - Show each future's `timing {totalMs, queueMs, executeMs}` on the 3D screen as a growing tree.
  - Stretch: replace the exec calls with `base.fork({name})` across 20 sandboxes.
- **Why this works:**
  - It is Archil's own pattern. The official "Parallel agents" guide says: fork a prepared base per approach, run, score, keep the winner, delete the rest ([guide](https://docs.archil.com/guides/agents/parallel-agents.md)).
  - Archil's blog wants checkpoint/branch treated as agent transactions ([post](https://archil.com/post/building-file-system-transactions-for-agents)).
  - Day Route Planner won Technical Execution with a live fork timeline ([repo](https://github.com/kolumba-ai/archil-day-route-planner)).
- **Limits that shape the design:**
  - Serverless exec runs "hundreds of commands in parallel" per disk. Its median cold start is 82 ms, or 331 ms for the first call on a new disk. Each command can run for up to 5 minutes ([serverless docs](https://docs.archil.com/compute/serverless-execution.md)).
  - Sandbox concurrency is 5 on Free, 20 on Developer ($10 minimum) and 250 on Team ([billing](https://docs.archil.com/administration/billing.md)).
  - Free tier has a hard cap of 1,000 serverless calls. That is about 50 rehearsals at 20 futures each ([pricing](https://archil.com/pricing)).
- **Expected effect:** this is the centerpiece. It makes Archil the mechanism behind RUN's main decision.
- **Confidence:** medium. **Effort:** medium.

### R2. Checkpoint before the headline, then "rewind the run" and replay with the brake
- **What to build:** checkpoint the disk just before the judge's headline. After the crash, create a branch from that checkpoint and replay with RUN's brake on.
- **How it works in Archil:** there is no restore command. Rewind means creating a new branch from the old checkpoint (`archil branches create <DISK_ID> <NAME> --from-checkpoint <CP>`) and reading it by mount or through S3 `GetObject` with `versionId=<checkpoint>` ([CLI](https://docs.archil.com/reference/archil-cli.md), [branches](https://docs.archil.com/concepts/branches-and-checkpoints.md)).
- **Watch out:**
  - `archil checkpoints create` needs a mounted disk.
  - There is no Windows mount client, and macOS needs version 26+ with over 100 ms latency ([macOS](https://docs.archil.com/mounting/macos.md)).
  - So run the checkpoint step inside a Linux sandbox or on a Linux machine, and call the CLI from Node.
- **Expected effect:** gives a strong second beat ("same bank, same lie, brake on, bank survives") with low extra build risk once R1 exists.
- **Confidence:** medium. **Effort:** small to medium.

### R3. Show a real diff of what the winning brake changed
- **Use:** the diff endpoint `GET /api/disks/{id}/checkpoints/{from}/diff/{to}?branch=` or the `archil diff` CLI ([diff API](https://docs.archil.com/api-reference/disks/checkpoint-diff.md)).
- **Constraint:** both checkpoints must be on the same branch. Diff before-brake against after-brake on the winning branch. Do not diff the winner against a loser.
- **Gotchas:**
  - It can return 503 `checkpoint_not_flushed`, so retry.
  - Results are metadata only. Read file contents through S3.
- **Expected effect:** visible, checkable proof that the state change is real. Archil judges will recognise their own primitive.
- **Confidence:** medium. **Effort:** small.

### R4. Run a kill test and write a "What we learned about Archil" section with measured numbers
- **What to do:**
  - On stage, kill one future mid-run, then show it resumes or the result stays intact because state was fsync'd to the disk.
  - In the README, list our own timings and every surprise we hit.
- **Why:**
  - Teleport, the Best Use winner, made the shared Archil disk the swarm's only state. It reported 50 machines killed with 0 work lost, plus a table of tested behaviours: the rename race, `link()` returning the wrong contents, directory listings cached for up to 5 minutes, and data surviving SIGKILL after fsync ([repo](https://github.com/arnxv0/teleport)).
  - Those numbers are self-reported, but the format clearly worked.
- **Confidence:** medium. **Effort:** small.

### R5. Ask Archil staff about limits at 11:00, and run a 30-minute spike before building UI
- **Why:** no hackathon-credit mechanism is documented. The limits page says most limits "can be raised" through support@archil.com ([limits](https://docs.archil.com/reference/limits.md)).
- **The ask:** "Can our account get 20+ concurrent sandboxes today?" A yes unlocks real sandbox forks. A no means serverless exec carries the demo.
- **Confidence:** high that this is worth doing. **Effort:** small.

### Lower priority, only if ahead of schedule
- **Patient Zero as commits on Archil serverless git.** The git SDK (`repos.create`, `commit`, `fork`, `compare` with patch) is in preview ([git SDK](https://docs.archil.com/git/sdk.md)). Wow 7, risk 4. The commit file format is unclear.
- **War-room audit log with one checkpoint per incident.** Wow 5, risk 2.

These rankings are design judgement, not sourced.

### Hour-by-hour split for 4 people
| Time | Person A (Archil infra) | Person B (sim and agents) | Person C (3D screen) | Person D (README, demo, fallback) |
|---|---|---|---|---|
| 11:00–11:30 | Talk to Hunter about limits. Spike: create disk, run one `disk.exec`, one sandbox fork, one CLI checkpoint and branch, one diff. Log the ms numbers. | Move bank state to files (JSON per agent, ledger, events). | Fork-tree component with dummy data. | Mongo/in-memory fallback switch (`ARCHIL=off`). |
| 11:30–1:30 | 20-way fan-out with results collected from `/futures/NN`. | Future runner script: one policy per future, writes a result. | Tree driven by live exec timings. | Start a timing log in code (timestamps, not guesses). |
| 1:30–3:00 | Checkpoint before headline, rewind branch, diff call. | Replay with brake on the rewound state. | Diff panel and "rewind" button. | Draft the README Archil section. |
| 3:00–3:45 | Stretch: sandbox forks if the cap was raised, plus kill test. | Tune so futures visibly diverge. | Polish the reveal. | Record a backup demo video, twice. |
| 3:45–4:30 | Fill in measured numbers, freeze code. | Rehearse. | Rehearse. | Submit by 4:30. |

### The 20-second demo moment
> "Judge, your headline just hit. Before RUN does anything, watch." Twenty branches grow out of one point on the screen: "These are 20 real Archil runs off the bank's disk, each [X] ms. Nothing is mocked." They finish and one turns green: "Brake at 18% with the recall wins." Click: "Here's the Archil diff of exactly what that brake changed on disk." Click: "And because we checkpointed before your headline, we rewind the whole bank and replay it with the brake on. Same lie, bank survives."

### README section to ship ("How we use Archil")
- **The bank lives on one Archil disk.** Balances, the 40 agents' memory and the event log are files on that disk. There is no other source of truth in Archil mode.
- **Checkpoint before every headline,** named uniquely per run because checkpoint names must be unique and cannot be deleted.
- **20 futures = 20 parallel Archil runs** (serverless exec, or sandbox forks if enabled). Measured: median [__] ms, p95 [__] ms, end to end [__] s.
- **Rewind = a new branch from the pre-headline checkpoint.** Measured: [__] ms.
- **Diff of the winning future:** before-brake vs after-brake checkpoint on the same branch. Example output pasted in.
- **Kill test:** we killed [__] futures mid-run. Results lost: [__].
- **What we learned about Archil.** Fill this table with what actually happened to us, for example: diff only works within one branch; checkpoint creation needs a mount; no Windows mount client; `checkpoint_not_flushed` on an early diff; branches can't be deleted.
- **Fallback:** `ARCHIL=off` runs the same logic on Mongo. Say this honestly.

## 3. What the best Archil projects actually do

- **Teleport (Best Use of Archil, Nov 10 SF):**
  - One shared Archil disk is the only state, with no queue, database or coordinator.
  - Each agent runs in its own sandbox. Leases renew every 5 seconds. Every step gets an fsync'd checkpoint, and fixes are applied on an Archil branch.
  - Demo: a dashboard where you click a machine to kill it, plus a 3.5-minute video.
  - README: a tested-behaviour table and a results table (S&P 500 run: all 50 machines replaced, 0 work lost, 178 duplicate claims blocked) ([repo](https://github.com/arnxv0/teleport)).
  - The winners list itself comes only from a secondhand LinkedIn repost ([source](https://www.linkedin.com/in/anthonyjgibbs/)).
- **Day Route Planner (Technical Execution):**
  - One base sandbox is checkpointed, then forked per simulation as copy-on-write branches. The README claims "35 to 50 microVMs per request" forked "in about a second".
  - It keeps the 4 best plans and deletes the rest.
  - A Technical tab shows a live timeline of checkpoints, forks, fork times and storage written compared with full copies ([repo](https://github.com/kolumba-ai/archil-day-route-planner)).
  - Its Archil mode is optional (`PLANNER_ROUTES=sandboxes`). The README shows no static logs for its numbers, though it lists a sandbox test runner.
- **The common pattern:**
  - Archil carries the core state or the fork engine.
  - The claim is shown destructively or at scale.
  - The Archil primitive is visible in the UI.
  - The README says what was actually tested.
- **What Archil says it wants:**
  - The file system as the agent's state ([post](https://archil.com/post/the-file-system-is-the-agent)).
  - Share the environment, not copies ([post](https://archil.com/post/agents-share-environments-not-data)).
  - Checkpoint and branch as transactions, with merge still listed as future work ([post](https://archil.com/post/building-file-system-transactions-for-agents)).
- **What Archil criticises:** "data islands", "point solutions from 10 different providers", and zipping file systems to S3. A project that uses Archil as a side log while state lives elsewhere cuts against this.
- **Closest outside precedent for "N futures from one fork point":** WorldFork, a tree view of child simulations with injected events ([repo](https://github.com/james-gui/WorldFork)). We only saw search descriptions of it. No fork-based bank-run demo was found anywhere, so RUN would be first.
- **Research backing for RUN's comms step:** LLM bank-run models exist ([arXiv 2602.15066](https://arxiv.org/abs/2602.15066)). Personalised reassurance reduces withdrawal intent ([Kazinnik](https://papers.ssrn.com/abstract=4656722)). Both support RUN's honesty-gated messaging step.

## 4. Where the evidence disagrees, and what we don't know

- **Which primitive Archil favours is unclear.** Best Use went to a disk-as-only-state design (Teleport, no forks or diff). The fork-heavy project won Technical Execution. Our plan covers both: disk as state, and forks for futures.
- **Speed numbers conflict.** The docs say checkpoint is about 13 ms and branch about 33 ms ([docs](https://docs.archil.com/concepts/branches-and-checkpoints.md)). The sandbox launch post says about 90 ms ([post](https://archil.com/post/introducing-persistent-sandboxes)). No sandbox fork or boot time is published. Only quote numbers we measured ourselves.
- **TypeScript gaps:**
  - No TS SDK or REST call is documented for creating a checkpoint or branch. Those are CLI-only.
  - Diff has REST. Sandbox `fork()` has TS.
  - There is no merge or restore anywhere, and branches and checkpoints can't be deleted.
- **Fork gotcha:** forking a running sandbox once paused the source for about 19 seconds and returned a 504. The SDK now pauses, forks from the checkpoint, then resumes ([PR #74](https://github.com/archil-data/archil-sdk/pull/74)). Sandboxes with mounted disks must be stopped before forking (409 `sandbox_fork_mounted`).
- **Things we could not confirm:**
  - "Instant File Synchronization" (Dec 4) does not appear in Archil's docs or changelog. The Dec 2 git launch post was not retrieved. Don't name either on stage unless Hunter does.
  - How $20k credits map to a plan, or whether the cap can be lifted today.
- **Judging format is unknown:**
  - The page lists one 13-judge panel including Hunter Leath, submission at 4:30, finalist demos at 5:00 and awards at 7:00 ([Luma](https://luma.com/financehack)).
  - It publishes no prize list, rubric, demo length, or whether sponsor prizes come only from finalists.
  - Plan for a short live demo and a README that stands on its own.
- **Event details that differ from our brief:**
  - Oasis is not a listed sponsor, so don't pitch the "Oasis war room" as a sponsor integration.
  - Monk is a sponsor and judge. It is not confirmed as the venue, which is listed only as "Flatiron District".
- **Not found:** Model Derby's repo, the runners-up's repos, and any past tokens& winners or judging rationale.

## 5. Cheap experiments to run before building

1. **11:00–11:30 API spike** (decides R1's path):
   - Create a disk and run one `disk.exec`, logging `timing`.
   - Fire 20 `disk.exec` in parallel and log the median, p95 and any errors.
   - Try 6 sandbox forks to see whether the Free cap of 5 really blocks.
   - **Pass:** 20 parallel execs finish in under ~2 seconds with no errors. **Fail:** fall back to fewer futures or Mongo.
2. **Checkpoint/branch/diff path:**
   - Inside a Linux sandbox, mount, create a checkpoint, `archil branches create --from-checkpoint`, write a file, checkpoint again, then call the REST diff.
   - **Pass:** the diff shows the file. Log every step's ms for the README.
3. **Ask Hunter or Archil staff one question:** "Can we get 20 concurrent sandboxes on our account today?" The answer decides whether real sandbox forks are in scope.
4. **Call budget check:** count serverless calls per rehearsal. With the 1,000-call free cap, keep a running counter and switch rehearsals to Mongo mode once real-Archil runs are proven.
5. **Fallback drill:** at 3:30, set `ARCHIL=off` mid-demo and confirm the screen still runs. Record the backup video while Archil mode is working.

### What would make our use look superficial
- **Archil is only a log or audit dump** while the real bank state lives in Mongo or memory.
- **The futures are computed locally** and merely saved to Archil afterwards.
- **Branch names with no real compute,** for example 20 labels but one process.
- **Speed numbers quoted from Archil's docs** (13/33/90 ms) instead of our own timings.
- **A cross-branch "diff" that is really a local JSON compare** presented as Archil diff.
- **Naming launches we didn't use,** such as Instant File Synchronization or git hosting, when we never called them.
- **No README section, or one with no measured numbers or surprises.** The Holiday Hackathon rules ask entrants to explain their Archil use in the README and video ([page](https://archil.com/holiday-hackathon)), which suggests Archil values this.
- **Spreading state across many vendors,** the "point solutions" problem Archil criticises.