// The whole demo loop, driven the way the stage runs it, plus the screen contract checks. Shared by the contract test
// (test/full-loop-contract.test.ts) and `npm run full-loop` (scripts/full-loop.ts). Stand-in engine only: the caller
// passes a server started on a fixture root, so nothing here can reach the real Archil.
import assert from "node:assert/strict";
import type { Event, ServerMsg, TraceData, TrustData, World } from "../../shared/types.ts";
import { Bot, Operator, Screen, spawnBots } from "./ws-client.ts";

export const HEADLINE = "BREAKING: First City Bank freezes withdrawals after a hidden $2B hole. Reuters says get your money out tonight.";
const MOVES = ["Do nothing", "Raise rate", "Brake", "Recall + Brake", "Lie"];
const SCENARIOS = ["rumor_fades", "rumor_worse", "second_headline", "fed_slow"];

export interface LoopRun {
  screen: Screen;
  op: Operator;
  bots: Bot[];
  /** Operator beat acknowledgements, in the order they arrived. */
  acks: Extract<ServerMsg, { t: "beat" }>[];
  stop: () => Promise<void>;
}

/** Connect a screen, an operator and `nBots` bot Customers (some holding a Pass), and wait until each bot is seated. */
export async function connectAll(wsBase: string, nBots = 4): Promise<LoopRun> {
  const screen = await new Screen(wsBase).connect();
  const op = await new Operator(wsBase).connect();
  const holders = await spawnBots(wsBase, Math.ceil(nBots / 2), { prefix: "Pass", hasPass: true });
  const others = await spawnBots(wsBase, Math.floor(nBots / 2), { prefix: "Plain" });
  const bots = [...holders, ...others];
  const acks: LoopRun["acks"] = [];
  const watch = setInterval(() => {
    for (const m of op.messages) if (m.t === "beat" && !acks.includes(m)) acks.push(m);
  }, 5);
  return { screen, op, bots, acks, stop: async () => { clearInterval(watch); await Promise.all([screen.close(), op.close(), ...bots.map((b) => b.close())]); } };
}

/** Send one operator beat and wait for the server to say it is done. A failed or ignored beat throws. */
export async function beat(op: Operator, msg: Parameters<Operator["op"]>[0], ms = 10_000): Promise<void> {
  const ack = op.next((m) => m.t === "beat" && m.name === msg.t && m.status !== "running", ms, `${msg.t} to finish`);
  op.op(msg);
  const a = (await ack) as Extract<ServerMsg, { t: "beat" }>;
  if (a.status !== "done") throw new Error(`${msg.t} ${a.status}${a.error ? `: ${a.error}` : ""}`);
}

/** Join is done by connectAll. This is the rest, in stage order: Headline, Patient Zero, Trust Card, futures, gate, defense, diff, kill, Rewind. */
export async function playBeats(run: LoopRun, opts: { waitMs?: number } = {}): Promise<void> {
  const { screen, op, bots } = run;
  const ms = opts.waitMs ?? 15_000;
  bots[0]!.headline(HEADLINE); // a Customer's Headline, as on the night
  await screen.waitForEvent("post", ms);
  await screen.waitForEvent("spike", ms);
  await screen.waitForEvent("trace", ms); // Patient Zero and the Trust Card arrive with no operator click
  await screen.waitForEvent("trust", ms);
  for (const b of bots) b.withdraw();
  await screen.waitForEvent("withdrawal", ms);
  await beat(op, { t: "run_futures" }, ms);
  await screen.waitForEvent("futures_complete", ms);
  await beat(op, { t: "trigger_blocked" }, ms);
  await screen.waitForEvent("blocked", ms);
  await beat(op, { t: "apply_defense" }, ms);
  await beat(op, { t: "show_diff" }, ms);
  await beat(op, { t: "kill_sandbox" }, ms);
  const posts = screen.events("post").length;
  await beat(op, { t: "rewind", safetyOn: false }, ms); // the RUN-off replay: the bank is allowed to fail
  await screen.waitFor((m) => m.t === "event" && m.event.kind === "post" && screen.events("post").length > posts, ms, "the replayed post");
  await screen.waitForEvent("bank_failed", ms);
  await screen.waitForState((w) => w.bank.failed, ms, "a state with the bank failed"); // the event is sent just before that tick's state
}

