#!/usr/bin/env node
// Pre-stage checklist. Run on the demo host: `cd server && npm run preflight`
// Env: LOCAL_URL (default http://localhost:8080), PUBLIC_URL (what phones will open), ARCHIL_API_KEY + ARCHIL_REGION (optional, checks the plan).
// Prints PASS / WARN / FAIL per check and never prints secrets.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const LOCAL = (process.env.LOCAL_URL ?? "http://localhost:8080").replace(/\/+$/, "");
const PUBLIC = (process.env.PUBLIC_URL ?? "").replace(/\/+$/, "");
const KEY = process.env.ARCHIL_API_KEY ?? "";
const REGION = process.env.ARCHIL_REGION ?? "aws-us-east-1";
const CONTROL = `https://control.green.${REGION.replace(/^aws-/, "")}.aws.prod.archil.com`;

let fails = 0, warns = 0;
const out = (level, name, detail = "") => {
  if (level === "FAIL") fails++; if (level === "WARN") warns++;
  console.log(`${level.padEnd(4)}  ${name}${detail ? "  " + detail : ""}`);
};
const get = async (url, opts = {}) => {
  const t = performance.now();
  try {
    const r = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(8000), ...opts });
    return { r, ms: Math.round(performance.now() - t) };
  } catch (e) { return { err: String(e.cause?.code ?? e.message ?? e) }; }
};

// 1. local server
{
  const { r, err, ms } = await get(`${LOCAL}/health`);
  if (err || !r.ok) out("FAIL", "server /health", err ?? `HTTP ${r.status}`);
  else {
    const h = await r.json();
    out("PASS", "server /health", `${ms} ms, tick ${h.tick}, run ${h.runId ?? "?"}`);
    h.opProtected === false ? out("FAIL", "/op protected", "OP_KEY is not set: anyone with the URL can drive the demo") : out("PASS", "/op protected");
    if (h.archil?.mode === "live") out("PASS", "Archil engine", "live");
    else out("FAIL", "Archil engine", `mode=${h.archil?.mode ?? "unknown"}: the screen would show NON-measured numbers`);
  }
}

// 2. screen build and QR
fs.existsSync(path.join(ROOT, "screen/dist/index.html")) ? out("PASS", "screen/dist built") : out("FAIL", "screen/dist missing", "cd screen && npm run build");
{
  const { r, err } = await get(`${LOCAL}/qr.svg`);
  err || !r.ok ? out("WARN", "/qr.svg", err ?? `HTTP ${r.status}`) : out("PASS", "/qr.svg");
}

// 3. the URL phones will actually open
if (!PUBLIC) out("WARN", "PUBLIC_URL not set", "QR will encode whatever host the request used");
else {
  const { r, err, ms } = await get(`${PUBLIC}/health`);
  if (err) out("FAIL", "public URL reachable", err);
  else if (r.status >= 300 && r.status < 400) {
    const loc = r.headers.get("location") ?? "";
    out("FAIL", "public URL reachable", `HTTP ${r.status} -> ${loc.slice(0, 70)}. If this is a Coder auth redirect, the port is still owner-only: set it to Public in Open ports`);
  } else if (!r.ok) out("FAIL", "public URL reachable", `HTTP ${r.status}`);
  else out("PASS", "public URL reachable", `${ms} ms (test it from a phone on cellular too)`);
  const qr = await get(`${PUBLIC}/join`);
  qr.r?.ok ? out("PASS", "public /join") : out("FAIL", "public /join", qr.err ?? `HTTP ${qr.r.status}`);
}

// 4. Archil plan: ask the API instead of trusting anyone's memory
if (!KEY) out("WARN", "Archil plan", "ARCHIL_API_KEY not set, skipped");
else {
  let shown = false;
  for (const ep of ["/api/billing/subscription", "/api/billing/summary"]) {
    const { r, err } = await get(`${CONTROL}${ep}`, { headers: { Authorization: `Bearer ${KEY}` } });
    if (err || !r.ok) { out("WARN", `Archil ${ep}`, err ?? `HTTP ${r.status}`); continue; }
    const body = await r.json().catch(() => null);
    const d = body?.data ?? body;
    // print only plan-ish fields, never the whole payload
    const pick = (o) => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => /plan|tier|limit|credit|concurren|status|name/i.test(k)));
    out("PASS", `Archil ${ep}`, JSON.stringify(pick(d)).slice(0, 400));
    shown = true;
  }
  if (!shown) out("WARN", "Archil plan", "billing endpoints unavailable; check console.archil.com/billing by hand");
  out("WARN", "Archil caps", "Free = 5 concurrent sandboxes, 1,000 exec calls/mo (docs). Count exec calls per run before relying on the Free cap. Anything else must be confirmed in writing");
}

console.log(`\n${fails} FAIL, ${warns} WARN`);
process.exit(fails ? 1 : 0);
