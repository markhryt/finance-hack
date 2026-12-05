# Archil + Coder audit and reconciliation (p4, Dec 5, ~2:15 PM ET)

13 read-only agents audited `main` as of 3bc4e89, then this file was re-checked against `main` after PRs #19-#22 (p2's engine and p1's sim are now merged). Overlaps `docs/research/round7-findings/FINDINGS.md`; this file adds the docs-vs-measured table, the stage pre-mortem, and the Coder claims check. Nothing was run against a live Archil account. `screen/src` was not on any branch when audited, so HUD behaviour is unverified.

## 1. Status of each finding on current `main`

| Finding | Status |
|---|---|
| Server never calls engine hooks; rewind ignored the engine's World | **Fixed** (#20): `init/onTick/onShock/onDefense/onReset` wired, `rewind` takes the returned World |
| `apply_defense` not queued | **Fixed** (#20): `guarded` |
| Re-shock overwrote `preHeadline` | **Fixed** (#20): snapshot only on the first headline of an incident |
| `OP_KEY` empty means open `/op`; `__proto__` op message crashed the server; no `maxPayload`; duplicate depositors on reconnect | **Mitigated** (#20): warning when `OP_KEY` unset, `Object.hasOwn`, `maxPayload`, phone `token`, uncaughtException logger, same-origin check. `OP_KEY` is still optional: set it before the port goes Public |
| `ARCHIL=off` not implemented | **Fixed** (#20): `ARCHIL_OFF` flag, boot log, `/health` shows engine mode |
| Per-beat timeouts | **Partly fixed**: `soft()` timeouts on hooks and `init`; confirm `runFutures/showDiff/killSandbox/rewind` also time out once p2's engine is merged |
| p2's real engine unmerged; `main` loads `fallbackEngine` | **Fixed** (#19): `archil/index.ts` is loaded (`/health` reports `engine: live`). `fallbackEngine` is used only if that import fails, and `npm run preflight` FAILs in that case |
| `fallbackEngine` invents ms, `recoveryMs: 120`, a literal diff, a hardcoded winner, and wrote fake `lastFuturesMedianMs/P95` into `world.archil` | **Fixed in the outstanding-fixes PR**: telemetry no longer written, every fallback event carries `simulated: true` as well as `mode: "fallback"`. The screen should still hide ms when either is set |
| "Unlimited Archil", `sandbox.fork()`, CLI-only branch/checkpoint, "exact bytes", "instant" recovery, SIGKILL wording across ~12 docs | **Fixed by this PR** (see section 3) |
| `README.md` had leftover TBD table rows after the real table | **Fixed by this PR** |
| `docs/coder-setup.sh` / `CODER-HOWTO.md` bugs (section 5) | **Fixed in the outstanding-fixes PR** (script rewritten in POSIX sh, tested with `SKIP_CLAUDE=1`; HowTo has the run-the-server and Public-port steps) |
| `OP_KEY` optional with a Public URL | **Fixed in the outstanding-fixes PR**: the server exits if `PUBLIC_URL` is a non-localhost URL and `OP_KEY` is empty (`ALLOW_OPEN_OP=1` overrides) |
| `archil/spike.ts` weak spots (section 2), `archil/PLAN.md` and `status/p2.md` org ID, p2's `1,000 calls, 1 sandbox-hour` wording | **Open, p2's files**: left for p2 |
| Archil org ID in `docs/P4-RECONCILIATION.md` | **Fixed by this PR**. Still in `archil/PLAN.md` and `status/p2.md` (p2's files) |
| `runId` collisions across restarts | **Fixed** (#20): `${BOOT}-${seed}` |

## 2. What the measurements do and do not support (`archil/MEASURED.json`, one run, 2026-12-05T17:47Z)

- 20 parallel `disk.exec`: 20/20 ok, 1,750 ms wall, wall median 298, max 1,744, `totalMs` median 264, queue median 49. Payload was a tiny file write, not `runFast`. p95 equals max at n=20.
- Checkpoint inside exec: 20 and 15 ms. A checkpoint is usable about 0.5 s later (diff returns 503 `checkpoint_not_flushed` until then).
- Diff: 616 ms including 2 x 503 retries; at least 500 ms of that is the 250 ms retry sleep. Metadata only.
- `createBranch` 11 ms (ran after the diff, so the checkpoint was already committed). Branch read 327 ms (first read, includes connection setup) vs `?versionId=` read 16 ms: not comparable.
- Sandbox create 1,410 ms (cold); stop 2,538 ms (SDK polls every 500 ms); delete 14 ms; replacement create 450 ms + first exec 56 ms = 506 ms. End to end about 3.1 s. Graceful `stop()`, `conditional` mount not used, no write in flight, so "0 lost" only shows the replacement can read data written earlier.
- "~110 ms single exec", "node v24", "CLI v0.10.9" are not in `MEASURED.json` (the fastest exec in the batch was 136 ms).
- `spike.ts` weak spots worth fixing before quoting more numbers: p95 formula returns the max; no per-stage retries logged; sandbox leak paths (no `finally`, a leaked worker holds the exclusive mount up to `idleTtlSeconds` 600); writes into the real `bank/` and `futures/` paths on the team disk; control/S3 hosts hard-coded to `green`; `--env-file` fails if `.env` is missing; no check for an empty API key.

## 3. Wording rules adopted in this PR
1. Plan: Free (5 sandboxes, 1,000 calls, about 25 calls per full run) until Archil confirms an upgrade in writing.
2. Futures: "20 parallel `disk.exec`", never "forks".
3. Checkpoint: CLI inside `disk.exec`. Branch: SDK `disk.createBranch`. Diff: REST, metadata only.
4. Kill: "stop and replace, about 3 s", not SIGKILL, unless `kill -9 -1` is run first.
5. Report median and max, not p95, for n=20. Say which timing the tile shows (`totalMs` vs wall).
6. Non-live values are labelled FALLBACK; no on-screen ms may come from `fallbackEngine`.

## 4. Stage pre-mortem (top risks, cheapest mitigation)
1. Engine falls back silently if `archil/index.ts` fails to import (now merged). Run `npm run preflight` on the demo host; `/health` must say `engine: live` and `mode: live`.
2. Plan limits: about 40 full runs on Free. Add a call counter on `/op`; reserve 100 calls for the stage; one recorded real run as backup, clearly labelled RECORDED.
3. Persist-before-checkpoint race: await the state write immediately before each checkpoint and read the checkpoint back via `?versionId=` once.
4. Kill beat: untested while `disk.exec` runs against a disk a sandbox has mounted. Mount with `conditional: true`, delete stale `*-worker-*` sandboxes on reset, start the replacement while the old one stops (untested), compute `decisionsLost` from the disk.
5. 1.7 s tail tile: stream `future_done`; hedge a duplicate exec at median + 1 s; cap at 5 s.
6. Name collisions: checkpoints and branches cannot be deleted; suffix with runId and a counter.
7. Venue Wi-Fi: run the server in the Coder workspace (same region as the disk), phone hotspot for the screen laptop, proxy all Archil reads through the server (never ship the API key to the screen).
8. Exec strings: never interpolate user text, `seed`, or names into `disk.exec`; allowlist `/^[a-z0-9-]{1,40}$/` for runId and checkpoint names; pass data as files.

Five-minute pre-stage checklist: `/health` live + disk id; call budget at least 100; no stale worker sandboxes; reset with a fresh runId; one warm-up exec and a throwaway batch of 20; read one checkpoint back via `?versionId=`; open `/screen` and `/op`; scan the QR from a phone on cellular while signed out of Coder.

## 5. Coder: what is true and what to avoid
Evidence in the repo: the team built in per-person Coder workspaces on the event server (template `tech-stack-builder`), `docs/CODER-HOWTO.md` + `docs/coder-setup.sh`, the Archil spike "run on the Coder box" (`archil/spike.ts:2`), p2 on workspace `mark-p2`. Nothing in `server/`, `phone/`, `shared/`, `archil/`.
- Safe claims: built in Coder workspaces; coding agents ran inside them; keys stay in the workspace's gitignored `.env`; setup is reproducible from one script. Add "demo served from a Coder port" only after the cellular test passes.
- Avoid: Agent Firewall / AI Gateway (AI Governance add-on, no licence evidence), "we wrote a template", per-agent locked-down workspaces, Bedrock agents in Coder (unbuilt), Coder isolating Archil's sandbox, "zero secrets in the workspace", any licence count, "secure/compliant".
- Prize wording: the criteria are unpublished (`docs/PARTNER-SETUP.md:84`); "secure workspaces for devs and agents" is the team's gloss. Ask the Coder rep (judges: Douglas Luman, Noah Jenkins per luma.com/financehack).
- Public URL: set the port Public in the Coder dashboard (workspace page, Open ports; Authenticated still needs a Coder login so judges' phones fail; if Public is greyed out the template caps sharing), HTTP, subdomain URL only (never `/proxy/` paths), test in incognito on cellular with a 5 minute soak and a screen-off reconnect.
- Do not screenshot `env`: it prints `CODER_AGENT_TOKEN`.

### `docs/coder-setup.sh` / `CODER-HOWTO.md` issues (fixed in the outstanding-fixes PR; kept here as the record)
Bash-only (`pipefail`) under `sh`; Node 22 check misfires because the workspace has nvm Node 26 and `/usr/local/bin` shadows an apt Node, so it reinstalls NodeSource Node on every run (repo needs only >=22.18); apt/sudo installs (node, gh, pnpm, tmux) vanish on restart (only `/home/coder` persists); `command -v gh` misses `~/.local/bin/gh` when PATH lacks it; pnpm is installed though the repo uses npm; HowTo says `v22.x`, `source ~/.bashrc`, port 3000 (server default is 8080); missing: GitHub SSH-key option and https to ssh remote switch, a detached start (`setsid nohup ... &`), the preview URL (`echo "$VSCODE_PROXY_URI" | sed 's/{{port}}/8080/'`), dashboard-only port sharing, `npm ci`, `chmod 600 .env`, and "no Docker daemon".

## 6. Archil judging fit (verified against public sources where noted)
- Verified: Archil Nov 10 SF hackathon (luma.com/t9hsthtk); Teleport README (github.com/arnxv0/teleport) matches the research, including its observed-surprises table and kill-in-3D; Model Derby (github.com/Mr-1011/modelderby) and Day Route Planner (github.com/kolumba-ai/archil-day-route-planner) exist; docs.archil.com limits and plan table (Free 5 / Developer 20 / Team 250 sandboxes). The "$20k credits" figure is not on any public Archil page (Holiday Hackathon: 9 prizes, 5 x $2,000).
- Not verified: the winner labels; `sandbox.fork()` timing; that `disk.createBranch` stays supported (not in the public TypeScript SDK docs).
- Highest-leverage changes: (1) README as proof: add a "tested / docs said / what happened" column listing only things we actually tried, state the plan tier, ship a `bench.sh`; (2) make the disk the visible source of truth: rewind and audit read from Archil (`?versionId=`, show the read ms), a real `kill -9 -1` before the stop; (3) 20 futures as a visible tree with a "storage saved vs full copy" counter, and a diff bigger than 30 -> 28 bytes.
