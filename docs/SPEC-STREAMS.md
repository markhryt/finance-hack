# DEFERRED PROPOSAL: Live Depositor Agents on a Shared Bank Door (MCP)

> **STATUS: DEFERRED / LAST-PRIORITY STRETCH (Dec 5, 12:00 PM).**
> Per our locked team priorities (`START-HERE.md`, `status/decisions.md`):
> 1. **#1 — The Live Demo & Banger 3D Look**
> 2. **#2 — Deep, Real Archil Incorporation (UNLIMITED USAGE)**
> 3. **#3 (Last Priority) — Complex Backend Functionality**
>
> **Do NOT let Bedrock/MCP agent loops slow down the 3D screen, the phone UX, or the Archil engine.** Only build Stream C (MCP Bank Door + live LLM Depositor Agents) if the entire 3D demo + all 6 real Archil beats are already banger, fast, and rehearsed. If added later, cap at 2–3 showcase agents so LLM latency never stalls a stage beat.

---

*(Original proposal preserved below with Archil updated for **UNLIMITED USAGE**)*

## The concept in one breath
Every person who scans the QR gets a real **Depositor Agent** (an LLM on Bedrock, running in our Coder workspace) that manages their money through one shared MCP server, the **Bank Door**. RUN lives behind that door: the Brake is enforced inside the `withdraw` tool and the Recall is delivered through it. The 40 Crowd Depositors stay, because a handful of live agents alone can't make a visible Run.

Pitch line: "Banks are blocking agents because they can't tell good from bad. RUN is the door that lets them in safely."

## Architecture (if adopted as stretch)
```
 phone /join (QR) --join, headline--> SERVER
                                        |  World in memory, tick 250 ms
                                        |  WebSocket: state + events --> 3D BIG SCREEN (R3F)
                                        |
                  +---------------------+----------------------+
                  |                     |                      |
            THIN SIM (P1)      BANK DOOR /mcp (STRETCH)   ARCHIL ENGINE + RUN (P2)
        Crowd Depositors,      get_account, read_news,    detect, trace, Trust Score,
        tick(), runFast()      withdraw, deposit          Brake, Recall, Honesty Gate,
                                        ^                 20 REAL Archil Futures
                                        | MCP over HTTP        |
                               AGENT RUNNER (STRETCH)          v
                               Bedrock model + 4 tools    ARCHIL DISK (UNLIMITED USAGE)
                                                          world.json + checkpoints,
                                                          20 real sandbox forks / disk.exec,
                                                          real diff, live kill test,
                                                          rewind branch from checkpoint
```

- **Archil is UNLIMITED and is the backbone** (`docs/research/round5-archil/ARCHIL-WIN.md`). Live animation ticks run in server memory for 60fps smoothness while bank state, checkpoints, 20 parallel futures (`sandbox.fork()` / `disk.exec`), real diff, live sandbox kill-and-resume, and rewind branch all run for real on Archil with measured ms shown on screen.
- **Agents never block the demo:** if adopted, agent tool calls land asynchronously and never delay a tick or demo beat.

## The Bank Door contract (4 tools, if built)
| Tool | Returns | Notes |
|---|---|---|
| `get_account()` | `{balance, bankMessage, withdrawLimit, notices[]}` | |
| `read_news({sinceId?})` | `{posts:[{id,text,poster,claimsSource}], notices[]}` | marks posts as read (feeds Patient Zero) |
| `withdraw({amount, reason})` | `{queued, position, brakeOn, notices[]}` | `reason` can appear as a speech bubble on the 3D screen |
| `deposit({amount, reason})` | `{balance, notices[]}` | optional |

- `notices[]` carries Recalls only for agents with a **Pass**.

## Guardrails if anyone touches Stream C
1. **Never delay P3 (3D screen) or P2 (Archil).** Stream C is strictly additive.
2. **Never let Bedrock throttling or MCP errors break `/join`.** If Bedrock is slow or fails, fall back immediately to deterministic Crowd behavior so the judge's named figure still walks onto the street and reacts on cue.
3. **Skip Disaster Shock and `deposit` completely** unless everything else is finished early.
4. **Futures, diff, kill test, and rewind ALWAYS run on real Archil** using the deterministic `runFast()` engine so all 20 futures resolve fast and cleanly on stage.
