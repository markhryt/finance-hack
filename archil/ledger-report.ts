// npm run ledger-report : read RUN's MongoDB Atlas ledger back.
//   (a) the latest attack's case file, in order
//   (b) across all runs: attacks, decisions, and survived vs failed with RUN on vs off
// Needs MONGODB_URI in ../.env (MONGODB_DB optional, default "run").
import { connectFromEnv } from "./ledger.ts";

const c = await connectFromEnv().catch((e) => { console.error("connect failed:", String(e).slice(0, 300)); process.exit(1); });
if (!c) {
  console.log("Ledger not configured: set MONGODB_URI in .env (and leave MONGO unset).");
  process.exit(0);
}
const coll = c.coll as unknown as import("mongodb").Collection;

try {
  // (a) Case file: the newest entry names the attack, then every entry of that attack by seq.
  const [latest] = await coll.aggregate([{ $sort: { at: -1 } }, { $limit: 1 }, { $project: { _id: 0, runId: 1, attack: 1 } }]).toArray();
  if (!latest) {
    console.log("Ledger is empty: run the demo once (headline → futures → defense → kill).");
  } else {
    const steps = await coll.aggregate([
      { $match: { runId: latest.runId, attack: latest.attack } },
      { $sort: { seq: 1 } },
      { $project: { _id: 0, seq: 1, kind: 1, tick: 1, at: 1, data: 1 } },
    ]).toArray();
    console.log(`\nCASE FILE  run ${latest.runId} · attack ${latest.attack} · ${steps.length} entries`);
    for (const s of steps) console.log(`  #${String(s.seq).padStart(2)}  tick ${String(s.tick).padStart(4)}  ${String(s.kind).padEnd(12)} ${summary(s.kind, s.data ?? {})}`);
  }

  // (b) Totals across all runs.
  const [tot] = await coll.aggregate([
    { $group: {
      _id: null,
      attacks: { $addToSet: { r: "$runId", a: "$attack" } },
      entries: { $sum: 1 },
      decisions: { $sum: { $cond: [{ $eq: ["$kind", "decision"] }, 1, 0] } },
      blocked: { $sum: { $cond: [{ $eq: ["$kind", "blocked"] }, 1, 0] } },
      kills: { $sum: { $cond: [{ $eq: ["$kind", "kill"] }, 1, 0] } },
    } },
    { $project: { _id: 0, attacks: { $size: "$attacks" }, entries: 1, decisions: 1, blocked: 1, kills: 1 } },
  ]).toArray();
  if (tot) console.log(`\nALL RUNS   ${tot.attacks} attacks · ${tot.decisions} Recall + Brake decisions · ${tot.blocked} dishonest messages blocked · ${tot.kills} kill tests · ${tot.entries} ledger entries`);

  // Survival: each headline ("shock") and each rewind replay ("replay") is one run, with RUN on or off.
  // A run counts as failed when the engine saw the bank fail during it ("bank_failed"); otherwise it
  // did not fail while we were recording.
  const outcome = await coll.aggregate([
    { $match: { kind: { $in: ["shock", "replay", "bank_failed"] } } },
    { $group: {
      _id: { $cond: ["$data.safetyOn", "RUN on", "RUN off"] },
      runs: { $sum: { $cond: [{ $eq: ["$kind", "bank_failed"] }, 0, 1] } },
      failed: { $sum: { $cond: [{ $eq: ["$kind", "bank_failed"] }, 1, 0] } },
    } },
    { $project: { _id: 0, mode: "$_id", runs: 1, failed: 1, survived: { $max: [0, { $subtract: ["$runs", "$failed"] }] } } },
    { $sort: { mode: -1 } },
  ]).toArray();
  for (const o of outcome) console.log(`  ${String(o.mode).padEnd(8)} ${o.runs} runs · ${o.survived} survived · ${o.failed} bank failed`);
  console.log();
} finally {
  await c.close();
}

function summary(kind: string, d: Record<string, unknown>): string {
  switch (kind) {
    case "shock": return `headline by ${d.poster}: "${String(d.text).slice(0, 60)}" (RUN ${d.safetyOn ? "on" : "off"})`;
    case "futures": return `20 futures → winner ${d.winner} (median ${d.medianMs} ms, ${d.mode})`;
    case "blocked": return `blocked "${String(d.claim).slice(0, 40)}" (${d.rule ?? "gate"})`;
    case "decision": return `${d.move}: ${d.reason}`;
    case "kill": return `sandbox ${d.killedSandbox} → ${d.newSandbox}, ${d.decisionsOnDisk} on disk, ${d.decisionsLost} lost, ledger ${d.ledgerCount ?? "-"}/${d.ledgerExpected ?? "-"}`;
    case "rewind": return `branch ${d.branch} from ${d.fromCheckpoint}`;
    case "replay": return `replay with RUN ${d.safetyOn ? "on" : "off"}`;
    case "bank_failed": return `the bank failed (RUN ${d.safetyOn ? "on" : "off"})`;
    default: return JSON.stringify(d).slice(0, 80);
  }
}
