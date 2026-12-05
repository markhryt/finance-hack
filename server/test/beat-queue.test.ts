import test from "node:test";
import assert from "node:assert/strict";
import { clearBeatQueue, enqueueBeat } from "../src/util.ts";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const gate = () => { let open!: () => void; const p = new Promise<void>((r) => { open = r; }); return { p, open }; };

test("beats run one at a time, in the order they were queued", async () => {
  clearBeatQueue();
  const log: string[] = [];
  const job = (name: string, ms: number) => async () => { log.push(`${name}:start`); await sleep(ms); log.push(`${name}:end`); };
  enqueueBeat("a", job("a", 30));
  enqueueBeat("b", job("b", 5));
  enqueueBeat("c", job("c", 1));
  await sleep(120);
  assert.deepEqual(log, ["a:start", "a:end", "b:start", "b:end", "c:start", "c:end"]);
});

test("a beat that is already queued or running is dropped; once it has finished it can be queued again", async () => {
  clearBeatQueue();
  let ran = 0;
  const job = () => async () => { ran++; await sleep(20); };
  assert.equal(enqueueBeat("a", job()), true);
  assert.equal(enqueueBeat("b", job()), true);
  assert.equal(enqueueBeat("a", job()), false, "a is running");
  assert.equal(enqueueBeat("b", job()), false, "b is queued");
  await sleep(100);
  assert.equal(ran, 2);
  assert.equal(enqueueBeat("a", job()), true);
  await sleep(50);
  assert.equal(ran, 3);
});

test("a throwing beat does not block the next one", async () => {
  clearBeatQueue();
  const log: string[] = [];
  const quiet = console.error; console.error = () => {};
  try {
    enqueueBeat("bad", () => { throw new Error("boom"); });
    enqueueBeat("badAsync", async () => { throw new Error("boom"); });
    enqueueBeat("good", () => { log.push("good"); });
    await sleep(30);
  } finally { console.error = quiet; }
  assert.deepEqual(log, ["good"]);
});

test("clearing drops what is queued and stops waiting for a hung beat", async () => {
  clearBeatQueue();
  const log: string[] = [];
  const hung = gate();
  enqueueBeat("hang", () => hung.p);
  enqueueBeat("old", () => { log.push("old"); });
  await sleep(10);
  clearBeatQueue();
  assert.equal(enqueueBeat("old", () => { log.push("new old"); }), true, "the cleared entry no longer counts as queued");
  assert.equal(enqueueBeat("hang", async () => { log.push("hang again"); }), true, "the abandoned beat no longer counts as running");
  await sleep(30);
  assert.deepEqual(log, ["new old", "hang again"]);
  hung.open();
  await sleep(10);
  assert.deepEqual(log, ["new old", "hang again"], "the abandoned beat finishing changes nothing");
});

test("an abandoned beat that finishes later does not release the new queue's running beat", async () => {
  clearBeatQueue();
  const hung = gate();
  const slow = gate();
  enqueueBeat("hang", () => hung.p);
  await sleep(5);
  clearBeatQueue();
  enqueueBeat("next", () => slow.p);
  await sleep(5);
  hung.open();
  await sleep(10);
  assert.equal(enqueueBeat("next", () => {}), false, "next is still running");
  slow.open();
  await sleep(10);
  assert.equal(enqueueBeat("next", () => {}), true);
  await sleep(10);
});
