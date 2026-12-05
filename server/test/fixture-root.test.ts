import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { FIXTURES, startServer } from "./harness.ts";
import { Operator, Screen } from "./ws-client.ts";

// A throwaway fixture root with its own sim and engine, to prove both can be swapped in.
function makeFixture(t: test.TestContext, files: Record<string, string>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "orchestrate-2-fixture-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const [rel, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), body);
  }
  return dir;
}

const stubSimUrl = new URL("../src/sim-stub.ts", import.meta.url).href;

test("a sim and an engine in the fixture root replace the built-in ones", async (t) => {
  const dir = makeFixture(t, {
    "sim/index.ts": `
      import { stubSim } from ${JSON.stringify(stubSimUrl)};
      export const sim = { ...stubSim, newWorld(seed) { const w = stubSim.newWorld(seed); w.bank.message = "swapped sim"; return w; } };`,
    "archil/index.ts": `
      export const engine = {
        async runFutures(w, emit) { emit("futures_start", { total: 1, mode: "fallback", marker: "swapped engine" }); },
        async showDiff() {}, async killSandbox() {}, async rewind() {},
      };`,
  });
  const server = await startServer({ fixtureRoot: dir });
  t.after(() => server.stop());
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  const world = await screen.waitForState(() => true);
  assert.equal(world.bank.message, "swapped sim");
  op.op({ t: "run_futures" });
  const start = await screen.waitForEvent("futures_start");
  assert.equal(start.data.marker, "swapped engine");
});

test("an empty fixture root falls back to the built-in stand-ins and never reaches the real sim or Archil", async (t) => {
  const dir = makeFixture(t, {});
  const server = await startServer({ fixtureRoot: dir });
  t.after(() => server.stop());
  assert.match(server.log(), /sim: using stand-in \(sim\/index\.ts not found\)/);
  assert.match(server.log(), /archil: using stand-in \(archil\/index\.ts not found\)/);
  const health = await (await fetch(`${server.base}/health`)).json() as { archil: { engine: string } };
  assert.equal(health.archil.engine, "fallback");
});

test("the fixture root moves only sim and engine loading: phone pages still come from the repo", async (t) => {
  const server = await startServer({ fixtureRoot: makeFixture(t, {}) });
  t.after(() => server.stop());
  const join = await fetch(`${server.base}/join`);
  assert.equal(join.status, 200);
  assert.match(await join.text(), /<html/i);
  assert.equal((await fetch(`${server.base}/op`)).status, 200);
});

test("the harness refuses to start without a fixture root", async () => {
  let started: Awaited<ReturnType<typeof startServer>> | undefined;
  try {
    await assert.rejects(async () => { started = await startServer({ fixtureRoot: "" }); }, /fixtureRoot/);
  } finally { await started?.stop(); }
});

test("the real archil/index.ts is never loaded by the harness", async (t) => {
  const server = await startServer({ fixtureRoot: FIXTURES });
  t.after(() => server.stop());
  assert.doesNotMatch(server.log(), /loaded archil\/index\.ts/);
  assert.doesNotMatch(server.log(), /loaded sim\/index\.ts/);
});

test("test files never import the real archil or sim modules", () => {
  const dir = path.dirname(new URL(import.meta.url).pathname);
  const files = fs.readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".ts") && f !== "fixture-root.test.ts");
  for (const f of files) {
    const src = fs.readFileSync(path.join(dir, f), "utf8");
    assert.doesNotMatch(src, /["'`][./]*\/(archil|sim)\/index\.ts/, `${f} must not import the real archil/ or sim/ entry`);
  }
});
