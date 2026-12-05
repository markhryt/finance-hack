// Preloaded into a server child (NODE_OPTIONS=--import): the real sim/index.ts (REAL_SIM_PATH) is replaced by a module that
// throws, and any attempt to load it is recorded in SIM_LOAD_MARKER. Used to prove the real sim is never imported at boot.
import { registerHooks } from "node:module";
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const real = pathToFileURL(process.env.REAL_SIM_PATH).href;
registerHooks({
  load(url, context, nextLoad) {
    if (url !== real) return nextLoad(url, context);
    appendFileSync(process.env.SIM_LOAD_MARKER, "loaded\n");
    return { format: "module", source: 'throw new Error("broken sim");', shortCircuit: true };
  },
});
