// A broken real sim/index.ts must never stop the server booting, and a fixture-root run must never load the real sim at all.
// The real sim is replaced by a throwing module and every attempt to load it is recorded (hooks/break-real-sim.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { FIXTURES, SERVER_ENTRY, startServer } from "./harness.ts";
import { Operator, Screen } from "./ws-client.ts";

const REAL_SIM = path.resolve(path.dirname(SERVER_ENTRY), "..", "..", "sim", "index.ts") /* a path for the hook to intercept, never imported here */;
const HOOK = path.join(FIXTURES, "hooks", "break-real-sim.mjs");

async function bootWithBrokenRealSim(t: test.TestContext, root: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "orchestrate-6-fix-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const marker = path.join(dir, "real-sim-loads");
  fs.writeFileSync(marker, "");
  const server = await startServer({
    fixtureRoot: root,
    env: { NODE_OPTIONS: `--import=${HOOK}`, REAL_SIM_PATH: REAL_SIM, SIM_LOAD_MARKER: marker, LOAD_TIMEOUT_MS: "400" },
  });
  t.after(() => server.stop());
  return { server, loads: () => fs.readFileSync(marker, "utf8") };
}

test("the hook really breaks the real sim (control)", async () => {
  const marker = path.join(os.tmpdir(), `orchestrate-6-fix-control-${process.pid}`);
  fs.writeFileSync(marker, "");
  const { spawnSync } = await import("node:child_process");
  const r = spawnSync(process.execPath, [`--import=${HOOK}`, "-e", `import(${JSON.stringify(REAL_SIM)}).then(() => console.log("loaded"), (e) => console.log("failed:", e.message))`], {
    env: { PATH: process.env.PATH ?? "", REAL_SIM_PATH: REAL_SIM, SIM_LOAD_MARKER: marker }, encoding: "utf8",
  });
  const out = r.stdout + r.stderr;
  fs.rmSync(marker, { force: true });
  assert.match(out, /failed: broken sim/);
});

test("a broken real sim does not stop a fixture-root boot, and the real sim is never loaded", async (t) => {
  const { server, loads } = await bootWithBrokenRealSim(t, path.join(FIXTURES, "roots", "sim-broken"));
  assert.match(server.log(), /sim: failed to load sim\/index\.ts, using stand-in/);
  const h = await (await fetch(`${server.base}/health`)).json() as { sim: string };
  assert.equal(h.sim, "stand-in");
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  const tick = (await screen.waitForState(() => true)).tick;
  await screen.waitForState((w) => w.tick > tick + 5); // the tick loop runs on the stand-in
  assert.doesNotMatch(server.log(), /broken sim|tick failed/);
  assert.equal(loads(), "", "nothing imported the real sim/index.ts");
});

test("a fixture root with a working sim never loads the real sim either", async (t) => {
  const { server, loads } = await bootWithBrokenRealSim(t, path.join(FIXTURES, "beats"));
  const screen = await new Screen(server.wsBase).connect();
  t.after(() => screen.close());
  const tick = (await screen.waitForState(() => true)).tick;
  await screen.waitForState((w) => w.tick > tick + 5);
  assert.equal(loads(), "", "nothing imported the real sim/index.ts");
});
