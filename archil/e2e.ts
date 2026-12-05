// End-to-end check through p4's REAL server: an operator socket presses the demo
// buttons, a screen socket records what the big screen would receive.
// Start the server first:  cd server && PORT=8099 npm start
// Then:                    cd archil && node e2e.ts [--port=8099] [--skip=kill]
// @ts-ignore: ws types live in server/node_modules/@types, not here
import WebSocket from "../server/node_modules/ws/index.js";

const port = process.argv.find((a) => a.startsWith("--port="))?.slice(7) ?? "8099";
const skip = (process.argv.find((a) => a.startsWith("--skip="))?.slice(7) ?? "").split(",");
const url = (role: string) => `ws://127.0.0.1:${port}/ws?role=${role}${process.env.OP_KEY ? `&key=${process.env.OP_KEY}` : ""}`;
const open = (role: string) => new Promise<WebSocket>((res, rej) => { const s = new WebSocket(url(role)); s.on("open", () => res(s)); s.on("error", rej); });

const screen = await open("screen");
const op = await open("op");
const seen: Array<{ kind: string; data: any; at: number }> = [];
let lastState: any = null;
const t0 = Date.now();
screen.on("message", (raw: unknown) => {
  const m = JSON.parse(String(raw));
  if (m.t === "state") lastState = m.world;
  if (m.t === "event") seen.push({ kind: m.event.kind, data: m.event.data, at: Date.now() - t0 });
});
const wait = (kind: string, timeoutMs = 30000) =>
  new Promise<any>((res, rej) => {
    const start = seen.length;
    const iv = setInterval(() => {
      const hit = seen.slice(start).find((e) => e.kind === kind);
      if (hit) { clearInterval(iv); clearTimeout(to); res(hit); }
    }, 50);
    const to = setTimeout(() => { clearInterval(iv); rej(new Error(`timeout waiting for ${kind}`)); }, timeoutMs);
  });
const press = (m: object) => op.send(JSON.stringify(m));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const results: Record<string, unknown> = {};
try {
  press({ t: "reset", seed: 7 });
  await sleep(1500);
  press({ t: "shock" });
  await sleep(2500);

  const fs = wait("futures_complete");
  press({ t: "run_futures" });
  const fc = (await fs).data;
  const dones = seen.filter((e) => e.kind === "future_done").map((e) => e.data);
  results.futures = { done: dones.length, live: dones.filter((d) => d.mode === "live").length, errors: dones.filter((d) => d.error).length, hedged: dones.filter((d) => d.hedged).length, winner: fc.winner, medianMs: fc.medianMs, p95Ms: fc.p95Ms, totalMs: fc.totalMs, mode: fc.mode };

  press({ t: "apply_defense" });
  await sleep(1000);
  const df = wait("archil_diff");
  press({ t: "show_diff" });
  const d = (await df).data;
  results.diff = { mode: d.mode, ms: d.ms, files: d.files?.map((f: any) => `${f.change} ${f.path} (${f.lines.length} lines)`), sample: d.files?.[0]?.lines?.slice(0, 4), error: d.error };

  if (!skip.includes("kill")) {
    const kf = wait("archil_kill", 60000);
    press({ t: "kill_sandbox" });
    const k = (await kf).data;
    results.kill = { mode: k.mode, recoveryMs: k.recoveryMs, decisionsOnDisk: k.decisionsOnDisk, decisionsLost: k.decisionsLost, error: k.error };
  }

  const rf = wait("rewind");
  press({ t: "rewind", safetyOn: false });
  const r = (await rf).data;
  await sleep(800);
  results.rewind = { mode: r.mode, branch: r.branch, ms: r.ms, restoredTick: r.restoredTick, error: r.error };
  results.stateArchil = lastState?.archil;
  results.eventKindsSeen = [...new Set(seen.map((e) => e.kind))];
  console.log(JSON.stringify(results, null, 1));
} finally {
  op.close();
  screen.close();
}
