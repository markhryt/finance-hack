// Ambient news over the real WebSocket path: idle posts on a timer, marked ambient, never in the sim, and none once a Headline is live.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { FIXTURES, startServer } from "./harness.ts";
import { Operator, Screen } from "./ws-client.ts";

const BEATS = path.join(FIXTURES, "beats");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

test("idle: ambient posts arrive on a timer, stay out of the sim, and stop once a Headline is live", async (t) => {
  const server = await startServer({ fixtureRoot: BEATS, tickMs: 20, env: { AMBIENT_MS: "60" } });
  t.after(() => server.stop());
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));

  const ambient = () => screen.events("post").filter((e) => e.data.ambient === true);
  await screen.waitForEvent("post");
  await sleep(300);
  assert.ok(ambient().length >= 2, `expected a few ambient posts, got ${ambient().length}`);
  assert.ok(ambient().every((e) => typeof e.data.text === "string" && e.data.text && typeof e.data.poster === "string"));
  assert.equal(screen.world!.posts.length, 0, "ambient posts are never injected into the sim");
  assert.equal(screen.world!.phase, "idle");

  op.op({ t: "shock", text: "HOLD: ambient test" });
  await screen.next((m) => m.t === "event" && m.event.kind === "post" && m.event.data.ambient !== true, 3000, "the real Headline post");
  const seen = ambient().length;
  await sleep(400);
  assert.equal(ambient().length, seen, "no ambient posts once the Headline is live");
  assert.equal(screen.world!.posts.length, 1, "only the real Headline is in the sim");
});

test("AMBIENT_MS=0 turns ambient news off", async (t) => {
  const server = await startServer({ fixtureRoot: BEATS, tickMs: 20, env: { AMBIENT_MS: "0" } });
  t.after(() => server.stop());
  const screen = await new Screen(server.wsBase).connect();
  t.after(() => screen.close());
  await sleep(300);
  assert.equal(screen.events("post").length, 0);
});
