// A full four-function sim that also exports applyInPlace and drainEvents like the real one. In a fixture root it must
// never be adapted, so these two throw if anything calls them.
import { stubSim } from "../../../../../src/sim-stub.ts";

export const { newWorld, tick, injectHeadline, applyDefense } = stubSim;
export function applyInPlace(): never { throw new Error("a fixture sim must not be adapted"); }
export function drainEvents(): never { throw new Error("a fixture sim must not be adapted"); }
