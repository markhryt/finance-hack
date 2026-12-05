// Unit tests for load.ts. RUN_FIXTURE_ROOT points at an empty folder before load.ts is imported, so nothing real is loaded.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as realSim from "../../sim/index.ts";
import type { World } from "../../shared/types.ts";
import { stubSim } from "./sim-stub.ts";
import { fallbackEngine, type Emit, type Engine } from "./engine.ts";
import { simAdapter } from "./sim-adapter.ts";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "orchestrate-4-unit-"));
process.env.RUN_FIXTURE_ROOT = dir;
process.on("exit", () => fs.rmSync(dir, { recursive: true, force: true }));
const load = await import("./load.ts");

const world = () => stubSim.newWorld(1);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const quiet = async <T>(fn: () => Promise<T>) => { const w = console.warn, e = console.error; console.warn = console.error = () => {}; try { return await fn(); } finally { console.warn = w; console.error = e; } };

test("with no module the stand-in engine is returned as it is (callers compare it by identity)", () => {
  assert.equal(load.engine, fallbackEngine);
  assert.equal(load.engineMode, "fallback");
  assert.equal(load.sim, stubSim);
  assert.deepEqual([load.loadInfo.sim, load.loadInfo.engine], ["stand-in", "stand-in"]);
  assert.equal(load.loadInfo.reasons.length, 2);
});

test("the real sim is adapted outside a fixture root; a fixture, a stand-in or adapt=false is not", async () => {
  const real = await load.adaptIfReal(realSim as unknown as typeof stubSim, true);
  assert.equal(real.kind, "real-adapter");
  assert.equal(real.sim, simAdapter);
  assert.equal((await load.adaptIfReal(realSim as unknown as typeof stubSim, false)).sim, realSim);
  const stub = await load.adaptIfReal(stubSim, true);
  assert.deepEqual([stub.kind, stub.sim], ["real", stubSim]);
});

test("hooks are passed through only when present, and a throwing hook cannot throw", async () => {
  const calls: unknown[][] = [];
  const base = {
    async runFutures() {}, async showDiff() {}, async killSandbox() {}, async rewind() {},
  };
  const bare = load.wrapEngine(base as Engine, 50) as unknown as Record<string, unknown>;
  for (const h of ["init", "onTick", "onShock", "onDefense", "onReset"]) assert.equal(h in bare, false, h);
  const withHooks = load.wrapEngine({
    ...base,
    onTick(...a: unknown[]) { calls.push(a); },
    onShock() { throw new Error("hook boom"); },
    async init(...a: unknown[]) { calls.push(a); },
  } as unknown as Engine, 50);
  const w = world();
  withHooks.onTick!(w);
  await (withHooks.init as (...a: unknown[]) => Promise<void>)(w, "extra"); // extra arguments (such as an emit) pass straight through
  assert.deepEqual(calls, [[w], [w, "extra"]]);
  await quiet(async () => assert.equal(withHooks.onShock!(w), undefined));
});

test("gate and any other engine function pass through with their arguments, return value and this", () => {
  const seen: unknown[][] = [];
  const engine = {
    async runFutures() {}, async showDiff() {}, async killSandbox() {}, async rewind() {},
    tag: "mine",
    gate(this: { tag: string }, ...a: unknown[]) { seen.push([this.tag, ...a]); return "gated"; },
    extra() { return 7; },
  };
  const wrapped = load.wrapEngine(engine as unknown as Engine, 50) as unknown as Record<string, (...a: unknown[]) => unknown>;
  const emit = () => {};
  assert.equal(wrapped.gate!({ w: 1 }, "claim", emit), "gated");
  assert.deepEqual(seen, [["mine", { w: 1 }, "claim", emit]]);
  assert.equal(wrapped.extra!(), 7);
});

test("a beat that hangs falls back after the timeout, drops its later events, and never throws", async () => {
  const seen: { kind: string; data: Record<string, unknown> }[] = [];
  const emit: Emit = (kind, data = {}) => { seen.push({ kind, data }); };
  let late: Emit | undefined;
  const wrapped = load.wrapEngine({
    ...fallbackEngine,
    async showDiff(_w, e) { late = e; e("archil_diff", { mode: "live" }); await new Promise(() => {}); },
  }, 60);
  const started = Date.now();
  await quiet(() => wrapped.showDiff(world(), emit));
  assert.ok(Date.now() - started >= 55 && Date.now() - started < 1000);
  assert.deepEqual(seen.map((s) => [s.kind, s.data.mode]), [["archil_diff", "live"], ["archil_diff", "fallback"]]);
  assert.match(String(seen[1]!.data.fallbackReason), /timed out after 60ms/);
  late!("archil_diff", { mode: "live", marker: "late" });
  assert.equal(seen.length, 2);
});

test("a throwing beat falls back, and a returned World from a timed-out rewind is not used", async () => {
  const seen: string[] = [];
  const emit: Emit = (kind) => { seen.push(kind); };
  const wrapped = load.wrapEngine({
    ...fallbackEngine,
    runFutures() { throw new Error("sync boom"); },
    async rewind(w) { await sleep(150); return structuredClone(w); },
  }, 40);
  await quiet(async () => {
    await wrapped.runFutures(world(), (k) => { seen.push(k); });
    assert.equal(seen.at(-1), "futures_complete");
    assert.equal(await wrapped.rewind(world(), emit), undefined);
  });
  assert.deepEqual(seen.filter((k) => k === "rewind"), ["rewind"]);
});

test("a beat that finishes in time returns its own result untouched", async () => {
  const w = world();
  const wrapped = load.wrapEngine({ ...fallbackEngine, async rewind() { return w; } }, 500);
  assert.equal(await wrapped.rewind(w, () => {}), w);
});
