// Full-loop proof: starts the real server on a free port with the stand-in sim and engine (no Archil, no credentials),
// connects bot Customers, a screen and an operator, plays the beats in stage order and checks what the screen received.
// Run: cd server && npm run full-loop   Exit code 0 = every check passed, 1 = something failed.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { startServer, type RunningServer } from "../test/harness.ts";
import { connectAll, contractChecks, playBeats, type LoopRun } from "../test/full-loop.ts";

const BOTS = Number(process.env.BOTS) > 0 ? Number(process.env.BOTS) : 4;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "full-loop-fixture-")); // empty: the server uses its built-in stand-ins
let server: RunningServer | undefined;
let run: LoopRun | undefined;
let failures = 0;
const report = (ok: boolean, name: string, detail = "") => { if (!ok) failures++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `\n      ${detail}` : ""}`); };
const why = (e: unknown) => (e instanceof Error ? e.message : String(e)).split("\n")[0]!;

try {
  server = await startServer({ fixtureRoot: dir, tickMs: 20, env: { PATIENT_ZERO_DELAY_MS: "300", TRUST_DELAY_MS: "150" } });
  console.log(`server on ${server.base} (stand-in engine, fixture root ${dir})`);
  report(/engine=stand-in \(fallback\)/.test(server.log()), "server runs the stand-in engine");
  run = await connectAll(server.wsBase, BOTS);
  report(true, `${run.bots.length} bot Customers joined`, run.bots.map((b) => `${b.name}=${b.depId}`).join(" "));
  const t0 = Date.now();
  await playBeats(run);
  report(true, "beats played in stage order", `Headline, Patient Zero, Trust Card, futures, blocked, defense, diff, kill, Rewind (${Date.now() - t0} ms)`);
  for (const c of contractChecks(run)) {
    try { c.run(); report(true, c.name); } catch (e) { report(false, c.name, why(e)); }
  }
} catch (e) {
  report(false, "full loop", why(e));
  if (server) console.log(`--- server log (tail) ---\n${server.log().split("\n").slice(-15).join("\n")}`);
} finally {
  await run?.stop().catch(() => {});
  await server?.stop().catch(() => {});
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(failures ? `\nFULL LOOP: FAILED (${failures} problem${failures > 1 ? "s" : ""})` : "\nFULL LOOP: PASSED");
process.exit(failures ? 1 : 0);
