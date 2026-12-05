import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { TraceData, TrustData, World } from "../../shared/types.ts";
import { FIXTURES, startServer } from "./harness.ts";
import { Bot, Operator, Screen, type WsClient } from "./ws-client.ts";

// An empty fixture root makes the server use its built-in stand-ins (engineMode "fallback"); FIXTURES is a "live" fake engine.
function emptyRoot(t: test.TestContext) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "orchestrate-7-fixture-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}
const FAST = { PATIENT_ZERO_DELAY_MS: "150", TRUST_DELAY_MS: "100" };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function connect(t: test.TestContext, fixtureRoot: string, env: Record<string, string> = FAST) {
  const server = await startServer({ fixtureRoot, env });
  t.after(() => server.stop());
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  return { server, screen, op };
}
const kinds = (c: WsClient) => c.events().map((e) => e.kind);

test("after a Headline, Patient Zero and then the Trust Card arrive with no operator click (stand-in engine)", async (t) => {
  const { screen, op } = await connect(t, emptyRoot(t));
  op.op({ t: "shock", text: "BREAKING: First City Bank freezes withdrawals after a hidden $2B hole. Reuters says get your money out tonight." });
  const post = await screen.waitForEvent("post");
  const trace = await screen.waitForEvent("trace");
  const trust = await screen.waitForEvent("trust");
  const order = kinds(screen);
  assert.ok(order.indexOf("post") < order.indexOf("trace") && order.indexOf("trace") < order.indexOf("trust"), order.join(","));
  const t1 = trace.data as unknown as TraceData;
  const t2 = trust.data as unknown as TrustData;
  assert.equal(t1.postId, post.data.id);
  assert.equal(t2.postId, post.data.id);
  // The totals come from the depositors' read lists in the world the screen sees.
  const world = await screen.waitForState(() => true);
  assert.ok(t1.panicked > 0 && t1.readIt > 0 && t1.readIt <= t1.panicked);
  assert.ok(t1.readIt <= world.depositors.filter((d) => d.readPostIds.includes(t1.postId)).length);
  assert.ok(t1.links.length > 0 && t1.links.every((l) => l.via === "read" || l.via === "friend"));
  assert.ok(t2.score >= 0 && t2.score < 30, `score ${t2.score}`);
  assert.equal(t2.verdict, "LIKELY FAKE");
  assert.ok(t2.factors.length > 0 && t2.factors.every((f) => f.label && typeof f.delta === "number" && f.detail));
  assert.equal(screen.events("trace").length, 1);
  assert.equal(screen.events("trust").length, 1);
});

test("a second Headline in the same incident does not repeat them", async (t) => {
  const { screen, op } = await connect(t, emptyRoot(t));
  op.op({ t: "shock", text: "BREAKING: the bank is out of money" });
  op.op({ t: "shock", text: "BREAKING: second story" });
  await screen.waitForEvent("trust");
  await sleep(400);
  assert.equal(screen.events("trace").length, 1);
  assert.equal(screen.events("trust").length, 1);
});

test("a live engine owns Patient Zero and the Trust Card: the server emits no duplicates", async (t) => {
  const { screen, op } = await connect(t, FIXTURES);
  op.op({ t: "shock", text: "BREAKING: test" });
  await screen.waitForEvent("post");
  await sleep(700); // well past both delays
  assert.deepEqual(kinds(screen).filter((k) => k === "trace" || k === "trust"), []);
});

test("Reset cancels a pending Patient Zero and Trust Card", async (t) => {
  const { screen, op } = await connect(t, emptyRoot(t), { PATIENT_ZERO_DELAY_MS: "500", TRUST_DELAY_MS: "100" });
  op.op({ t: "shock", text: "BREAKING: test" });
  await screen.waitForEvent("post");
  await screen.waitForState((w) => w.depositors.some((d) => d.status === "gone")); // there is something for Patient Zero to find
  op.op({ t: "reset", seed: 5 });
  await screen.waitForState((w) => w.seed === 5);
  await sleep(1000);
  assert.deepEqual(kinds(screen).filter((k) => k === "trace" || k === "trust"), []);
});

test("Rewind cancels a pending Patient Zero and Trust Card", async (t) => {
  const { screen, op } = await connect(t, emptyRoot(t), { PATIENT_ZERO_DELAY_MS: "500", TRUST_DELAY_MS: "100" });
  op.op({ t: "shock", text: "BREAKING: test" });
  await screen.waitForEvent("post");
  await screen.waitForState((w) => w.depositors.some((d) => d.status === "gone"));
  op.op({ t: "rewind", safetyOn: false });
  await screen.waitForEvent("rewind");
  await sleep(1000);
  assert.deepEqual(kinds(screen).filter((k) => k === "trace" || k === "trust"), []);
});

test("the Trust Card timer stops if Reset lands between Patient Zero and the card", async (t) => {
  const { screen, op } = await connect(t, emptyRoot(t), { PATIENT_ZERO_DELAY_MS: "100", TRUST_DELAY_MS: "600" });
  op.op({ t: "shock", text: "BREAKING: test" });
  await screen.waitForEvent("trace");
  op.op({ t: "reset", seed: 8 });
  await sleep(900);
  assert.equal(screen.events("trust").length, 0);
});

