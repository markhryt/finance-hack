# RUN: Archil + Coder research findings (Dec 5 2026, ~1:00 PM ET)

> **Update ~1:45 PM (p4):** p2's spike (`archil/MEASURED.json`, `archil/PLAN.md`) resolved several UNVERIFIED items below: the `archil` CLI IS preinstalled in the exec microVM (so checkpoints work inside `disk.exec`, 15-20 ms), `disk.createBranch` works (11 ms), the diff works (616 ms with two 503 retries), kill + replacement took 506 ms to first exec. The workspace is on the **Free plan** (5 sandboxes, 1,000 calls), confirming section 0 item 1. p2's kill is `stop()` + `delete()` (graceful); do not call it a SIGKILL on stage unless `kill -9 -1` is run first (section 2).
> The server items in section 7 were fixed in PR #20 (hardening, hooks, ghost players, OP_KEY warning, runId); screen/contract items remain open for p3.
> `archil-sdk-reference.ts.txt` is a type-checked sketch (disk@1.19.0). p2's real code lives in `archil/`; it is kept as `.txt` so it is not built or imported.

13 research agents; consolidated by the parent. Nothing was run against a live Archil account (no API key in any workspace).
Items marked UNVERIFIED need one real call. Source docs: docs.archil.com (append `.md`), `disk@1.19.0` d.ts, tokensand.com/financehack, coder.com/docs.

Companion file: `archil-sdk-reference.ts.txt` (type-checked sketch).

## 0. Do these first (ordered)

1. **Check the Archil plan and key (5 min).** "Unlimited" appears in ~10 repo files with no source. Documented caps: Free = 5 concurrent sandboxes, 1,000 exec calls/mo, 1 sandbox-hour/mo, 30-min sessions, 5 disks. Developer ($10) = 20 sandboxes. Team = 250. Enterprise unlimited. Check console.archil.com/billing (and `GET /api/billing/subscription`). If Free, ask Hunter Leath (judge) or buy Developer.
2. **Run the spike with `archil.ts` `spike()`** and paste real numbers into README. Cheapest path for 20 futures is 20 parallel `disk.exec` ("hundreds in parallel" documented). 20 sandbox forks hit the Free cap at fork 6.
3. **Public URL:** owner sets the demo port to Public in the Coder dashboard (Open ports). Today it 303-redirects to Coder auth. Test from a phone on cellular by 1:00. Path-style URLs return 500; use the subdomain URL.
4. **Push work.** `p4/server` (server/, phone/) was never pushed and `screen/` was untracked in the old workspace. That workspace died.
5. **Label fallback.** `fallbackEngine` invents ms, winner, `recoveryMs`, `decisionsLost: 0`; the screen ignores `mode`. Nothing on screen should look measured unless it is.

## 1. Corrections to the Archil plan docs (START-HERE, BUILD-PLAN, ARCHIL-WIN)

