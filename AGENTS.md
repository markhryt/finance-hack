# AGENTS.md (for Codex and any other coding agent on this team)

**Read START-HERE.md first.** It's the whole plan in one file: what RUN is, the screen, the judge flow, the 20 futures, the Archil plan, who does what, and the timeline. Step-by-step tasks are in docs/BUILD-PLAN.md.

## Before every task (Codex has no auto-sync hook, so do this by hand)
```
git pull --rebase
node .claude/team-sync.mjs   # prints recent team commits and everyone's status/*.md
```

## Rules
1. **Know whose work it is (p1-p4).** Only edit your own `status/pN.md`. Write the task under "Doing now", then commit and push that line before you start.
2. **Stay in your folder:** p1 `sim/` · p2 `agent/` · p3 `screen/` · p4 `server/`, `phone/`. Before touching any other file, check that no one lists it under "Files I'm touching", add it to yours, and push.
3. **`shared/types.ts` is the contract.** Change it only after a decision in `status/decisions.md`.
4. **Commit small and often.** `git pull --rebase` before every push. Never force-push.
5. **No keys in git. Keys go in `.env` only. This repo is public.**
6. **Archil must do real work:** the futures and the rewind run on Archil, not locally then saved (see START-HERE section 6). Keep the `ARCHIL=off` fallback.
7. **Plain code for safety:** the spike detector, the brake, the honesty check and the trust-score math. The LLM only writes text and extracts claims.
8. **Feature freeze at 3:15 PM. Submit by 4:30.** Working beats fancy.