export interface Check { name: string; run: () => void }

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const ev = (screen: Screen, kind: string) => {
  const e = screen.events(kind);
  assert.ok(e.length > 0, `no ${kind} event reached the screen`);
  return e;
};
const first = (screen: Screen, kind: string): Event => ev(screen, kind)[0]!;
const has = (d: Record<string, unknown>, keys: string[], what: string) => { for (const k of keys) assert.ok(k in d && d[k] !== undefined, `${what} is missing ${k}`); };

/** One check per event kind the screen needs, each asserting the superset fields from #7 (shared/types.ts, archil/CONTRACT.md sections 3 and 3b). */
export function contractChecks(run: LoopRun): Check[] {
  const { screen, bots } = run;
  const world = () => screen.world as World;
  return [
    { name: "join: every bot has a Depositor in the world the screen sees", run() {
      for (const b of bots) assert.ok(b.depId && world().depositors.some((d) => d.id === b.depId), `${b.name} not seated`);
    } },
    { name: "post: id, text, poster, isJudge (true for a Customer's Headline)", run() {
      const p = first(screen, "post").data;
      has(p, ["id", "text", "poster", "isJudge"], "post");
      assert.equal(typeof p.id, "string");
      assert.equal(p.isJudge, true);
      assert.equal(p.poster, bots[0]!.name);
      assert.ok(screen.events("post").length >= 2, "Rewind must replay the post");
    } },
    { name: "spike: phase and withdrawalRatio in 0..1", run() {
      const s = first(screen, "spike").data;
      has(s, ["phase", "withdrawalRatio"], "spike");
      assert.ok(isNum(s.withdrawalRatio) && s.withdrawalRatio >= 0 && s.withdrawalRatio <= 1, `ratio ${String(s.withdrawalRatio)}`);
      assert.equal(s.phase, "panic");
    } },
    { name: "trace (Patient Zero): TraceData fields, links via read or friend", run() {
      const t = first(screen, "trace").data as unknown as TraceData;
      has(t as unknown as Record<string, unknown>, ["postId", "poster", "text", "panicked", "readIt", "viaFriend", "share", "copiedBy", "links", "reason"], "trace");
      assert.equal(t.postId, first(screen, "post").data.id);
      assert.ok(t.panicked > 0 && t.readIt > 0 && t.readIt <= t.panicked, `panicked ${t.panicked} readIt ${t.readIt}`);
      assert.ok(isNum(t.viaFriend) && isNum(t.share) && t.share >= 0 && t.share <= 1);
      assert.ok(Array.isArray(t.copiedBy));
      assert.ok(t.links.length > 0 && t.links.every((l) => l.from && l.to && (l.via === "read" || l.via === "friend")));
      assert.equal(typeof t.reason, "string");
    } },
    { name: "trust (Trust Card): score, verdict, factors", run() {
      const t = first(screen, "trust").data as unknown as TrustData;
      has(t as unknown as Record<string, unknown>, ["postId", "score", "verdict", "factors"], "trust");
      assert.equal(t.postId, first(screen, "post").data.id);
      assert.ok(isNum(t.score) && t.score >= 0 && t.score <= 100);
      assert.equal(t.verdict, t.score < 30 ? "LIKELY FAKE" : t.score < 60 ? "UNVERIFIED" : "PLAUSIBLE");
      assert.ok(t.factors.length > 0 && t.factors.every((f) => f.label && isNum(f.delta) && f.detail));
    } },
    { name: "order: post, spike, trace, trust; one Patient Zero and one Trust Card", run() {
      const k = screen.events().map((e) => e.kind);
      const at = (x: string) => k.indexOf(x);
      assert.ok(at("post") < at("spike") && at("spike") < at("trace") && at("trace") < at("trust"), k.join(","));
      assert.equal(screen.events("trace").length, 1);
      assert.equal(screen.events("trust").length, 1);
    } },
    { name: "withdrawal: id, name, amount", run() {
      for (const e of ev(screen, "withdrawal")) {
        has(e.data, ["id", "name", "amount"], "withdrawal");
        assert.ok(isNum(e.data.amount) && e.data.amount >= 0);
      }
    } },
    { name: "futures_start: total 20, 20 cells in a 5x4 grid, mode", run() {
      const d = first(screen, "futures_start").data;
      has(d, ["total", "cells", "mode"], "futures_start");
      const cells = d.cells as { index: number; move: string; moveId: string; world: number; scenario: string }[];
      assert.equal(d.total, 20);
      assert.equal(cells.length, 20);
      cells.forEach((c, i) => {
        has(c as unknown as Record<string, unknown>, ["index", "move", "moveId", "world", "scenario"], `cell ${i}`);
        assert.equal(c.index, i);
        assert.equal(c.world, Math.floor(i / 5));
        assert.equal(c.move, MOVES[i % 5]);
        assert.equal(c.scenario, SCENARIOS[Math.floor(i / 5)]);
      });
      assert.ok(d.mode === "live" || d.mode === "fallback");
    } },
    { name: "future_done: 20 tiles, each with index, move, world, ms, survived, cashLeftPct, failedAtTick, wallMs, mode", run() {
      const done = ev(screen, "future_done");
      assert.equal(done.length, 20);
      for (const e of done) {
        has(e.data, ["index", "move", "moveId", "scenario", "world", "ms", "survived", "cashLeftPct", "wallMs", "mode"], "future_done");
        assert.ok("failedAtTick" in e.data, "future_done is missing failedAtTick");
        assert.ok(isNum(e.data.ms) && typeof e.data.survived === "boolean");
      }
      assert.deepEqual(done.map((e) => Number(e.data.index)).sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => i));
    } },
    { name: "futures_complete: winner, winnerId, survivedByMove, medianMs, p95Ms, totalMs, ok, mode", run() {
      const d = first(screen, "futures_complete").data;
      has(d, ["winner", "winnerId", "survivedByMove", "medianMs", "p95Ms", "totalMs", "ok", "mode"], "futures_complete");
      assert.ok(isNum(d.medianMs) && isNum(d.p95Ms) && d.p95Ms >= d.medianMs);
      assert.equal(d.ok, 20);
      assert.deepEqual(Object.keys(d.survivedByMove as object).sort(), [...MOVES].sort());
    } },
    { name: "blocked: claim, draft, reason, rewritten (and the rewrite differs)", run() {
      const b = first(screen, "blocked").data;
      has(b, ["claim", "reason", "draft", "rewritten"], "blocked");
      assert.notEqual(b.rewritten, b.draft);
      assert.ok(String(b.reason).length > 0 && String(b.rewritten).length > 0);
    } },
    { name: "recall: passHolders and count match the world", run() {
      const r = first(screen, "recall").data;
      has(r, ["passHolders", "count"], "recall");
      assert.ok(isNum(r.passHolders) && r.passHolders >= bots.filter((b) => b.hasPass).length);
      assert.equal(r.count, r.passHolders);
    } },
    { name: "brake: on", run() {
      assert.equal(first(screen, "brake").data.on, true);
    } },
    { name: "archil_diff: files, mode", run() {
      const d = first(screen, "archil_diff").data;
      has(d, ["files", "mode"], "archil_diff");
      assert.ok(Array.isArray(d.files) && d.files.length > 0);
    } },
    { name: "archil_kill: sandboxesKilled, mode, and no counted 0 lost from a stand-in", run() {
      const k = first(screen, "archil_kill").data;
      has(k, ["sandboxesKilled", "mode", "recoveryMs"], "archil_kill");
      assert.equal(k.sandboxesKilled, 1);
      if (k.mode === "fallback") assert.equal("decisionsLost" in k, false);
    } },
    { name: "rewind: mode, fromCheckpoint, then a replayed post and spike", run() {
      const r = first(screen, "rewind").data;
      has(r, ["mode", "fromCheckpoint"], "rewind");
      const k = screen.events().map((e) => e.kind);
      const i = k.indexOf("rewind");
      assert.ok(k.indexOf("post", i) > i && k.indexOf("spike", i) > i, "no post and spike after the rewind");
    } },
    { name: "bank_failed: the RUN-off replay lets the bank fail", run() {
      has(first(screen, "bank_failed").data, ["cash"], "bank_failed");
      assert.equal(world().bank.failed, true);
    } },
    { name: "stand-in engine: every Archil event is marked fallback", run() {
      for (const kind of ["futures_start", "future_done", "futures_complete", "archil_diff", "archil_kill", "rewind"]) {
        for (const e of ev(screen, kind)) assert.equal(e.data.mode, "fallback", `${kind}.mode`);
      }
    } },
    { name: "operator acks: every beat reported done, none failed", run() {
      const ops = run.acks.filter((a) => a.status !== "running");
      assert.deepEqual(ops.map((a) => a.name), ["run_futures", "trigger_blocked", "apply_defense", "show_diff", "kill_sandbox", "rewind"]);
      assert.ok(ops.every((a) => a.status === "done"), JSON.stringify(ops));
    } },
  ];
}
