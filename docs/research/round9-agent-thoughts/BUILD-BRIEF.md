# Agent thoughts on screen: build brief for Mark (from Akhil, 2:50 PM)

A mentor asked to see what each depositor agent is thinking. Mark is building it. Full research (23 researchers, fact-checked): `REPORT.md` in this folder. This page is the short version plus what our own code allows.

## What the research says (short)
- Nobody has a tested recipe for this in a live stage demo, and no bank-run sim has a live per-agent reason viewer. We assemble it from proven pieces.
- Best pattern: ONE pinned "hero" agent with a big why-card. A back-row audience can follow one agent, not 40.
- Card = name + status, one short first-person line, 2 or 3 reasons, one decision line with the number against its threshold. Max 2 lines of text, about 42 characters each. Hold 4 to 6 s (an estimate, not tested).
- Switch hero 2 or 3 times: one who panics early, one tipped by friends, one who stays because of the Pass.
- No sentences over heads in the 3D scene. Status colour only.
- Label it: "Rule trace. No LLM." Skip any LLM rewrite of the reasons.
- Lower priority: click an agent to open the same card; a feed of the last 3 decisions.

## What our sim really does (so the card stays true)
From `sim/src/step.ts`:
- Status from fear: `queued` when fear >= 0.70 (stays queued while >= 0.45), `worried` when fear >= 0.35.
- Fear goes up from: first read of the rumor post (a jump), the rumor staying live, friends whose fear is above 0.42, and the line at the door.
- Fear goes down from: RUN's honest message (Pass holders calm 2.6x faster, others 1.15x), the rate bonus, and baseline calm once the rumor is gone.
- There is a small random jitter and a random per-agent sensitivity each tick.

**Important:** the per-reason amounts (the +0.20 style numbers in the report's example) are NOT in the world state the screen gets, and they include random terms. Do not invent them. Either:
- (A, recommended before freeze) show the real inputs without amounts, plus the real fear number against the real threshold, or
- (B) ask p1 to emit the real per-term amounts per agent. That changes the contract and needs a line in `status/decisions.md`. Not before 3:15.

## Card that is true to the data we have today (option A)
```
MAYA · IN LINE                     Rule trace. No LLM.
"Three of my friends are scared too."
  Read the post                 yes
  Friends afraid                3 of 4
  Verified Pass                 no
  Fear 0.74 >= 0.70  ->  joined the line for $12,400
```
After the recall:
```
SAM · CALM                         Rule trace. No LLM.
"RUN's verified notice reached my Pass."
  Verified Pass                 yes
  Fear 0.25 < 0.35  ->  stayed
```

## Where the data is
`useLive()` from `screen/src/live.js` gives `live.world.depositors[]`, each with `id, name, balance, fear, status, hasPass, isJudge, friends[] (ids), readPostIds[]`. `live.world.posts` has the rumor post, `live.recall` is set once RUN recalled, `live.world.bank.brakeOn` is the brake.
- "Friends afraid" = friends with fear > 0.42 (the sim's own cut-off).
- "Read the post" = the latest post id is in `readPostIds`.
- Prefer a judge's own agent (`isJudge`) as the hero when one exists.

## How to add it without clashing
- New files only: `screen/src/WhyCard.jsx` (+ css). Mount it in the same panels root you made in `main.jsx`.
- Do not edit `World.jsx`, `Hud.jsx` or `live.js` (Akhil's side).
- Check it does not sit on top of the futures grid, trust card or your Archil panels.
- `cd screen && npm run build` must pass. Pull before push.

## Priority
The full rehearsal on real Archil with the new screen comes first. This is an extra. If it is not solid by the freeze, leave it out.
