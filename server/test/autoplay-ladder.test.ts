// Auto-play paced for the graded response (#65), end to end: the real server, the real sim and the stand-in RUN brain, at the stage's tick rate.
// "Ends saved" means the Bank is standing and the world is `saved` when the Recall + Brake beat finishes, before the Rewind (RUN off) kills it on purpose.
import test from "node:test";
import assert from "node:assert/strict";
import type { ServerMsg, World } from "../../shared/types.ts";
import { startRunBrainServer } from "./harness.ts";
import { Operator, Screen } from "./ws-client.ts";

const STAGE_TICK_MS = 250;
// Only the pauses that are not under test are shortened; the Shock, Futures, Blocked and Defense pauses are the real tables.
const SHORT = { AUTOPLAY_PAUSE_AFTER_RESET_MS: "300", AUTOPLAY_PAUSE_AFTER_DIFF_MS: "300", AUTOPLAY_PAUSE_AFTER_KILL_MS: "300", AUTOPLAY_PAUSE_AFTER_REWIND_MS: "300" };

async function autoplay(t: test.TestContext, env: Record<string, string>) {
  const server = await startRunBrainServer({ tickMs: STAGE_TICK_MS, env: { ...SHORT, ...env } });
  t.after(() => server.stop());
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  const at: Record<string, number> = {};
  const states: { ms: number; w: World }[] = [];
  const t0 = Date.now();
  const watch = (m: ServerMsg) => {
    if (m.t === "beat" && m.status === "running") at[m.name] ??= Date.now() - t0;
    if (m.t === "beat" && m.status === "done") at[`${m.name}:done`] ??= Date.now() - t0;
  };
  const origPush = op.messages.push.bind(op.messages);
  op.messages.push = (...ms: ServerMsg[]) => { for (const m of ms) { watch(m); if (m.t === "state") states.push({ ms: Date.now() - t0, w: m.world }); } return origPush(...ms); };
  op.op({ t: "autoplay", on: true });
  await op.waitFor((m) => m.t === "beat" && m.name === "rewind" && m.status === "done", 180_000, "rewind done");
  const beforeRewind = states.filter((s) => s.ms <= at["rewind"]!).map((s) => s.w);
  return { server, at, states, beforeRewind };
}

const ladderOf = (w: World) => (w as World & { ladder?: { level: number } }).ladder;

for (const ladder of ["on", "off"]) {
  test(`auto-play with LADDER=${ladder} against the real sim and the stand-in RUN brain ends with the Bank saved`, { timeout: 200_000 }, async (t) => {
    const r = await autoplay(t, ladder === "off" ? { LADDER: "off" } : {});
    const lead = (r.at["apply_defense"]! - r.at["shock:done"]!) / 1000; // seconds from the Headline to the Recall + Brake beat
    const last = r.beforeRewind.at(-1)!;
    assert.equal(r.beforeRewind.some((w) => w.bank.failed), false, "the Bank never fails before the Rewind");
    assert.equal(last.phase, "saved");
    assert.equal(last.bank.failed, false);
    if (ladder === "on") {
      assert.ok(lead >= 22 && lead <= 35, `the Recall lands ${lead.toFixed(1)} s after the Headline`);
      assert.ok(r.beforeRewind.some((w) => (ladderOf(w)?.level ?? 0) >= 3), "the ladder steps 1 to 3 ran during the pauses");
    } else {
      assert.ok(lead >= 55, `today's pauses: the Recall lands ${lead.toFixed(1)} s after the Headline`);
      assert.equal(r.states.some((s) => ladderOf(s.w) !== undefined), false, "no ladder state with LADDER=off");
    }
  });
}
