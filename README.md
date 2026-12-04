# RUN

**A live bank run simulator. AI agents (and the judges' phones) pull money out of a bank. Our bank AI has to stop the run fast, using only moves it tested first and messages that are true.**

> When AI agents can pull money out of a bank in seconds, banks need an AI that can respond in seconds too. RUN tests every move in 20 parallel futures first, and is never allowed to lie.

## The problem

In March 2023, depositors pulled about $42 billion out of Silicon Valley Bank in a single day, mostly from their phones. The bank was gone within about 48 hours.

The next run may not be driven by people at all. It could be driven by AI agents moving money on their behalf: instantly, and all at once.

Banks today have two bad options in a crisis:

1. **Respond slowly.** A statement takes hours to approve, and by then the money is gone.
2. **Respond fast but lie.** "All deposits are 100% safe" calms people for a moment. When the truth comes out, a second, bigger run follows. It's also illegal.

Nobody has a way to act at machine speed **and** stay honest.

## What RUN does

RUN is the bank's AI. When withdrawals spike, it:

1. **Proposes moves.** Claude suggests 20 candidates, each a lever (Fed loan, raise the savings rate, pause big withdrawals, sell bonds early, or nothing) paired with a message to customers.
2. **Tests every move in 20 futures.** It copies the bank's exact current state 20 times and plays each candidate forward at high speed, on several random seeds. A "future" is one possible version of what happens next if the bank makes that choice.
3. **Scores the results.** Futures where the bank runs out of money fail. Among survivors, the one that keeps the most money wins.
4. **Checks the message is true.** An honesty gate checks every claim in the message against the bank's real numbers. "All deposits guaranteed" is blocked when uninsured deposits exist; "insured up to $250k" passes. Lies are thrown out even if they would have survived.
5. **Acts.** Only then is the winning move applied to the real bank.

## The demo

- Judges scan a QR code and become bank customers. Their phones show a balance, the bank's latest message, and a big **Withdraw** button.
- A 3D street with one bank appears on the big screen. About 40 customers stand outside, colored by mood: green is calm, yellow is worried, red is panicking. Judges' characters have their names floating above them.
- A rumor hits. Panic spreads from person to person, a line forms at the door, and cash flies out of a vault that visibly shrinks.
- **The wow moment:** the camera pulls back and the screen splits into 20 tiny copies of the street, each playing a different choice. Futures where the bank fails go dark; the best one glows, the camera zooms into it, and it becomes reality.
- The AI tries "ALL DEPOSITS GUARANTEED". The sign flashes red, gets stamped as blocked, and is replaced by the honest message. Customers turn green and leave the line.
- **Safety-off replay:** the same run with the same seed and the same withdrawals, with the honesty gate off. The lie goes up and everyone calms down. Then the truth spreads, a second, bigger line forms, the vault hits zero, and the bank's lights go out.

## Architecture

```
Judges' phones ──withdraw──▶ ┌───────────── Game server (Node + TS) ─────────────┐
                             │ Director: rumor, safety on/off, reset             │
                             │ Sim engine: tick every 250ms, bank + depositors   │
                             │   └─ trigger ─▶ Claude proposes 20 candidates     │
                             │                 ▶ run 20 futures (clone state)    │
                             │                 ▶ score and rank                  │
                             │                 ▶ honesty gate ─▶ apply move      │
                             └───────────────────────┬───────────────────────────┘
                                                     ▼
                              MongoDB event log ──change stream──▶ Big screen (3D)
                              Archil (optional): snapshot each fork
```

- **Sim engine:** a pure, deterministic function, `step(state, action, seed) → state`. Forking is copying an object, so 20 futures cost milliseconds. Seeded randomness only, so the replay is identical.
- **Depositors:** rule-based panic (spreads through neighbors, grows with the line, lower for insured depositors). A handful can be Claude-driven "AI depositors" for show.
- **Credibility is part of the state:** a lie works briefly, then credibility collapses, and later messages stop working.
- **MongoDB:** every withdrawal, rumor, decision and blocked message is an event, streamed to the screens and replayed for the safety-off run.
- **Frontends:** a phone page (Next.js), the big screen (react-three-fiber), and a hidden operator panel.

## Who pays

- **Banks and credit unions:** they already have to stress-test for deposits leaving. RUN is built for AI-agent customers.
- **Fintechs and neobanks** that hold customer money.
- **Stablecoin issuers:** a run on a stablecoin is a bank run.
- **Regulators.**

## Why now

Central banks and economists have started warning about "agentic" bank runs, and some large banks are already restricting AI agents' access to accounts. A fully AI-driven bank run hasn't happened yet, and some people think the fear is overblown. Either way, a safe way for banks to stay open to agents is valuable.

## Build plan

1. Sim engine + a 2D debug view
2. Futures runner + scoring
3. Honesty gate + safety-off replay
4. Phone page + WebSocket + MongoDB events
5. Claude for candidates and messages
6. 3D street (in parallel from the start, on fake data)
7. Futures grid animation + camera
