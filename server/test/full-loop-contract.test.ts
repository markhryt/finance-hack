import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { startServer } from "./harness.ts";
import { connectAll, contractChecks, playBeats } from "./full-loop.ts";

// An empty fixture root: the server runs its built-in stand-in sim and engine and never reaches the real archil/ or sim/.
test("a full beat sequence emits every event kind the screen needs, with the superset fields (stand-in engine)", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "orchestrate-25-fixture-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const server = await startServer({ fixtureRoot: dir, tickMs: 20, env: { PATIENT_ZERO_DELAY_MS: "200", TRUST_DELAY_MS: "100" } });
  t.after(() => server.stop());
  assert.match(server.log(), /engine=stand-in \(fallback\)/);
  assert.doesNotMatch(server.log(), /loaded (fixture )?(archil|sim)\/index\.ts/);

  const run = await connectAll(server.wsBase);
  t.after(() => run.stop());
  await playBeats(run);

  const checks = contractChecks(run);
  assert.ok(checks.length >= 15);
  for (const c of checks) await t.test(c.name, () => c.run());
});
