// Engine and sim selection through the real server process: missing, broken, partial and hung modules, ARCHIL=off,
// and a beat that hangs or fails. Fixture roots only; the real archil/index.ts is never loaded.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Event } from "../../shared/types.ts";
import { FIXTURES, startServer, type RunningServer } from "./harness.ts";
import { Operator, Screen } from "./ws-client.ts";

const ROOTS = path.join(FIXTURES, "roots");
const BEAT_MS = "300";

interface Health { ok: boolean; sim: string; engine: string; archil: { engine: string; mode: string; off: boolean } }
const health = async (s: RunningServer) => await (await fetch(`${s.base}/health`)).json() as Health;

async function boot(t: test.TestContext, root: string, env: Record<string, string> = {}) {
  const server = await startServer({ fixtureRoot: root, env: { BEAT_TIMEOUT_MS: BEAT_MS, LOAD_TIMEOUT_MS: "400", ...env } });
  t.after(() => server.stop());
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  return { server, screen, op };
}
const emptyRoot = (t: test.TestContext) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "orchestrate-4-empty-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
};

// The whole demo: Headline, futures, defense, diff, kill, rewind. Returns the events the beats produced.
async function fullSequence(screen: Screen, op: Operator) {
  op.op({ t: "shock", text: "BREAKING: test headline" });
  await screen.waitForEvent("post");
  op.op({ t: "run_futures" });
  op.op({ t: "apply_defense" });
  op.op({ t: "show_diff" });
  op.op({ t: "kill_sandbox" });
  op.op({ t: "rewind", safetyOn: true });
  const got: Record<string, Event> = {};
  for (const kind of ["futures_complete", "recall", "archil_diff", "archil_kill", "rewind"]) got[kind] = await screen.waitForEvent(kind, 8000);
  return got;
}

const standIn = (e: Event) => e.data.mode === "fallback";

test("no module: the server starts on the stand-ins, says so, and completes the beat sequence", async (t) => {
  const { server, screen, op } = await boot(t, emptyRoot(t));
  assert.match(server.log(), /sim: using stand-in \(sim\/index\.ts not found\)/);
  assert.match(server.log(), /archil: using stand-in \(archil\/index\.ts not found\)/);
  assert.match(server.log(), /active: sim=stand-in, engine=stand-in \(fallback\), because sim: sim\/index\.ts not found; archil: archil\/index\.ts not found/);
  const h = await health(server);
  assert.deepEqual([h.sim, h.engine, h.archil.engine, h.archil.mode], ["stand-in", "stand-in", "fallback", "fallback"]);
  const got = await fullSequence(screen, op);
  for (const k of ["futures_complete", "archil_diff", "archil_kill", "rewind"]) assert.ok(standIn(got[k]!), k);
});

test("a broken engine module: stand-in, reason logged, full beat sequence", async (t) => {
  const { server, screen, op } = await boot(t, path.join(ROOTS, "engine-broken"));
  assert.match(server.log(), /archil: failed to load archil\/index\.ts, using stand-in/);
  assert.match(server.log(), /fixture engine is broken on purpose/);
  assert.match(server.log(), /archil: archil\/index\.ts failed to load \(fixture engine is broken on purpose\)/);
  const h = await health(server);
  assert.deepEqual([h.engine, h.archil.engine], ["stand-in", "fallback"]);
  assert.equal((await op.waitForState(() => true)).archil.mode, "fallback", "the operator receives the mode");
  const got = await fullSequence(screen, op);
  assert.ok(standIn(got.futures_complete!));
});

test("a partial engine module (two beats): stand-in naming the missing beats, full beat sequence", async (t) => {
  const { server, screen, op } = await boot(t, path.join(ROOTS, "engine-partial"));
  assert.match(server.log(), /archil: archil\/index\.ts is partial \(missing killSandbox, rewind\), using stand-in/);
  assert.equal((await health(server)).engine, "stand-in");
  const got = await fullSequence(screen, op);
  assert.ok(standIn(got.archil_kill!));
});

test("an engine module that never finishes loading is abandoned after the load timeout", async (t) => {
  const started = Date.now();
  const { server, screen, op } = await boot(t, path.join(ROOTS, "engine-hang-load"));
  assert.ok(Date.now() - started < 8000);
  assert.match(server.log(), /import of archil\/index\.ts timed out after 400ms/);
  assert.equal((await health(server)).engine, "stand-in");
  await fullSequence(screen, op);
});

test("ARCHIL=off: with a module the engine stays loaded but health and the operator say fallback; with none, the stand-in", async (t) => {
  const withModule = await boot(t, FIXTURES, { ARCHIL: "off" });
  assert.match(withModule.server.log(), /ARCHIL=off: the engine runs its local beats, every event marked fallback/);
  const h = await health(withModule.server);
  assert.deepEqual([h.engine, h.archil.engine, h.archil.off], ["real", "fallback", true]);
  assert.equal((await withModule.op.waitForState(() => true)).archil.mode, "fallback", "the operator receives the mode");
  const got = await fullSequence(withModule.screen, withModule.op);
  assert.ok(standIn(got.futures_complete!));

  const none = await boot(t, emptyRoot(t), { ARCHIL: "off" });
  assert.match(none.server.log(), /ARCHIL=off: using the server stand-in/);
  const h2 = await health(none.server);
  assert.deepEqual([h2.engine, h2.archil.engine, h2.archil.off], ["stand-in", "fallback", true]);
  await fullSequence(none.screen, none.op);
});

