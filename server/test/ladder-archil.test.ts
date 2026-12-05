// Graded response x Archil beats (#69), over WebSockets: with the ladder on, the diff beat still tells the story and the kill test leaves world.ladder alone.
// Stand-in engine (fixtures/roots/ladder-archil): it keeps the World the server hands to the pre-brake and post-brake hooks, as the real engine does.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { FIXTURES, startServer, type RunningServer } from "./harness.ts";
import { Operator, Screen } from "./ws-client.ts";
import type { World } from "../../shared/types.ts";

type Ladder = { level: number; borrowed: number; steps: { level: number; id: string }[] };
const ladderOf = (w: World | undefined) => (w as (World & { ladder?: Ladder }) | undefined)?.ladder;

async function run(t: test.TestContext, env: Record<string, string> = {}) {
  const server: RunningServer = await startServer({ fixtureRoot: path.join(FIXTURES, "roots", "ladder-archil"), env: { RUN_BRAIN_DELAYS_MS: "100,200,300", ...env } });
  t.after(() => server.stop());
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  await screen.waitForState(() => true);
  return { screen, op };
}
const done = (op: Operator, name: string) => op.waitFor((m) => m.t === "beat" && m.name === name && m.status === "done", 5000, `${name} done`);

test("with the ladder on, the diff panel shows the Bank message change and the ladder field (recall step)", async (t) => {
  const { screen, op } = await run(t);
  op.op({ t: "shock", text: "HOLD: diff test" });
  await screen.waitForState((x) => ladderOf(x)?.level === 3, 5000, "steps 1-3");
  op.op({ t: "trigger_blocked" });
  await screen.waitForEvent("blocked");
  op.op({ t: "apply_defense" });
  await screen.waitForState((x) => ladderOf(x)?.steps.some((s) => s.id === "recall") === true, 5000, "step 4");
  op.op({ t: "show_diff" });
  const diff = await screen.waitForEvent("archil_diff");
  const files = diff.data.files as { path: string; lines: string[] }[];
  const lines = files.find((f) => f.path === "bank/world.json")!.lines;
  assert.ok(lines.some((l) => l.startsWith("bank.message:")), `bank.message missing in ${JSON.stringify(lines)}`);
  assert.ok(lines.includes("ladder.level: 3 → 4"), `ladder.level missing in ${JSON.stringify(lines)}`);
  assert.ok(lines.some((l) => l.startsWith("ladder.steps[recall].") && l.includes("∅ →")), "the recall step is new in post-brake");
  assert.ok(lines.every((l) => !l.startsWith("ladder.steps[pace]") && !l.startsWith("ladder.steps[notice]")), "steps 1-3 were already in the pre-brake checkpoint");
  assert.ok(lines.length >= 3 && lines.length <= 12, `${lines.length} lines`);
});

test("after the Kill-the-Bodyguard test the live world and the saved copy still carry world.ladder with the steps already fired", async (t) => {
  const { screen, op } = await run(t);
  op.op({ t: "shock", text: "HOLD: kill test" });
  await screen.waitForState((x) => ladderOf(x)?.level === 3, 5000, "steps 1-3");
  op.op({ t: "apply_defense" });
  await screen.waitForState((x) => ladderOf(x)?.level === 4, 5000, "step 4");
  const before = ladderOf(screen.world)!;
  op.op({ t: "kill_sandbox" });
  const kill = await screen.waitForEvent("archil_kill");
  await done(op, "kill_sandbox");
  assert.deepEqual(kill.data.diskLadderSteps, ["pace", "notice", "liquidity", "recall"], "the post-brake copy on the stand-in disk carries every fired step");
  const after = await screen.waitForState((x) => x.archil.sandboxesKilled === 1);
  const l = ladderOf(after)!;
  assert.ok(l, "world.ladder survives the kill");
  assert.deepEqual(l.steps.map((s) => s.id).slice(0, before.steps.length), before.steps.map((s) => s.id));
  assert.ok(l.level >= before.level);
  assert.equal(after.bank.brakeOn, true);
});
