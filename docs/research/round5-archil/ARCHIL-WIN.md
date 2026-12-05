# How to win Best Use of Archil ($20k credits + Mac mini) (Dec 5, 11:20 AM research)

## 1. Who judges and what they love
- **Hunter Leath (@jhleath) is Archil's founder, and he is AT OUR HACKATHON TODAY.**
  - His post this morning: "value clearly flows from the data. **how you store that data and how you enable your agents to access it will determine how well your agents perform**." https://x.com/jhleath/status/2129233910164795777
  - Talk to him. Show him RUN early, and ask what he'd love to see.
- **What Archil has shipped and pushed this week** (use these, they're fresh):
  - **Instant File Synchronization** (launched Dec 4): many agents share one disk, and changes appear for everyone right away. https://x.com/archildata/status/2128911393214832900
  - **Serverless git repos** (Dec 2): "10x faster pushes than GitHub", forks of any size in about a second (copy-on-write). https://x.com/jhleath/status/2128158395127775566
  - **Branches and checkpoints:** a checkpoint takes about 13 ms and a branch about 33 ms, whatever the size. `archil diff` between checkpoints works like git diff. https://docs.archil.com/concepts/branches-and-checkpoints.md
  - **Sandbox forking:** Firecracker microVMs forked from one base sandbox in about a second.
  - **Big themes:** shared state for agent swarms ("people buying NAS boxes to sync agent state"), stateless agents with the disk as the only state, and merging branches for parallel agent work.

## 2. Who won Archil's own hackathon (Nov 10, SF) and why
Source: Hunter's winners thread https://x.com/jhleath/status/2120594709706117562
| Prize | Project | What it did with Archil |
|---|---|---|
| **Best Overall + Most Creative** | **Model Derby** | 6-8 AI models race the same hidden challenge, **each in its own fork of one Archil sandbox, while the crowd bets live** |
| **Best Use of Archil** | **Teleport** https://github.com/arnxv0/teleport | **All agent state on one shared Archil disk.** When a sandbox dies, the agent "teleports" to another and continues. 50 agents checked 503 S&P 500 companies, **all 50 machines were replaced mid-run, and zero work was lost.** The dashboard has a "click a machine to kill it" 3D view. |
| **Technical Execution** | **Day Route Planner** https://github.com/kolumba-ai/archil-day-route-planner | **One disk branch per candidate plan**, 35-50 sandboxes forked from one base in about a second. A "Technical" screen shows a live timeline of forks, fork times, and **storage written compared with full copies** |
| Honorable mentions | SusAgent, Dry Run, Bites the Data, StegoArena, R2-Debug | "innovative ways for agents to **branch/fork and do more in parallel**" |

**The pattern that wins:**
1. **Archil is the core, not a logging add-on.** Remove Archil and the project can't work.
2. **Forks and branches as the main mechanic**, visible on screen. Model Derby and our "20 futures" are almost the same idea, and it won Best Overall.
3. **Shared disk = the only state.** Kill machines live and prove nothing is lost (Teleport).
4. **Real measured numbers:** fork ms, machines killed, work lost = 0, storage vs a full copy.
5. **A "What we learned about Archil" section** in the README, with real tests of its behavior (Teleport did this and found real edge cases). Builders love this, because it's useful feedback for them.
6. **A crowd taking part live** (Model Derby's betting) = our judges on their phones.

## 3. Archil-native RUN: what to change
Today Archil only does "git history + futures" for us. Make it the backbone:

1. **The bank lives on one Archil disk.** The ledger, depositors, news feed and decisions are all files on one shared disk. The server and RUN are stateless.
2. **The news feed is a file on the shared disk, and the stampede is literally instant file sync.** 40 depositor agents watch `/feed/`. When the judge's headline lands, Instant File Sync shows it to every agent at once. **Archil's newest feature IS how the run spreads** in our demo, and RUN's recall goes out the same way, just as fast.
3. **Checkpoint every tick** (about 13 ms) = a **time machine for the bank**. Scrub back to any second of the run.
4. **20 futures = 20 real Archil branches/forks** from the live checkpoint, one sandbox each if credits allow (otherwise disk branches + serverless exec). On screen, a technical panel shows fork time per branch and "storage written vs 20 full copies" (Day Route Planner).
5. **The safety-off replay is a real branch** from the checkpoint just before the headline: "RUN on" vs "RUN off" from the same moment. **`archil diff`** between the two shows exactly what RUN did differently (forensics).
6. **"You can't kill the bodyguard"** (Teleport): judges get a "kill RUN's server" button. RUN's machine dies mid-attack, a new one picks up from the disk within seconds, and nothing is lost. Show "machines killed: 3, decisions lost: 0".
7. **Audit repo on Archil git:** every decision is a commit. A regulator can **fork the whole incident in about 1 second** and replay it. A push webhook posts to the Oasis war room.
8. **README section "What we learned about Archil":** the measured fork/checkpoint times, plus any surprises.

## 4. Who does what (changes to BUILD-PLAN)
- **P4:** World state as files on an Archil disk (mount or the files API); checkpoint every tick; kill-and-resume; audit git repo + webhook.
- **P2:** futures = Archil branches/forks (keep in-process `runFast` as the fallback); RUN on/off replay branches; `archil diff` forensics.
- **P1:** the depositor agents read the feed from the shared disk (or the server mirrors it, if time is short).
- **P3:** the technical panel (fork timeline, ms, storage saved), the time-machine scrubber, and the "machines killed / work lost: 0" counter.

**Minimum to be a serious Archil contender:** items 1, 3, 4, 5 and 8. Items 2 and 6 are the "wow". Item 7 is cheap.

## 5. Do these right now
- Ask the Archil booth (or Hunter) for **sandbox credits** (the free tier = 1 sandbox hour), and whether Instant File Sync works from the TS SDK today.
- Show Hunter the idea in one sentence: "**the bank lives on an Archil disk: the run spreads through instant sync, futures are branches, the replay is a branch, and you can't kill the bodyguard.**"

---
## 6. More findings (X + docs via browser, 11:30 AM)
### Hard limits that change the plan (from docs.archil.com)
- **Free plan: 5 concurrent sandboxes, 30-minute sessions.** Developer: 20 concurrent. **So 20 futures as 20 sandboxes needs credits.** Ask the booth for a Developer/Team upgrade first thing.
- Sandbox fork: `const f = await sandbox.fork({ name: "future-7" })`. A fork = checkpoint (about 13 ms) + branch (about 33 ms); pausing + booting the fork add time. **A sandbox with mounted disks must be STOPPED before forking.**
- Serverless `disk.exec("cmd")`: each call is its own microVM with the disk mounted, 5-minute limit, default 2 vCPU / 4 GiB. Free plan = 1,000 tool calls.
- **Time machine without mounting:** the S3-compatible API reads a file *as it was at a checkpoint* by passing the checkpoint name as `versionId` to `GetObject`. That makes the time-scrubber easy: checkpoint each tick, then read `bank.json` at `versionId=tick-120`.
- `archil diff <disk> <chkA> <chkB>` = git-style diff between checkpoints (RUN on vs off forensics). Needs `ARCHIL_API_KEY`.
- Git (preview, Dec 2): `repo.commit()` writes files to a branch with one API call (no clone); `repo.fork()` takes about 1 s at any size; one signed push webhook per account (`verifyWebhook` from `disk/webhooks`).
- Desktops (Nov): `createSandbox({desktop:true})` with a shareable view link. Not needed.
- SDK: `npm i disk` (Node 22.19+). `archil.createSandbox({name, baseImage, vcpuCount, memSizeMiB})`, `sandbox.exec()`, `archil.getDisk(id)`, `disk.getObject(key)`.

### Builders the Archil team amplified this week (same pattern as the winners)
- **@LucaFicano's restaurant "fights"** (Dec 2-4; Hunter quote-posted "agent swarms built on top of file systems to rank restaurants?"):
  - one Archil disk per fight; a dozen agents in separate sandboxes mount it at the same time
  - they claim tasks with checkout/checkin; every round saves as a checkpoint
  - **"What if...?" is an Archil branch**; the judge scores only from what's on the disk
  - https://x.com/LucaFicano/status/2128952683960881561
- **What fans praise:** "sandbox-agnostic volume" (state survives any compute: @john_ssuh, @execandre "compute becomes disposable"), speed (@deepit_patil), and a full distributed filesystem behind node:fs (@s4chinraja, 202 likes).
- **The one criticism seen:** a benchmark claiming Archil is 13-700x slower than local disk for one workload (@hudson_gri). **Don't put Archil on the hot path of every 250 ms tick.** Write checkpoints asynchronously and keep the live sim in memory.

### So the design that fits the limits
1. **Live sim in memory on the server. Every tick (or every 4 ticks), write `world.json` to the Archil disk + checkpoint `tick-N`.**
2. **20 futures = 20 disk branches** from the latest checkpoint, each scored by **`disk.exec` serverless runs** (no sandbox limit), OR 5 forked sandboxes on Free / 20 with credits. Keep in-process `runFast` as the fallback, and say honestly which one ran.
3. **Replay = a branch from `tick-before-headline`**, run with safety off. **`archil diff`** of RUN-on vs RUN-off = the forensics panel.
4. **Kill RUN's sandbox** (RUN runs inside one sandbox and the state is on the disk): a judge presses kill, a new sandbox picks up from the last checkpoint, "decisions lost: 0".
5. **Every decision = `repo.commit()`** to an Archil git repo; the push webhook goes to Oasis.
