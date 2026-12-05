# Player agents: how a scanned QR becomes a participant (proposal)

**Status:** proposal from p4. Nothing here is built. It needs a line in `status/decisions.md` before anyone changes `shared/types.ts`.
Written against `sim-p1` (`sim/src/step.ts`, `docs/P1-REVIEW.md`) and the server design in `status/p4.md`.

## Goal
A judge scans the QR code on `/screen`, lands on `/join`, and gets **their own named AI agent** on the 3D street. They pick how it behaves, steer it live, and watch it act and explain itself. No LLM is needed: the agent is a depositor with a personality.

## 1. Join flow
1. `/screen` idle state shows a QR that encodes `location.origin + "/join"` (so it follows whatever host we deploy on).
2. The phone opens `/join`: name, Pass toggle, **stance** (below), ENTER.
3. The phone sends `{t:"join", playerId, name, hasPass, persona}`.
4. The server maps it to the sim's existing `join` input (`step.ts`, `case 'join'`) and broadcasts the state; the screen spawns a named character.

### Needed fixes before launch (p4, `server/` + `phone/`)
- **Reconnect must not duplicate the agent.** Today every new socket calls `addPlayer`, so a phone that sleeps comes back as a second agent (reproduced locally: two depositors named "Judge A"). The phone stores a random `playerId` in `localStorage` and sends it on `join`; the server reattaches to the existing depositor with that id.
- **Player cap** (suggest 60) and **rate limit** on headlines (one per player per 10 s), plus a server-side 30-word limit. `/join` is public.
- **`OP_KEY` required** for `/op` once the port is Public.

## 2. What they can do
| Action | Message | Sim input |
|---|---|---|
| Send a fake headline | `headline` | `rumor` |
| Withdraw | `withdraw` | `withdraw` |
| Pass toggle (at join) | `join.hasPass` | `join` (pass holders calm 2.6x faster, `step.ts` fear loop) |
| Change stance (new) | `persona` | `persona` (new) |

## 3. Their agent: three stances
The depositor already is the agent: fear is updated per depositor every tick. A stance is three numbers that scale terms the loop already computes.

| Stance | Rumor sensitivity | Friend contagion | Queues at fear |
|---|---|---|---|
| Trusting | x1.3 | x1.0 | 0.60 |
| Skeptic | x0.5 (and calms faster when the source is unverified) | x0.6 | 0.80 |
| Herd | x1.0 | x2.0 | 0.50 |

Hook points in `step.ts`: sensitivity scales `0.85 + rng() * 0.35`; contagion scales the `0.22` friend coefficient; threshold replaces the fixed `0.7` in `statusFromFear`. Numbers are a starting point for p1 to tune so the room looks different per stance within the 10-second drama window.

### Agent log (the "your agent says" line)
The sim writes one templated line per decision from values it already has, keeps the last 5 on the depositor, and sends them in `state`:

`Read Post #7 · source unverified · fear 0.62 → joining queue`

The phone shows the latest line in the account card. The screen can float it over the character. An LLM may later rephrase the line but never decides anything (AGENTS.md rule 7), and a deterministic line is always ready.

### Why it works
- The room is visibly mixed: Skeptics hold, Herd agents break first.
- A judge triggers the stampede, then watches their own agent's reasoning.
- Deterministic, so the 20 Archil futures replay with the real people and stances in the room: write each agent to `accounts/<id>.json` on the Archil disk.

## 4. Contract changes (needs a decision entry first)
- `Depositor`: add `persona: 'trusting' | 'skeptic' | 'herd'` and `agentLog: string[]`.
- `StepInput`: add `{ kind: 'persona', depositorId, persona }`; add optional `persona` and `friends` to `join`.
- `PhoneMsg`: add `playerId` to `join`; add `{ t: 'persona', persona }`.
- Sim `join` currently gives every joiner friends `['dep-1','dep-5']`. Use 3 random NPC friends instead, so judges aren't all coupled to the same two agents.

## 5. Work split
| Owner | Work | Est. |
|---|---|---|
| p1 `sim/` | stance terms in the fear loop, `persona` input, random friends, log lines | 25 min |
| p4 `phone/`, `server/` | stance picker, agent-line card, reconnect by `playerId`, cap and limits, QR route | 30 min |
| p3 `screen/` | QR on idle, floating agent line | 20 min |

## 6. Open questions
- Should Skeptic agents also be spared by the Brake without Pass? (Probably not: keep Pass meaningful.)
- Do we show other players' stances on the screen, or only their own on the phone?
- Real LLM phrasing: leave out unless everything above is polished.
