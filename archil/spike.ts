// P2 Archil spike: measure every primitive RUN needs, on the real team disk.
// Run on the Coder box:  cd ~/finance-hack/archil && npm run spike [-- --only=exec,diff,branch,sandbox]
// Writes real numbers to MEASURED.json (feeds the README "What we learned about Archil" table).
import * as archil from "disk";
import fs from "node:fs";

const DISK_ID = process.env.ARCHIL_DISK_ID ?? "dsk-000000000026c67e";
const REGION = process.env.ARCHIL_REGION ?? "aws-us-east-1";
const KEY = process.env.ARCHIL_API_KEY!;
const CONTROL = `https://control.green.${REGION.replace(/^aws-/, "")}.aws.prod.archil.com`;
const S3 = `https://s3.green.${REGION.replace(/^aws-/, "")}.aws.prod.archil.com`;
const only = (process.argv.find((a) => a.startsWith("--only="))?.slice(7) ?? "exec,diff,branch,sandbox").split(",");
const RUN = `spike${Date.now().toString(36)}`;

archil.configure({ apiKey: KEY, region: REGION });
const disk = await archil.getDisk(DISK_ID);
const out: Record<string, unknown> = { runId: RUN, at: new Date().toISOString(), disk: DISK_ID };
let calls = 0;

const now = () => performance.now();
const stats = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const q = (p: number) => Math.round(s[Math.min(s.length - 1, Math.floor(p * s.length))]);
  return { n: s.length, min: Math.round(s[0]), median: q(0.5), p95: q(0.95), max: Math.round(s.at(-1)!) };
};
async function exec(cmd: string) {
  calls++;
  const t = now();
  const r: any = await disk.exec(cmd);
  return { wall: now() - t, r };
}
const log = (k: string, v: unknown) => { out[k] = v; console.log(`\n== ${k}\n`, JSON.stringify(v, null, 1)); };

// A. 20 parallel serverless execs, each a "future" writing its own result file.
if (only.includes("exec")) {
  const t0 = now();
  const res = await Promise.allSettled(
    Array.from({ length: 20 }, (_, i) =>
      exec(`mkdir -p futures/${RUN} && node -e 'require("fs").writeFileSync("futures/${RUN}/${String(i).padStart(2, "0")}.json", JSON.stringify({i:${i},t:Date.now()}))' && echo ok`),
    ),
  );
  const ok = res.filter((x) => x.status === "fulfilled" && (x.value.r.exitCode ?? 0) === 0) as PromiseFulfilledResult<any>[];
  const bad = res.filter((x) => !(x.status === "fulfilled" && (x.value.r.exitCode ?? 0) === 0));
  log("exec20", {
    totalWallMs: Math.round(now() - t0),
    ok: ok.length,
    failed: bad.map((x) => (x.status === "rejected" ? String(x.reason).slice(0, 200) : (x as any).value.r.stderr?.slice(0, 200))),
    wall: stats(ok.map((x) => x.value.wall)),
    totalMs: stats(ok.map((x) => x.value.r.timing?.totalMs ?? NaN)),
    queueMs: stats(ok.map((x) => x.value.r.timing?.queueMs ?? NaN)),
    executeMs: stats(ok.map((x) => x.value.r.timing?.executeMs ?? NaN)),
    sampleResultKeys: Object.keys(ok[0]?.value.r ?? {}),
  });
}

// B. Checkpoints pre/post brake in one exec, then the REST diff (same branch = root).
const cpA = `${RUN}-pre-brake`, cpB = `${RUN}-post-brake`;
if (only.includes("diff") || only.includes("branch")) {
  const { wall, r } = await exec(
    `mkdir -p bank && echo '{"cash":1000,"brakeOn":false}' > bank/world.json && ` +
      `a=$(date +%s%3N); archil checkpoints create /mnt/archil ${cpA} >/dev/null && b=$(date +%s%3N); ` +
      `echo '{"cash":640,"brakeOn":true}' > bank/world.json && echo '{"move":"Recall + Brake"}' > bank/decision.json && ` +
      `c=$(date +%s%3N); archil checkpoints create /mnt/archil ${cpB} >/dev/null && d=$(date +%s%3N); echo "cpA=$((b-a)) cpB=$((d-c))"`,
  );
  log("checkpoints", { execWallMs: Math.round(wall), exitCode: r.exitCode, stdout: r.stdout?.trim(), stderr: r.stderr?.trim() });
}
if (only.includes("diff")) {
  const t = now();
  let tries = 0, body: any;
  for (;;) {
    tries++;
    const res = await fetch(`${CONTROL}/api/disks/${DISK_ID}/checkpoints/${cpA}/diff/${cpB}`, { headers: { Authorization: `Bearer ${KEY}` } });
    body = await res.json().catch(() => ({ status: res.status }));
    if (res.status !== 503 || tries > 40) { body.httpStatus = res.status; break; }
    await new Promise((r) => setTimeout(r, 250));
  }
  log("diff", { wallMs: Math.round(now() - t), tries, httpStatus: body.httpStatus, entries: body.data?.entries ?? body });
}