| Plan says | Reality (source) |
|---|---|
| Checkpoint AND branch creation are CLI-only | Branch: `disk.createBranch({name, fromCheckpoint, fromBranch?, idempotencyKey?})` or `POST /api/disks/{id}/branches`, no mount. Checkpoint create: CLI only (`archil checkpoints create <mount> <name>`), no SDK/REST. |
| Run checkpoint/branch/diff in a Linux sandbox | Only checkpoint create needs a mount. Branch, diff, branch reads work from Node. |
| `archil branches create <DISK>` | CLI needs `--region`: `archil branches --region R create <DISK> <name> --from-checkpoint <cp>` |
| 20 futures via `sandbox.fork()` off the bank disk | `fork()` branches the sandbox ROOT disk. A sandbox with mounts must be stopped first (409 `sandbox_fork_mounted`); forks re-mount the SAME bank disk, so no isolation. `disk.exec` and sandbox mounts have no branch option. Per-future isolation needs `createBranch` + `archil mount --branch` inside a sandbox. |
| `sandbox.pause()` gives a checkpoint | It is a checkpoint of the sandbox root disk, not the bank disk. Cannot feed diff or createBranch on the bank disk. |
| Retry diff 250 ms on 503 | CLI waits up to 30 s. Use backoff to ~30 s budget; also retry `temporarily_unavailable`. Response includes `unflushedCommits`, `oldestUnflushedSeconds` (show honestly). |
| `disk.getObject` with versionId | SDK `getObject(key)` takes no version/branch. Use raw fetch to `https://s3.green.us-east-1.aws.prod.archil.com/{disk}[.{branch}]/{key}?versionId={cp}` with Bearer key. |
| Terminate the sandbox (kill test) | `delete()` needs stopped. No hard-kill API. Honest kill = `exec("kill -9 -1")` then `stop({wait:false})` (what Teleport did). Say "SIGKILL + stop", not hardware failure. |
| Default mount for kill test | Default is exclusive: a killed client leaves its delegation until orphaned (~1 min), blocking the replacement. Use `conditional: true` or `listDelegations()` + `revokeDelegation()`. |
| `memSizeMiB` everywhere | `createSandbox` uses `memSizeMiB`; `disk.exec` options use `memSizeMib`. |
| Never quote 13/33 ms | Correct, and they conflict: docs 13/33 (CLI wall, same-region EC2), product page ~15/35, launch post ~90, ClickHouse guide 40/80. Sandbox boot/fork time is NOT published. Measure and show ours. |
| `idleTtl` not mentioned | Default 1800 s idle pause; detached processes do not count. Set `idleTtlSeconds: 0`. Hard 24 h session; Free plan 30 min. |
| `processes.start` | Deprecated. Use `sandbox.run()` / `exec()` / `attach()`. |
| Node version | `disk@1.19.0` needs Node >= 22.19; older Node silently installs 1.5.0. |
| Fork name | Must match `^[a-z0-9-]+$`. Branch names `[A-Za-z0-9_-]{1,100}`. Neither checkpoints nor branches can be deleted: suffix every name with a runId (and make runId unique across server restarts; current `run-${seed}` restarts at 1). |

Limits worth knowing (R02): exec 5 min/command, 100 KiB command, 4 MiB output; Free exec allowance exhausted gives 403 `allowance_exhausted`; Free TTL > 30 min gives 403 `sandbox_ttl_limit_exceeded`; capacity gives 429 or 503 `no_capacity` (SDK `maxThrottleWait` default 10 s retries only create/start/resume/fork; set `ARCHIL_MAX_THROTTLE_WAIT` low if you want to fail fast). Sandboxes exist in us-east-1, us-west-2, eu-west-1. API keys are region-specific.

## 2. Kill-the-Bodyguard: honest design (R04)

- The writer of decisions must run INSIDE the sandbox. If the server writes them, the kill proves nothing.
- Append-only `decisions-<epoch>.jsonl` with `seq`, `epoch`, hash chain. Append, `fsync`, then ack. Server keeps its own fsync'd list of acked seqs.
- `decisionsLost = |acked| - |acked found on disk after recovery|`, read via S3 `getObject` (independent of the sandbox). Never a stored 0. In fallback mode show SIMULATED, never green "LOST 0".
- Pre-create a stopped standby B with same mounts; `start()` it on kill. Disclose it. Report phases: kill issued, fenced, boot, first command. UNVERIFIED timings: 1 to 5 s boot guess; resume ~1 s, `disk.exec` 82 ms median per docs.
- Fence: confirm old sandbox status is stopping/stopped/failed before the new one writes; epoch marker via `O_CREAT|O_EXCL` (Teleport found rename and link() unsafe).
- Tests: kill-9 before any stop and read disk before stop (T3); negative control with no fsync must show loss (T5); 30+ random-offset kills; split-brain test.
- Run Kill outside the server's `guarded()` queue or disable the button while a beat runs.
- Teleport (github.com/arnxv0/teleport, self-reported): shared disk as only state, one sandbox per worker, `conditional` mounts, `idle_ttl_seconds=0`, `kill -9 -1` + `stop(wait=false)`, README table of surprises.

