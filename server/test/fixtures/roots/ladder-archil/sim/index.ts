// The real sim, through the server's own adapter (so tick() hands back the sim's events), loaded via RUN_FIXTURE_ROOT.
// Only the sim is real here: the engine next door is the stand-in RUN brain, and nothing loads archil/.
export { simAdapter as sim } from "../../../../../src/sim-adapter.ts";