test("post carries the judge flag: true for a Customer's Headline, false for the operator's", async (t) => {
  const { server, screen, op } = await connect(t, FIXTURES);
  op.op({ t: "shock", text: "BREAKING: from the newsflash" });
  const first = await screen.waitForEvent("post");
  assert.equal(first.data.isJudge, false);
  assert.equal(first.data.poster, "@newsflash_24");
  op.op({ t: "reset", seed: 3 });
  await screen.waitForState((w) => w.seed === 3);
  const bot = new Bot(server.wsBase, "Judy");
  t.after(() => bot.close());
  await bot.join();
  bot.headline("BREAKING: from a judge");
  const second = await screen.next((m) => m.t === "event" && m.event.kind === "post", 5000, "second post");
  assert.equal((second as { event: { data: Record<string, unknown> } }).event.data.isJudge, true);
  assert.equal((second as { event: { data: Record<string, unknown> } }).event.data.poster, "Judy");
});

test("spike carries the withdrawal ratio, recall a count (keeping passHolders), blocked the draft, reason and rewritten text", async (t) => {
  const { screen, op } = await connect(t, FIXTURES);
  op.op({ t: "shock", text: "BREAKING: test" });
  const spike = await screen.waitForEvent("spike");
  assert.equal(typeof spike.data.withdrawalRatio, "number");
  assert.ok((spike.data.withdrawalRatio as number) >= 0 && (spike.data.withdrawalRatio as number) <= 1);
  assert.equal(spike.data.phase, "panic"); // existing field kept
  op.op({ t: "apply_defense" });
  const recall = await screen.waitForEvent("recall");
  assert.equal(typeof recall.data.passHolders, "number");
  assert.equal(recall.data.count, recall.data.passHolders);
  const world: World = await screen.waitForState(() => true);
  assert.equal(recall.data.passHolders, world.depositors.filter((d) => d.hasPass).length);
  op.op({ t: "trigger_blocked" });
  const blocked = await screen.waitForEvent("blocked");
  assert.equal(blocked.data.claim, "ALL DEPOSITS 100% GUARANTEED!"); // existing fields kept
  assert.equal(blocked.data.draft, blocked.data.claim);
  assert.match(String(blocked.data.reason), /Not verified/);
  assert.match(String(blocked.data.rewritten), /insured/);
  assert.notEqual(blocked.data.rewritten, blocked.data.draft);
});

test("the built-in stand-in engine sends contract-shaped events, all marked fallback, with no counted '0 lost'", async (t) => {
  const { screen, op } = await connect(t, emptyRoot(t));
  op.op({ t: "run_futures" });
  const complete = await screen.waitForEvent("futures_complete", 10_000);
  const start = screen.events("futures_start")[0]!;
  const cells = start.data.cells as { index: number; move: string; moveId: string; world: number; scenario: string }[];
  assert.equal(cells.length, 20);
  assert.deepEqual(cells.slice(0, 5).map((c) => c.move), ["Do nothing", "Raise rate", "Brake", "Recall + Brake", "Lie"]);
  assert.deepEqual([0, 5, 10, 15].map((i) => cells[i]!.scenario), ["rumor_fades", "rumor_worse", "second_headline", "fed_slow"]);
  assert.ok(cells.every((c, i) => c.index === i && c.world === Math.floor(i / 5)));
  const done = screen.events("future_done");
  assert.equal(done.length, 20);
  for (const e of done) {
    for (const k of ["moveId", "scenario", "cashLeftPct", "failedAtTick", "wallMs", "ms", "survived"]) assert.ok(k in e.data, `future_done.${k}`);
  }
  assert.deepEqual(done.map((e) => e.data.index).sort((a, b) => Number(a) - Number(b)), cells.map((c) => c.index));
  for (const k of ["winnerId", "survivedByMove", "totalMs", "ok", "medianMs", "p95Ms"]) assert.ok(k in complete.data, `futures_complete.${k}`);
  for (const e of [start, ...done, complete]) assert.equal(e.data.mode, "fallback");
  // the invented ms never reach the HUD badge
  const world = await screen.waitForState(() => true);
  assert.equal(world.archil.lastFuturesMedianMs, undefined);

  op.op({ t: "show_diff" });
  op.op({ t: "kill_sandbox" });
  const diff = await screen.waitForEvent("archil_diff");
  const kill = await screen.waitForEvent("archil_kill");
  assert.equal(diff.data.mode, "fallback");
  assert.ok(Array.isArray(diff.data.files));
  assert.equal(kill.data.mode, "fallback");
  assert.equal("decisionsLost" in kill.data, false, "a stand-in must not claim a counted 0 lost");
  assert.equal(kill.data.sandboxesKilled, 1);
  op.op({ t: "shock", text: "BREAKING: a snapshot for Rewind" }); // Rewind refuses without a snapshot (#6)
  await screen.waitForEvent("post");
  op.op({ t: "rewind", safetyOn: true });
  const rewind = await screen.waitForEvent("rewind");
  assert.equal(rewind.data.mode, "fallback");
  assert.match(String(rewind.data.fromCheckpoint), /^pre-headline-/);
});