## 3. Checkpoints, branches, diff without a mount (R03, R01)

- Checkpoint: spike `disk.exec("archil sync /mnt/archil/bank; archil checkpoints create <mount> <name>")`. UNVERIFIED that the `archil` client exists in the exec image. Fallback: persistent sandbox with disk mounted `conditional`, run the CLI there. Always `archil sync` first.
- Rewind: `createBranch` (retry 409 "not committed" with the same idempotencyKey), read pre-headline files from S3 bucket `{disk}.{branch}`. To actually RUN the replay on Archil, a sandbox must `archil mount --branch` (needs disk token). Reading via S3 and simulating in the server is weaker; label it "state loaded from Archil branch".
- Diff: REST only. Metadata only (change/kind/path/old/new). For preview bytes: S3 GET `?versionId=<cp>` for both sides. Both checkpoints must be on the same branch; pass `branch`. Paginated via `next`/`continuation-token`; pages can be empty. Make sure the brake step really changes bytes, else `entries: []`.
- `archil diff` CLI gives a git-style patch (client >= 0.10.7).
- BYOB disks cannot be checkpointed/diffed; the bank disk must be Archil-managed.

## 4. Prize intelligence (R05, R10)

- Event page: tokensand.com/financehack. Hunter Leath is listed as judge and speaker. The "how you store that data..." quote is UNVERIFIED (appears only in ARCHIL-WIN.md); do not show it.
- Winner patterns: Teleport (no fork, no diff; shared disk only state; hard kill; README tests table), Model Derby (forked shared sandboxes; github.com/Mr-1011/modelderby), Day Route Planner (state on sandbox root FS, 35 to 50 forks, "storage written vs full copies" tab). Winner labels themselves are only secondhand (LinkedIn repost).
- Rubric estimate ~64% (178/280). Biggest gaps: no storage-saved-vs-copy stat, empty "what we learned" table, finance-first framing, server memory as source of truth.
- 10 cheap wins: (1) receipt strip with n/p50/p95/method; (2) copy-vs-branch storage stat on a 1 GB seeded disk, labelled "calculated"; (3) branch-tree overlay with fork ms from `listBranches`; (4) fill learnings table from real probes; (5) storage-first opening line and README top; (6) disk-authoritative decision log with hash check; (7) real `archil diff` patch in drawer; (8) LIVE/FALLBACK badge plus "limits we hit" section; (9) committed benchmark script with raw results; (10) let Hunter name a checkpoint.

## 5. Evidence fact-check (R10): fix before stage

