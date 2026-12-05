# Mark: other sponsors, research then build (from Akhil, 3:32 PM)

Akhil's ask: can we really use You.com, MongoDB, Cognee or Oasis, including turning our data into vectors, so we are in the running for more prizes. Today none of the four is in any code file on `main` (checked with `git grep`). We only use Archil and Coder.

**Order of work: the 3:50 rehearsal on real Archil comes first. Nothing here may put it, the video or the 4:30 submission at risk.** Research first (10 minutes, read the sponsor's own quickstart, do not trust memory for the API), then build only what passes the rules at the bottom.

## Ideas, best first

### 1. "RUN has seen this lie before" (vectors: MongoDB Atlas Vector Search, or Cognee)
This is the vector idea, and it fits our story.
- Keep a small library of known fake bank-run headlines (10 to 20 lines, written by us, plus every headline a judge posts today).
- When a headline arrives, embed it and run a vector search against the library.
- Add one factor to the Trust Card: `Matches a known rumor pattern (similarity 0.91): "<the closest known headline>"`. The score drops a few points when the match is strong.
- After each incident, store the headline and what RUN did, so the next attack finds it. On stage: attack once, rewind, and the second attack is recognised.
- Two ways to do it. Pick ONE after reading the docs:
  - **MongoDB Atlas**: a free cluster, one collection, a vector index, `$vectorSearch`. Prize: Best Use of Atlas, $1,000 cash. Atlas needs an embedding from somewhere (check whether Atlas can embed for us now, or whether we need a model key).
  - **Cognee**: an agent memory layer that does the embedding and the search itself. Prize: Best Use of Cognee, credits. Check whether Cognee Cloud works with only its own key.
- To check first: where the embeddings come from, and whether a free account can be created and searched in under 10 minutes.

### 2. You.com live web check in the Trust Card
- Search the headline text on the live web. Add one factor: `Web search: 0 of N results confirm this` with the top source name.
- Fits the ladder's step 2 ("No source confirms it") and makes that sentence true, not a rule.
- Prize: Best Use of You.com, $1,000 in credits. The hackathon page gives $10 of API credit.
- Our bank is made up, so the search finds nothing either way. That is the honest result. Do not invent sources.

### 3. MongoDB as the incident log (only if idea 1 used Atlas)
- Write each incident (headline, trust score, the 20 future results, the decision) as one document. Cheap once the cluster exists.

### 4. Oasis
- No natural fit found. Skip unless the docs show something that takes minutes.

## Rules (all must hold, or leave it out)
1. **Never blocks the demo.** Every outside call has a 2 s timeout and a fallback to today's behaviour. With no key set, nothing changes.
2. **Shows on screen.** A sponsor nobody can see does not win a prize. One line on the Trust Card (or the WhyCard) is enough. It rides the existing `trust` event's `factors[]`, so no contract change and no screen work.
3. **Real or not claimed.** If it runs on stage, add the row to the README with what it really does. If it does not ship, the README says nothing about it. Remove the placeholder row "You.com / LLM / Optional Sponsors" either way.
4. **Keys in `.env` only.** Never in git, never printed in a log or a status file. The repo is public.
5. **Does not touch the Archil path.** The futures, checkpoints, diff, kill and rewind stay exactly as rehearsed.
6. **Own folder, own branch, PR.** Tests for the fallback path.

## Suggested time box
- 10 min: read the three quickstarts, decide Atlas or Cognee, decide yes or no on You.com.
- 25 min: build idea 1 or idea 2 (one of them, whichever is quicker to get a key for).
- If it is not on screen and green by 4:10, drop it and say nothing about it in the README.

## What Akhil's side already has for this
- The Trust Card on the big screen shows up to three factor labels from `trust.factors`. A new factor appears with no screen change, but only the first three show. Put the new one first if it should be seen.
- Research on what the screen shows per agent and how real crowds behave: `docs/research/round9`, `round10`, `round11`.
