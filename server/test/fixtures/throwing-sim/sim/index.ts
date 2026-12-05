// Fixture sim whose tick throws on every third call, after the stand-in has advanced the world. Used to prove the server survives a bad tick.
// There is deliberately no archil/ here: the server then runs its built-in stand-in engine, and nothing can reach Archil.
import { stubSim } from "../../../../src/sim-stub.ts";
import type { Sim } from "../../../../src/sim-stub.ts";

let calls = 0;
export const sim: Sim = {
  ...stubSim,
  tick(w) {
    const events = stubSim.tick(w);
    if (++calls % 3 === 0) throw new Error("fixture sim: tick exploded");
    return events;
  },
};
