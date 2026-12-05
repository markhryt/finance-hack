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

---

## Added 3:33 PM: research it properly before building (Akhil's ask)

Akhil wants this researched in depth, not guessed: what wins these sponsor prizes, and what we can do that no other team in the room can. Run it as parallel research, time-boxed to 10 minutes, while the rehearsal machine is busy.

### How to research
1. **Playwright on X, read-only.** Open X in the browser and search (do not post, like, follow or reply; never type a password; if it asks to log in, stop and use plain web search):
   - `"best use of" (You.com OR MongoDB OR Cognee OR Archil) hackathon winner`
   - `from:youdotcom hackathon`, `from:MongoDB hackathon winner`, `from:cognee_ hackathon`, `from:archildata` (check the real handles first)
   - `"Agentic Finance Hack"` and `tokens&` for anything the organisers or judges posted today about what they want to see
   Note what the winners built and how central the sponsor's product was.
2. **A research workflow with parallel researchers**, one per sponsor: read the official quickstart, find 2 to 4 real past winners (Devpost, sponsor blogs), and list what the judges praised. Every claim needs a URL. Mark anything unconfirmed.
3. **Read the sponsor people in the room.** The fastest research is asking the You.com, MongoDB and Cognee reps at their tables: "what would make you pick a project?" Two minutes each.

### The question to answer: what can only we do?
Every team can bolt a search call or a vector store onto a chatbot. What we have that they do not:
- **A live crowd that reacts.** 40 agents plus the judges' own phones. A sponsor feature that changes what the crowd does is visible to the whole room.
- **A rewind.** We can show the same attack twice: once with the sponsor feature off, once with it on. No other team can A/B their own demo live. Example: first attack, RUN takes 6 s to score the headline; rewind; second attack, vector memory recognises it in under 1 s and the bank loses less money. Show both numbers.
- **The judge writes the input.** A judge types the fake headline on their phone. A live web check or a memory match on text the judge just wrote cannot be faked or pre-baked, and they know it.
- **Measured numbers on screen.** We already print real milliseconds for Archil. Print the sponsor call's milliseconds and result count the same way.
- **Archil as the store.** The rumor library and its vectors can live on the Archil disk and be checkpointed and rewound with the bank. "Memory that rewinds with the world" is something a plain vector database demo cannot show.

Pick the one idea where the sponsor's product is on the critical path of the story and visibly changes the outcome. One real integration that changes the ending beats four logos.

### Write down what you find
Put the findings in `archil/SPONSORS-FINDINGS.md` (what wins, sources, the one idea you picked and why), then build. Akhil's side is collecting the official API details for You.com, Atlas Vector Search, Cognee and Oasis and will add them to this folder as `archil/SPONSORS-API-NOTES.md`.

Same rules as above: rehearsal first, 2 s timeout with fallback, keys in `.env` only, drop it at 4:10 if it is not on screen.