| Claim | Verdict |
|---|---|
| Barr Nov 16 quote | Verified (federalreserve.gov/newsevents/speech/barr20261116a.htm). "Banks have seen agents without consent" is partial: Barr said banks could not VERIFY authenticity or consent. |
| arXiv 2609.19705: fake headline crashes market in all runs of 400 agents; pause never triggered | Verified, but the 400 agents are simulated traders following policies measured from 3 LLMs. "Only outside-model halts worked" is WRONG: source corroboration also removed the effect. |
| arXiv 2610.26438: 62%; two 30-word templates 100% on 15 stocks | Verified. Removing named source OR "BREAKING" drops 100% to 0%, not "and". One GPT-4o-mini agent. |
| 23/5 trading Dec 6, 9 PM ET | Verified (Nasdaq Trader ETA2026-46, Reuters Dec 4). "Panic at 3 AM with nobody on duty" unsourced: cut. |
| Citi/JPM/Schwab block agents | Verified via FT headline, Reuters, Hunton alert; README's FT/Bloomberg links do not mention JPM/Schwab. |
| Arizona AG criminal probe "Nov 19" | WRONG date: announced Nov 18. Probe is into OpenAI and unnamed AI companies; no charges, no banks named. |
| Satoshi wallets "fake story" | Mislabel (Arkham's own label), not a planted lie. Rephrase or cut. |
| SVB $42B in a day "via phones" | $42B verified (Fed OIG); "via phones" not in sources. Cut that. |
| FINAL-PICK cites arXiv 2602.15066 as "Kazinnik" | Wrong authors (Ruano and Rajan). |

Safe stage line (<=25 words): "Texas A&M simulation: one fake headline crashed a market of 400 AI-modelled traders in every run; the exchange pause never triggered."
Cut: "every AI agent sells at once", "400 LLM agents", "only outside-model halts", "BREAKING and source", "Nov 19", "3 AM", "via phones".
**"First City Bank" is a real bank name** (FDIC cert 741; First City Bank of Florida failed 2020). Rename it or show a persistent "fictional bank" line. Never imply a real bank was attacked.

## 6. Coder (R06, R07, R13)

- Treat Coder as a real prize target, not "cut": sponsor text says "Each member of the winning team gets a Pi 5 + AI HAT+ 2 + $2k Visa" (inference: overall-winner prize; UNVERIFIED). Two Coder staff are on the judge panel (Douglas Luman, Noah Jenkins, per luma.com/financehack). Cap effort at ~45 team-minutes.
- Cheapest signals: (1) demo served from a Coder workspace on a Public port + QR; (2) "Built on Coder" README section; (3) layered-isolation slide: Coder workspace, then agent firewall, then Archil disk/kill test; (4) screenshots of per-person workspaces / Coder Agents chats.
- Boundary demo: standalone `boundary` v0.11.0 installed in ~1 s, landjail mode allowed example.com and denied api.github.com with a DENY log; node `fetch` needs `NODE_USE_ENV_PROXY=1`. Only claim "boxed" if you ship it. Coder Tasks was removed in 2.37: don't cite it.
- Coder v2.40.0; `coder` CLI is not logged in, so no template/params inspection from the workspace.
- Public URL path: subdomain URL `https://8080--main--<workspace>--<owner>.coder.c1.workshop.cdr.dev`; server binds 0.0.0.0; `phone/ws.js` picks wss:// from `location`; screen needs `?ws=wss://<host>/ws?role=screen` or it silently runs MOCK; serve `screen/dist` from Node (Vite host allowlist blocks other tunnels); `screen/dist` is gitignored so a fresh clone must `npm run build`. QR: inline SVG via `qrcode-svg` (no deps), encode `<origin>/join`. Fallbacks: laptop hotspot (client isolation risk), cloudflared quick tunnel (no account, 200 in-flight cap), ngrok (interstitial).
- This kernel cannot mount FUSE/NFS (no /dev/fuse, no CAP_SYS_ADMIN, no userns). So no `archil mount` in a Coder workspace; use SDK/exec/sandboxes. Architecture A (Coder hosts server; Archil does the 6 beats via SDK) = GO. B (shared Archil disk as team side-channel via put/getObject) = conditional, small only. C (agents in Archil sandboxes launched from Coder) = NO-GO as separate build; tell it as a story.
- Truthful line: "We built RUN inside Coder workspaces, so our coding agents work in isolated boxes. At runtime, RUN's bank state lives on Archil, and every future and the kill test run on real Archil microVMs."

## 7. Repo audit (R08, R09, R11): P0/P1

P0
- `/screen` shows MOCK data unless `?ws=` is in the URL; the "ARCHIL ... median 250 ms" caption is not itself marked mock.
- Screen ignores `futures_start/future_done/futures_complete/archil_diff/archil_kill/rewind`; never reads `world.archil`. Grid, diff drawer, kill counter, rewind banner never appear against the real server. Field-name mismatches: `blocked` (server `claim` vs screen `draft`), `recall` (`passHolders` vs `count`), `spike` has no `ratio` ("undefinedx"), `post` has no `judge` flag, depositor `id` string vs number, grid index world-major (server) vs move-major (screen).
- Nothing creates checkpoints/branches on the server; rewind restores an in-memory `structuredClone`, and a second shock overwrites it.
- `/op` is open when `OP_KEY` unset; no WS `maxPayload`, no input limits (50 headlines/s accepted).
- Exceptions in tick/handlers crash the server; `load()` silently falls back to the fake engine and `ARCHIL=off` is not implemented.
- `runId = run-${seed}` restarts at 1 on every boot: Archil name collisions (names cannot be deleted).
- Unpushed work: `p4/server` not on origin/main; `screen/dist` gitignored.

P1
- Phone reconnect adds a ghost depositor each time. No heartbeat/backpressure; 60 phones ~3.4 MB/s because full world is broadcast 4x/s. Send phones a slim feed.
- `guarded` queues only 4 handlers; reset during futures corrupts state; reset without seed changes the seed.
- Futures sequence in mock is ~5 s vs 35 s in the script; recall/brake cut the camera away from the grid.
- Docs contradict on priorities, times (public URL due 2:00/2:15/2:30), Coder status, which doc wins, folder ownership (`sim/`, `archil/`, `agent/` missing; `runFast` has no signature).
- Secrets: none found in tree or any git revision. Git history exposes 3 personal emails. No `innerHTML` in screen (XSS risk low).
- Build: `tsc --noEmit` passes for server and screen; `vite build` OK (1.17 MB chunk); `sim-test` RUN off fails 30/30, RUN on 0/30.
- Recommended single source of truth: `shared/types.ts` for wire contract, BUILD-PLAN for tasks/times, START-HERE for story, `decisions.md` for changes.

## 8. Ops plan highlights (R11); full 30-row FMEA was not captured

- Degrade ladder with honest labels: L0 full real Archil; L1 partial real (e.g. 5 sandboxes x 4 waves); L2 REPLAY of a recorded real run (record every Archil event with real ms to JSON on the Archil disk during rehearsals); L3 `ARCHIL=off`/SIMULATED. Each level needs a visible badge.
- Gates: 1:00 public URL proven from cellular + spike numbers; 1:45 end-to-end loop; 2:30 Archil showstoppers; 3:15 freeze; 3:45 rehearsal on real Archil + recorded backup video.
- Docs put Kill/Rewind/Lights-out at or just before freeze; 25 s for a judge to type a headline is unrealistic; the 5:00 stage slot has no plan.
- Judge-input limits: cap headline length (~140 chars), rate-limit per socket, dedupe names, profanity filter, one active shock at a time.

## 9. Deeper Archil integration (R12): ranked

1. Branch tree on screen with fork ms and billed-vs-copy bar from `listBranches` (~75 min). Seed 1 to 2 GiB of useful ballast or the savings number is meaningless; label "est." (no API for storage saved).
2. Honesty Gate / futures via `archil.exec` with bank mounted `readOnly` and egress denied (~35 min; egress deny needs a paid plan).
3. Archil Git audit trail: one commit per decision, signed webhook round-trip (~45 min; enable Git hosting in console first).
4. `@archildata/ai-sdk` disk tools plus `disk.grep` for Patient Zero (~40 min).
5. Standby RUN server in an Archil sandbox with `exposePort` (~40 min); WebSocket over exposed port UNVERIFIED. Keep Coder primary.
Traps (do not claim unless invoked live): "Archil Git" or "20 branches" for futures that ran as exec; storage-saved as measured; docs latencies; "isolated" branches (docs: not a security boundary); "hosted on Archil" while Coder is primary; "Archil MCP" (none exists); egress lockdown; desktops; CI runners; "0 lost" without fsync.

## 10. Not captured / not done

- Full reports for R02, R05, R06, R07, R08, R10, R11, R12, R13, R09 were not saved verbatim (agent file tools could not reach this workspace); only their summaries are above. R01 (module), R03, R04 full texts were returned in chat.
- No screenshots, FPS, or beat-by-beat screen matrix (Chromium caused the first workspace outage).
- No live Archil call of any kind.
- Which p1-p4 the user is: unknown. No `status/pN.md` was touched.