test("a complete engine loads and health says live", async (t) => {
  const { server } = await boot(t, FIXTURES);
  assert.match(server.log(), /active: sim=real, engine=real \(live\)\n/);
  const h = await health(server);
  assert.deepEqual([h.sim, h.engine, h.archil.engine], ["real", "real", "live"]);
});

test("hooks are optional and pass through when present", async (t) => {
  const bare = await boot(t, FIXTURES); // the shared fixture engine has none
  bare.op.op({ t: "reset", seed: 5 });
  await bare.op.waitForState((w) => w.seed === 5);

  const { server, screen, op } = await boot(t, path.join(ROOTS, "engine-hooks"));
  op.op({ t: "shock", text: "BREAKING: hooks" });
  await screen.waitForEvent("post");
  op.op({ t: "apply_defense" });
  await screen.waitForEvent("brake");
  op.op({ t: "reset", seed: 6 });
  await op.waitForState((w) => w.seed === 6);
  op.op({ t: "run_futures" });
  assert.equal((await screen.waitForEvent("futures_complete")).data.marker, "hooks-engine");
  for (const line of ["init", "onShock", "onDefense pre", "onDefense post", "onReset"]) assert.match(server.log(), new RegExp(`fixture hook: ${line}`));
});

test("a broken or partial sim falls back to the stand-in sim; a full fixture sim is never adapted", async (t) => {
  const broken = await boot(t, path.join(ROOTS, "sim-broken"));
  assert.match(broken.server.log(), /sim: failed to load sim\/index\.ts, using stand-in/);
  assert.equal((await health(broken.server)).sim, "stand-in");

  const partial = await boot(t, path.join(ROOTS, "sim-partial"));
  assert.match(partial.server.log(), /sim: sim\/index\.ts is partial \(missing applyDefense\), using stand-in/);
  assert.equal((await health(partial.server)).sim, "stand-in");

  // Has applyInPlace and drainEvents (which throw if called): still "real", never "real-adapter", and the tick loop runs.
  const lookalike = await boot(t, path.join(ROOTS, "sim-lookalike"));
  assert.equal((await health(lookalike.server)).sim, "real");
  const tick = (await lookalike.screen.waitForState(() => true)).tick;
  await lookalike.screen.waitForState((w) => w.tick > tick + 5);
  assert.doesNotMatch(lookalike.server.log(), /must not be adapted|tick failed/);
});

test("a hung beat times out, runs the stand-in marked fallback, drops late events, and does not block the next beat", async (t) => {
  const { server, screen, op } = await boot(t, path.join(ROOTS, "engine-hang-beat"));
  op.op({ t: "shock", text: "BREAKING: hang" });
  await screen.waitForEvent("post");
  const t0 = Date.now();
  op.op({ t: "run_futures" });
  op.op({ t: "show_diff" }); // queued behind the hung beat
  op.op({ t: "rewind", safetyOn: true });
  const complete = await screen.waitForEvent("futures_complete", 8000);
  assert.equal(complete.data.mode, "fallback");
  assert.match(String(complete.data.fallbackReason), /timed out after 300ms/);
  const diff = await screen.waitForEvent("archil_diff", 8000);
  assert.equal(diff.data.marker, "diff-after-hang");
  assert.equal(diff.data.mode, "live", "the next beat runs on the real engine");
  await screen.waitForEvent("rewind", 8000);
  assert.ok(Date.now() - t0 < 8000);
  // the hung beat's own start event (before the hang) is kept; its straggler (900 ms in) is dropped
  assert.equal(screen.events("futures_start").some((e) => e.data.marker === "hung-beat-start"), true);
  assert.equal(screen.events("futures_complete").length, 1);
  assert.equal(screen.events().some((e) => e.data.marker === "late"), false);
  assert.match(server.log(), /engine\.runFutures timed out after 300ms; running the stand-in for this beat/);
  assert.equal(screen.events("future_done").length, 20);
  assert.ok(screen.events("future_done").every(standIn));
});

test("a beat that throws or rejects falls back for that beat only", async (t) => {
  const { server, screen, op } = await boot(t, path.join(ROOTS, "engine-fail-beat"));
  op.op({ t: "shock", text: "BREAKING: fail" });
  await screen.waitForEvent("post");
  op.op({ t: "run_futures" });
  op.op({ t: "show_diff" });
  op.op({ t: "kill_sandbox" });
  op.op({ t: "rewind", safetyOn: true });
  const complete = await screen.waitForEvent("futures_complete", 8000);
  assert.equal(complete.data.mode, "fallback");
  assert.match(String(complete.data.fallbackReason), /injected runFutures failure/);
  const diff = await screen.waitForEvent("archil_diff");
  assert.equal(diff.data.mode, "fallback");
  assert.match(String(diff.data.fallbackReason), /injected showDiff failure/);
  await screen.waitForState(() => true);
  await screen.waitFor(() => screen.events("archil_kill").length === 2, 3000, "both kill events");
  assert.deepEqual(screen.events("archil_kill").map((e) => e.data.mode), ["live", "fallback"]);
  const rewind = await screen.waitForEvent("rewind");
  assert.equal(rewind.data.marker, "rewind-ok");
  assert.equal(rewind.data.mode, "live");
  assert.doesNotMatch(server.log(), /unhandledRejection|uncaughtException/);
});