// C. Branch from the pre-brake checkpoint (the rewind primitive) and read state from it.
if (only.includes("branch")) {
  const name = `${RUN}-rewind`;
  const t = now();
  let branch: any, err: any;
  for (let i = 0; i < 20; i++) {
    try { branch = await disk.createBranch({ name, fromCheckpoint: cpA }); break; }
    catch (e: any) { err = e; if (!/409|not.*commit/i.test(String(e))) break; await new Promise((r) => setTimeout(r, 250)); }
  }
  const branchMs = now() - t;
  const t2 = now();
  const read = await fetch(`${S3}/${DISK_ID}.${name}/bank/world.json`, { headers: { Authorization: `Bearer ${KEY}` } });
  const t3 = now();
  const atCp = await fetch(`${S3}/${DISK_ID}/bank/world.json?versionId=${cpA}`, { headers: { Authorization: `Bearer ${KEY}` } });
  log("branch", {
    branchMs: Math.round(branchMs), created: !!branch, error: branch ? undefined : String(err).slice(0, 300),
    branchInfo: branch && JSON.parse(JSON.stringify(branch, (k, v) => (k.startsWith("_") ? undefined : v))),
    readFromBranch: { ms: Math.round(t3 - t2), status: read.status, body: (await read.text()).slice(0, 200) },
    readAtCheckpoint: { ms: Math.round(now() - t3), status: atCp.status, body: (await atCp.text()).slice(0, 200) },
  });
}

// D. Kill test primitive: sandbox with the bank disk mounted; boot, exec, stop+delete, boot replacement.
if (only.includes("sandbox")) {
  const r: Record<string, unknown> = {};
  const boot = async (name: string) => {
    const t = now();
    const sb: any = await archil.createSandbox({ name, mounts: [{ disk: DISK_ID, path: "/mnt/archil", queueMs: 30000 }], idleTtlSeconds: 600, onTimeout: "delete" });
    const created = now() - t;
    const e: any = await sb.exec("cat /mnt/archil/bank/world.json 2>&1; echo; date +%s%3N");
    return { sb, createdMs: Math.round(created), firstExecMs: Math.round(now() - t - created), stdout: e.stdout?.trim() };
  };
  let a: any;
  try {
    a = await boot(`${RUN}-worker-a`);
    r.bootA = { createdMs: a.createdMs, firstExecMs: a.firstExecMs, stdout: a.stdout };
    const t = now();
    await a.sb.stop(); const stopMs = now() - t;
    await a.sb.delete(); const delMs = now() - t - stopMs;
    r.kill = { stopMs: Math.round(stopMs), deleteMs: Math.round(delMs) };
    const t2 = now();
    const b = await boot(`${RUN}-worker-b`);
    r.bootB = { createdMs: b.createdMs, firstExecMs: b.firstExecMs, stdout: b.stdout, recoveryMs: Math.round(now() - t2) };
    await b.sb.stop(); await b.sb.delete();
  } catch (e: any) {
    r.error = String(e?.stack ?? e).slice(0, 600);
    try { await a?.sb?.stop(); await a?.sb?.delete(); } catch {}
  }
  log("sandbox", r);
}

out.execCallsUsed = calls;
const prev = fs.existsSync("MEASURED.json") ? JSON.parse(fs.readFileSync("MEASURED.json", "utf8")) : [];
fs.writeFileSync("MEASURED.json", JSON.stringify([...prev, out], null, 2));
console.log(`\nexec calls used this run: ${calls}. Saved to MEASURED.json`);
