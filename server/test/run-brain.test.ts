import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { RUN_BRAIN_ROOT, startRunBrainServer, type RunningServer, type TrustVerdict } from "./harness.ts";
import { Operator, Screen } from "./ws-client.ts";

const FAST: [number, number, number] = [150, 250, 350]; // same order and spacing as 2.5/3.5/4.5 s, 1/17 of the wait

async function shockOn(t: test.TestContext, server: RunningServer) {
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  await screen.waitForState(() => true);
  op.op({ t: "shock", text: "HOLD: stand-in brain" });
  return screen;
}

test("after a Shock the stand-in emits spike (detected), trace and trust, in that order", async (t) => {
  const server = await startRunBrainServer({ delaysMs: FAST });
  t.after(() => server.stop());
  const screen = await shockOn(t, server);
  const trust = await screen.waitForEvent("trust");
  const brain = screen.events().filter((e) => e.kind === "spike" && e.data.detected === true || e.kind === "trace" || e.kind === "trust");
  assert.deepEqual(brain.map((e) => e.kind), ["spike", "trace", "trust"]);
  const post = screen.events("post")[0]!;
  assert.equal((brain[1]!.data as { postId: string }).postId, post.data.id);
  assert.equal(trust.data.postId, post.data.id);
  // the server's own spike (no `detected`) still comes first, with the Headline
  const spikes = screen.events("spike");
  assert.equal(spikes.length, 2);
  assert.equal(spikes[0]!.data.detected, undefined);
});

test("by default the schedule is 2.5 s, 3.5 s and 4.5 s after the Headline and the verdict is not PLAUSIBLE", async (t) => {
  const server = await startRunBrainServer();
  t.after(() => server.stop());
  const t0 = Date.now();
  const screen = await shockOn(t, server);
  const at: number[] = [];
  for (const kind of ["trace", "trust"]) { await screen.waitForEvent(kind, 8000); at.push(Date.now() - t0); }
  const trace = at[0]!, trust = at[1]!;
  assert.ok(trace >= 3400 && trace < 4200, `trace at ${trace} ms`);
  assert.ok(trust >= 4400 && trust < 5200, `trust at ${trust} ms`);
  assert.notEqual(screen.events("trust")[0]!.data.verdict, "PLAUSIBLE");
  assert.equal(screen.events("spike").filter((e) => e.data.detected === true).length, 1);
});

for (const verdict of ["LIKELY FAKE", "UNVERIFIED", "PLAUSIBLE"] as TrustVerdict[]) {
  test(`the Trust verdict is set per test: ${verdict}`, async (t) => {
    const server = await startRunBrainServer({ verdict, delaysMs: FAST });
    t.after(() => server.stop());
    const screen = await shockOn(t, server);
    const trust = await screen.waitForEvent("trust");
    assert.equal(trust.data.verdict, verdict);
  });
}

test("an unknown verdict is refused before the server starts", () => {
  assert.throws(() => startRunBrainServer({ verdict: "SHRUG" as TrustVerdict }), /verdict/);
});

test("a Reset after the Shock cancels the pending brain events", async (t) => {
  const server = await startRunBrainServer({ delaysMs: [300, 400, 500] });
  t.after(() => server.stop());
  const screen = await shockOn(t, server);
  await screen.waitForEvent("post");
  const op = await new Operator(server.wsBase).connect();
  t.after(() => op.close());
  op.op({ t: "reset" });
  await new Promise((r) => setTimeout(r, 800));
  assert.equal(screen.events("trust").length, 0);
  assert.equal(screen.events("spike").filter((e) => e.data.detected === true).length, 0);
});

test("the stand-in loads the real sim and no Archil engine", async (t) => {
  const server = await startRunBrainServer({ delaysMs: FAST });
  t.after(() => server.stop());
  assert.match(server.log(), /sim: loaded fixture sim\/index\.ts/);
  assert.match(server.log(), /archil: loaded fixture archil\/index\.ts/);
  assert.doesNotMatch(server.log(), /loaded archil\/index\.ts/);
  assert.match(server.log(), /active: sim=real, /); // the real sim, not the server's stub
  const health = await (await fetch(`${server.base}/health`)).json() as { archil: { engine: string } };
  assert.equal(health.archil.engine, "live"); // not the server's built-in stand-in, so its own trace/trust listener stays off
  const src = fs.readFileSync(path.join(RUN_BRAIN_ROOT, "archil", "index.ts"), "utf8");
  assert.doesNotMatch(src, /import[^;]*["'][^"']*\/(archil|sim)\/index\.ts["']/);
});
