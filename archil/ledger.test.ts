// node --test ledger.test.ts : the MongoDB ledger against a fake collection (no network).
import { test } from "node:test";
import assert from "node:assert/strict";
import { Ledger, openLedger, type LedgerCollection, type LedgerDoc } from "./ledger.ts";

function fake(opts: { failInsert?: boolean; countDelayMs?: number } = {}) {
  const docs: LedgerDoc[] = [];
  const calls: LedgerDoc[][] = [];
  const coll: LedgerCollection = {
    async insertMany(batch, o) {
      assert.equal(o?.ordered, false);
      if (opts.failInsert) throw new Error("Atlas down");
      calls.push(batch);
      docs.push(...batch);
    },
    async countDocuments(f) {
      if (opts.countDelayMs) await new Promise((r) => setTimeout(r, opts.countDelayMs));
      return docs.filter((d) => Object.entries(f).every(([k, v]) => (d as unknown as Record<string, unknown>)[k] === v)).length;
    },
  };
  return { coll, docs, calls };
}

test("batches records into one insertMany after the flush interval, with seq per attack", async () => {
  const f = fake();
  const l = new Ledger({ collection: f.coll, flushMs: 20 });
  l.record("r1", "a1", "shock", { text: "x" }, 1);
  l.record("r1", "a1", "decision", { move: "Recall + Brake" }, 5);
  l.record("r1", "a2", "shock", {}, 9);
  assert.equal(f.calls.length, 0, "nothing sent synchronously");
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(f.calls.length, 1, "one batch");
  assert.deepEqual(f.docs.map((d) => [d.attack, d.seq, d.kind]), [["a1", 1, "shock"], ["a1", 2, "decision"], ["a2", 1, "shock"]]);
  assert.ok(f.docs[0].at instanceof Date);
  assert.equal(f.docs[1].tick, 5);
});

test("insert failures are swallowed", async () => {
  const f = fake({ failInsert: true });
  const l = new Ledger({ collection: f.coll, flushMs: 5 });
  assert.doesNotThrow(() => l.record("r", "a", "decision", {}));
  await l.flush(); // resolves, never rejects
  const c = await l.check("r", "a", "decision", 1, 200);
  assert.equal(c.ledgerMode, "live");
  assert.equal(c.ledgerCount, 0);
});

test("a collection that never connects (null) is harmless", async () => {
  const l = new Ledger({ collection: Promise.resolve(null) });
  l.record("r", "a", "decision", {});
  await l.flush();
  assert.deepEqual(await l.check("r", "a", "decision", 1), { ledgerMode: "off" });
});

test("disabled mode is a no-op", async () => {
  for (const env of [{}, { MONGO: "off", MONGODB_URI: "mongodb+srv://x" }]) {
    const l = openLedger(env);
    assert.equal(l.enabled, false);
    l.record("r", "a", "decision", {});
    await l.flush();
    assert.deepEqual(await l.check("r", "a", "decision", 3), { ledgerMode: "off" });
  }
});

test("kill check flushes first, then counts this attack's decisions", async () => {
  const f = fake();
  const l = new Ledger({ collection: f.coll, flushMs: 10_000 });
  l.record("r", "a1", "decision", {});
  l.record("r", "a2", "decision", {});
  l.record("r", "a2", "decision", {});
  l.record("r", "a2", "blocked", {});
  assert.deepEqual(await l.check("r", "a2", "decision", 2), { ledgerMode: "live", ledgerCount: 2, ledgerExpected: 2 });
});

test("kill check respects the timeout", async () => {
  const f = fake({ countDelayMs: 2000 });
  const l = new Ledger({ collection: f.coll });
  const t0 = performance.now();
  const c = await l.check("r", "a", "decision", 1, 100);
  const took = performance.now() - t0;
  assert.equal(c.ledgerMode, "timeout");
  assert.ok(took < 300, `took ${took} ms`);
});

test("a connection that hangs also times out", async () => {
  const l = new Ledger({ collection: new Promise<LedgerCollection | null>(() => {}) });
  l.record("r", "a", "decision", {});
  assert.equal((await l.check("r", "a", "decision", 1, 50)).ledgerMode, "timeout");
});
