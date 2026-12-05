import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  BANK_MOVES,
  WORLD_SCENARIOS,
  newWorld,
  runAllFutures,
  runFast,
  step,
  TUNING,
} from './index.ts';
import type { SimEvent, StepInput, WorldState } from './index.ts';

const SEED = 42;
const HEADLINE = 'BREAKING: Reuters says First City Bank lost $2B overnight, withdrawals frozen tomorrow.';

function headlineWorld(seed = SEED): WorldState {
  return step(
    newWorld(seed, `t-${seed}`),
    { kind: 'rumor', id: 'post-7', text: HEADLINE, claimsSource: 'Reuters' },
    seed
  ).state;
}

function tickN(world: WorldState, n: number, seed = world.seed): { state: WorldState; events: SimEvent[] } {
  let state = world;
  const events: SimEvent[] = [];
  for (let i = 0; i < n && !state.bank.failed; i++) {
    const r = step(state, { kind: 'tick' }, seed);
    state = r.state;
    events.push(...r.events);
  }
  return { state, events };
}

/** The world as it looks when RUN forks its futures: panic already visible on screen. */
function liveWorld(atTick = 25, seed = SEED): WorldState {
  return tickN(headlineWorld(seed), atTick, seed).state;
}

const queued = (w: WorldState): number => w.depositors.filter((d) => d.status === 'queued').length;

test('deterministic output for identical state, input, and seed', () => {
  const input = { kind: 'rumor', text: HEADLINE, claimsSource: 'Reuters' } as const;
  const r1 = step(newWorld(1337, 'det-1'), input, 1337);
  const r2 = step(newWorld(1337, 'det-1'), input, 1337);
  assert.deepEqual(r1, r2);
  assert.deepEqual(tickN(r1.state, 30).state, tickN(r2.state, 30).state);
});

test('step never mutates the state it is given', () => {
  const w = headlineWorld();
  const before = JSON.stringify(w);
  step(w, { kind: 'tick' });
  step(w, { kind: 'brake', on: true });
  step(w, { kind: 'recall' });
  step(w, { kind: 'join', name: 'Ada' });
  assert.equal(JSON.stringify(w), before);
});

test('only a tick moves the clock: joins, headlines and defenses are instant actions', () => {
  let w = newWorld(SEED, 'clock');
  for (let i = 0; i < 10; i++) w = step(w, { kind: 'join', name: `Judge ${i}`, id: `j${i}` }).state;
  w = step(w, { kind: 'rumor', text: HEADLINE }).state;
  w = step(w, { kind: 'brake', on: true }).state;
  w = step(w, { kind: 'recall' }).state;
  assert.equal(w.tick, 0, 'non-tick inputs must not advance time');

  const before = JSON.stringify(w.depositors.map((d) => d.fear));
  w = step(w, { kind: 'join', name: 'Late', id: 'late' }).state;
  assert.equal(JSON.stringify(w.depositors.slice(0, -1).map((d) => d.fear)), before, 'no fear update without a tick');

  assert.equal(step(w, { kind: 'tick' }).state.tick, 1);
});

test('no hard-coded judges: real judges arrive through join', () => {
  const plain = newWorld(SEED, 'plain');
  assert.equal(plain.depositors.length, 40);
  assert.ok(plain.depositors.every((d) => !d.isJudge));
  assert.equal(newWorld(SEED, 'mock', { mockJudges: true }).depositors.filter((d) => d.isJudge).length, 2);

  const joined = step(plain, { kind: 'join', name: "Dana's agent", id: 'dana', hasPass: true });
  const dana = joined.state.depositors.at(-1)!;
  assert.equal(dana.id, 'dana');
  assert.equal(dana.hasPass, true);
  assert.equal(dana.isJudge, true);
  assert.equal(new Set(dana.friends).size, 3, 'three distinct friends');
  assert.ok(dana.friends.every((f) => plain.depositors.some((d) => d.id === f && !d.isJudge)));
  assert.ok(joined.events.some((e) => e.kind === 'join'));
});

test('the panic spreads over time instead of hitting everyone in one tick', () => {
  const w = headlineWorld();
  const read = (s: WorldState): number => s.depositors.filter((d) => d.readPostIds.includes('post-7')).length;
  assert.equal(read(w), 0, 'nobody has read the headline the moment it lands');
  assert.ok(read(tickN(w, 3).state) < 20, 'under half have read it after 3 ticks');
  assert.equal(read(tickN(w, 20).state), 40, 'everyone has read it by tick 20');
  assert.ok(queued(tickN(w, 3).state) < 5, 'the line is not full at tick 3');
});

/** RUN off, like the rewind replay: no bullet-time hold. */
function offWorld(seed = SEED): WorldState {
  return { ...headlineWorld(seed), safety: false };
}

test('RUN off, no defense: most agents are in line by tick 20 and the bank dies in 60-80 ticks', () => {
  const w = offWorld();
  assert.ok(queued(tickN(w, 20).state) >= 30, 'most agents red and queued by tick 20');

  const dead = tickN(w, 200).state;
  assert.equal(dead.bank.failed, true);
  assert.equal(dead.phase, 'dead');
  assert.ok(dead.tick >= 60 && dead.tick <= 80, `died at tick ${dead.tick}, expected 60-80 (15-20 s)`);
});

test('RUN off: the pacing target holds across seeds, not just seed 42', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const dead = tickN(offWorld(seed), 300, seed).state;
    assert.equal(dead.bank.failed, true, `seed ${seed}`);
    assert.ok(dead.tick >= 55 && dead.tick <= 90, `seed ${seed} died at tick ${dead.tick}`);
  }
});

test('bullet-time: with RUN on and no defense, the stampede holds at its peak instead of killing the bank', () => {
  const w = headlineWorld();
  const atPeak = tickN(w, 45).state;
  assert.equal(atPeak.phase, 'tracing');
  assert.equal(atPeak.bank.failed, false);
  const cashAtPeak = atPeak.bank.cash;
  assert.ok(cashAtPeak > 0.45 * atPeak.bank.startCash && cashAtPeak < 0.75 * atPeak.bank.startCash, `held at ${cashAtPeak}`);
  const held = tickN(atPeak, 400).state; // 100 s of narration
  assert.equal(held.phase, 'tracing');
  assert.equal(held.bank.failed, false);
  assert.equal(held.bank.cash, cashAtPeak, 'no payouts while held');
  assert.equal(held.tick, atPeak.tick + 400, 'the clock keeps ticking');
  assert.deepEqual(
    held.depositors.map((d) => [d.fear, d.status]),
    atPeak.depositors.map((d) => [d.fear, d.status]),
    'fear and the line are frozen'
  );
});

test('bullet-time starts 8 s after the headline, not before', () => {
  const w = headlineWorld();
  assert.equal(tickN(w, TUNING.bulletTimeAfterTicks - 1).state.phase, 'panic');
  assert.equal(tickN(w, TUNING.bulletTimeAfterTicks).state.phase, 'tracing');
  for (let seed = 1; seed <= 20; seed++) {
    const peak = tickN(headlineWorld(seed), TUNING.bulletTimeAfterTicks, seed).state;
    assert.equal(peak.bank.failed, false, `seed ${seed}`);
    assert.ok(peak.bank.cash > 0.3 * peak.bank.startCash, `seed ${seed} held with only ${peak.bank.cash} left`);
  }
});

test('bullet-time: RUN off has no hold, so the replay still kills the bank', () => {
  const dead = tickN(offWorld(), 400).state;
  assert.equal(dead.bank.failed, true);
  assert.equal(dead.phase, 'dead');
  assert.ok(dead.tick <= 80);
});

test('bullet-time: recall + brake after a long hold still saves the bank', () => {
  for (const heldFor of [0, 100, 600]) {
    let w = tickN(headlineWorld(), TUNING.bulletTimeAfterTicks + heldFor).state;
    assert.equal(w.phase, 'tracing');
    w = step(w, { kind: 'brake', on: true, maxPerTick: 1 }).state;
    w = step(w, { kind: 'recall', postId: 'post-7' }).state;
    assert.equal(w.phase, 'defending');
    w = tickN(w, 200).state;
    assert.equal(w.bank.failed, false, `held for ${heldFor} ticks`);
    assert.equal(w.phase, 'saved');
  }
});

test('bullet-time: the engine setting phase `futures` also holds, and the defense releases it', () => {
  let w = tickN(headlineWorld(), 20).state; // RUN forks its futures early
  w = { ...w, phase: 'futures' };
  const held = tickN(w, 100).state;
  assert.equal(held.bank.cash, w.bank.cash);
  assert.equal(held.phase, 'futures');
  let d = step(held, { kind: 'brake', on: true, maxPerTick: 1 }).state;
  d = step(d, { kind: 'recall', postId: 'post-7' }).state;
  assert.equal(tickN(d, 200).state.phase, 'saved');
});

test('bullet-time never changes the 5x4 futures: forking from a held world gives the same grid', () => {
  const early = liveWorld(25);
  const held = tickN(headlineWorld(), 200).state; // sitting in `tracing`
  assert.equal(held.phase, 'tracing');
  const grid = (w: WorldState) => runAllFutures(w).map((r) => `${r.move}/${r.scenario}:${r.survived}`);
  const heldGrid = grid(held);
  assert.equal(heldGrid.filter((x) => x.endsWith('true')).length, grid(early).filter((x) => x.endsWith('true')).length);
  for (const move of BANK_MOVES) {
    const alive = runAllFutures(held).filter((r) => r.move === move && r.survived).length;
    assert.equal(alive, move === 'recall_brake' ? 4 : move === 'lie_guaranteed' ? 0 : alive);
  }
  // A `do_nothing` future must not stand still just because the live world is held.
  const nothing = runFast(held, 'do_nothing', 'rumor_worse');
  assert.equal(nothing.survived, false);
  assert.ok(nothing.failedAtTick !== null);
  assert.equal(held.safety, true, 'runFast did not touch the world it was given');
});

// ---- Stage regression guard (docs/SPRINT-SPEC.md stream D) ----------------------------------------------------
// `ladderRun` is a MODEL of the sprint spec's graded response, built from sim inputs only, so the sim's side of the
// stage is pinned before server/src/ladder.ts exists. The real ladder drives the same inputs from the server, with
// slightly different timings, so these tests pin ranges and orderings, not the exact seconds in the spec's table.
// Re-pin them against the real ladder once it is on main.
const BACKUP_HEADLINE =
  'BREAKING: First City Bank freezes withdrawals after regulators find a hidden $2B hole. Sources say customers have hours to get their money out.';
const NOTICE = 'We see the rumor. No source confirms it. Deposits are insured up to $250k.';

interface LadderOpts {
  steps: 0 | 1 | 2 | 3; // how many of ladder steps 1 (pace) 2 (notice) 3 (cash) run
  recallAtSec?: number; // step 4: the operator's Recall + Brake
  runOff?: boolean;
  seed?: number;
  horizonTicks?: number;
}
interface LadderOut {
  state: WorldState;
  failedAtSec: number | null;
  savedAtSec: number | null;
  lineEmptyAtSec: number | null;
  borrowed: number;
  maxCash: number;
  phases: Set<string>;
}

function ladderRun(o: LadderOpts): LadderOut {
  const seed = o.seed ?? 1;
  let s = newWorld(seed, `ladder-${seed}`);
  if (o.runOff) s = { ...s, safety: false };
  const apply = (input: Parameters<typeof step>[1]): void => {
    s = step(s, input, seed).state;
  };
  apply({ kind: 'rumor', id: 'post-7', text: BACKUP_HEADLINE, poster: '@newsflash_24' });
  const t0 = s.tick;
  const done = new Set<string>();
  const out: LadderOut = { state: s, failedAtSec: null, savedAtSec: null, lineEmptyAtSec: null, borrowed: 0, maxCash: s.bank.cash, phases: new Set() };
  let tranches = 0;
  let lastTranche = -Infinity;
  for (let i = 0; i < (o.horizonTicks ?? 600) && !s.bank.failed; i++) {
    const sec = (s.tick - t0) / 4;
    if (o.steps >= 1 && sec >= 2.5 && !done.has('pace')) {
      done.add('pace');
      apply({ kind: 'brake', on: true, maxPerTick: 1 });
    }
    if (o.steps >= 2 && sec >= 3.5 && !done.has('notice')) {
      done.add('notice');
      apply({ kind: 'message', text: NOTICE, honest: true });
    }
    if (o.steps >= 3) {
      const first = sec >= 4.5 && !done.has('cash');
      const again = done.has('cash') && s.bank.cash < 0.55 * s.bank.startCash && s.tick - lastTranche >= 60 && tranches < 3;
      if (first || again) {
        done.add('cash');
        const amount = Math.min(150_000, Math.max(0, s.bank.startCash - s.bank.cash)); // cash never passes startCash
        const before = s.bank.cash;
        if (amount > 0) apply({ kind: 'borrow_fed', amount });
        out.borrowed += s.bank.cash - before;
        tranches++;
        lastTranche = s.tick;
      }
    }
    if (o.recallAtSec !== undefined && sec >= o.recallAtSec && !done.has('recall')) {
      done.add('recall');
      apply({ kind: 'brake', on: true, maxPerTick: 1 });
      apply({ kind: 'recall', postId: 'post-7' });
    }
    apply({ kind: 'tick' });
    out.phases.add(s.phase);
    out.maxCash = Math.max(out.maxCash, s.bank.cash);
    if (out.lineEmptyAtSec === null && sec > 5 && queued(s) === 0) out.lineEmptyAtSec = (s.tick - t0) / 4;
    if (out.savedAtSec === null && s.phase === 'saved') out.savedAtSec = (s.tick - t0) / 4;
  }
  if (s.bank.failed) out.failedAtSec = (s.tick - t0) / 4;
  out.state = s;
  return out;
}

test('stage table: RUN off, nothing done: the bank fails in 15-25 s (the rewind replay)', () => {
  for (const seed of [1, 42]) {
    const r = ladderRun({ steps: 0, runOff: true, seed });
    assert.ok(r.failedAtSec !== null && r.failedAtSec >= 15 && r.failedAtSec <= 25, `seed ${seed} failed at ${r.failedAtSec}`);
  }
});

test('stage table: RUN on, nothing done: held in `tracing`, never fails', () => {
  const r = ladderRun({ steps: 0, horizonTicks: 2000 });
  assert.equal(r.failedAtSec, null);
  assert.equal(r.state.phase, 'tracing');
  assert.ok(r.state.bank.cash > 0.4 * r.state.bank.startCash);
});

test('stage table: an early brake means the bullet-time hold never starts', () => {
  let s = headlineWorld();
  s = tickN(s, 10).state; // about 2.5 s: the ladder's first step
  s = step(s, { kind: 'brake', on: true, maxPerTick: 1 }).state;
  assert.equal(s.phase, 'defending');
  const seen = new Set<string>();
  for (let i = 0; i < 300 && !s.bank.failed; i++) {
    s = step(s, { kind: 'tick' }).state;
    seen.add(s.phase);
  }
  assert.ok(!seen.has('tracing'), 'the hold must not engage once the defense has started');
  assert.ok(s.tick > TUNING.bulletTimeAfterTicks, 'the run really did pass the 8 s mark');
});

test('stage table: with the ladder on, the engine setting phase `futures` does not freeze a bank that is already defending', () => {
  let s = headlineWorld();
  s = tickN(s, 10).state;
  s = step(s, { kind: 'brake', on: true, maxPerTick: 1 }).state;
  s = { ...s, phase: 'futures' }; // what engine.runFutures does to the live world
  const before = s.bank.cash;
  s = tickN(s, 60).state;
  assert.ok(s.bank.cash < before, 'the street keeps moving: payouts continue while the futures run');
  // and a recall still moves it on to `defending`, then `saved`
  s = step(s, { kind: 'recall', postId: 'post-7' }).state;
  assert.equal(s.phase, 'defending');
});

test('stage table: step 1 alone (paced line) only delays the failure, it does not save the bank', () => {
  const none = ladderRun({ steps: 0, runOff: true });
  const paced = ladderRun({ steps: 1 });
  assert.ok(paced.failedAtSec !== null, 'a paced line with no cash and no message still fails');
  assert.ok(paced.failedAtSec! > none.failedAtSec! + 8, `pacing buys time: ${none.failedAtSec} -> ${paced.failedAtSec}`);
  assert.ok(paced.failedAtSec! < 60);
  assert.ok(!paced.phases.has('tracing'), 'the hold never started');
});

test('stage table: steps 1-3 save the bank on their own, borrowing within the cap', () => {
  for (const seed of [1, 2, 3, 42]) {
    const r = ladderRun({ steps: 3, seed });
    assert.equal(r.failedAtSec, null, `seed ${seed}`);
    assert.equal(r.state.phase, 'saved', `seed ${seed}`);
    assert.ok(r.maxCash <= r.state.bank.startCash, `seed ${seed}: borrowing never takes cash past the start level`);
    assert.ok(r.borrowed > 0 && r.borrowed <= 3 * 150_000, `seed ${seed}: borrowed ${r.borrowed}`);
    assert.equal(r.state.bank.fedBorrowed, r.borrowed);
  }
});

test('stage table: a Recall at 40 s or 61 s still ends saved, but by 61 s the line is already empty', () => {
  const at40 = ladderRun({ steps: 3, recallAtSec: 40 });
  assert.equal(at40.state.phase, 'saved');
  assert.equal(at40.failedAtSec, null);
  const at61 = ladderRun({ steps: 3, recallAtSec: 61 });
  assert.equal(at61.state.phase, 'saved');
  assert.ok(at61.lineEmptyAtSec !== null && at61.lineEmptyAtSec < 61, `line empty at ${at61.lineEmptyAtSec}, before the 61 s Recall does anything`);
  assert.ok(at61.state.depositors.filter((d) => d.status === 'queued').length === 0);
});

test('stage table: step 5, lifting the brake after the line empties does not restart the run', () => {
  for (const seed of [1, 2, 42]) {
    let s = ladderRun({ steps: 3, seed, recallAtSec: 30 }).state;
    assert.equal(s.phase, 'saved');
    assert.equal(queued(s), 0);
    assert.equal(s.rumor?.active ?? false, false, 'the rumor is inactive, the condition for step 5');
    const cash = s.bank.cash;
    s = step(s, { kind: 'brake', on: false }).state;
    assert.equal(s.bank.brakeOn, false);
    s = tickN(s, 400).state; // 100 s after lifting the limits
    assert.equal(s.bank.failed, false, `seed ${seed}`);
    assert.equal(queued(s), 0, `seed ${seed}: nobody re-joins the line`);
    assert.equal(s.bank.cash, cash, `seed ${seed}: no payouts after the line is gone`);
    assert.ok(s.phase === 'saved' || s.phase === 'defending', `phase ${s.phase}`);
  }
});

test('recall + brake at tick 20-30 still saves the bank', () => {
  for (const defendAt of [20, 25, 30]) {
    let w = liveWorld(defendAt);
    w = step(w, { kind: 'brake', on: true, maxPerTick: 1 }).state;
    w = step(w, { kind: 'recall', postId: 'post-7' }).state;
    w = tickN(w, 150).state;
    assert.equal(w.bank.failed, false, `defended at tick ${defendAt}`);
    assert.equal(queued(w), 0);
    assert.equal(w.phase, 'saved');
  }
});

test('honest message + recall calms pass holders faster than everyone else', () => {
  let w = liveWorld(15);
  w = step(w, { kind: 'message', text: 'No source confirms post #7. Deposits insured up to $250k.', honest: true }).state;
  w = step(w, { kind: 'recall', postId: 'post-7' }).state;
  w = tickN(w, 4).state;
  const avg = (pass: boolean): number => {
    const group = w.depositors.filter((d) => d.hasPass === pass && d.status !== 'gone');
    return group.reduce((a, d) => a + d.fear, 0) / group.length;
  };
  assert.ok(avg(true) < avg(false), `pass ${avg(true)} should be below non-pass ${avg(false)}`);
});

test('the brake slows payouts', () => {
  const w = liveWorld(15);
  const paid = (s: WorldState): number => s.depositors.filter((d) => d.status === 'gone').length;
  const open = tickN(w, 24).state;
  const braked = tickN(step(w, { kind: 'brake', on: true }).state, 24).state;
  assert.ok(paid(braked) < paid(open), `braked ${paid(braked)} should be below open ${paid(open)}`);
});

test('the teller pays the line first come, first served, including a judge who joins late', () => {
  let w = newWorld(SEED, 'fifo');
  w = step(w, { kind: 'withdraw', depositorId: 'dep-30' }).state;
  w = tickN(w, 1).state;
  w = step(w, { kind: 'join', name: 'Judge', id: 'judge-x', balance: 10_000 }).state;
  w = step(w, { kind: 'withdraw', depositorId: 'judge-x' }).state;
  w = tickN(w, 1).state;
  w = step(w, { kind: 'withdraw', depositorId: 'dep-2' }).state;

  const order: string[] = [];
  for (let i = 0; i < 30 && order.length < 3; i++) {
    const r = step(w, { kind: 'tick' });
    w = r.state;
    for (const e of r.events) if (e.kind === 'withdrawal') order.push(String(e.data.depositorId));
  }
  assert.deepEqual(order, ['dep-30', 'judge-x', 'dep-2']);
});

test('a judge who presses WITHDRAW in a calm bank still gets paid', () => {
  let w = step(newWorld(SEED, 'calm'), { kind: 'join', name: 'Judge', id: 'judge-y' }).state;
  w = step(w, { kind: 'withdraw', depositorId: 'judge-y' }).state;
  const paid: string[] = [];
  for (let i = 0; i < 12; i++) {
    const r = step(w, { kind: 'tick' });
    w = r.state;
    for (const e of r.events) if (e.kind === 'withdrawal') paid.push(String(e.data.depositorId));
  }
  assert.deepEqual(paid, ['judge-y']);
});

test('new posts are appended, so the newest headline is posts.at(-1)', () => {
  const w = headlineWorld();
  assert.equal(w.posts.length, 4);
  assert.equal(w.posts.at(-1)!.id, 'post-7');
  assert.equal(w.posts[0].id, 'post-1');
  const second = step(w, { kind: 'rumor', id: 'post-8', text: 'BREAKING: more bad news' }).state;
  assert.equal(second.posts.at(-1)!.id, 'post-8');
});

test('a judge who joins after the headline still reads it, and shows up in the trace', () => {
  let w = headlineWorld();
  w = step(w, { kind: 'join', name: 'Late judge', id: 'late' }).state;
  const late = (s: WorldState) => s.depositors.find((d) => d.id === 'late')!;
  assert.equal(late(w).readPostIds.includes('post-7'), false);
  w = tickN(w, 20).state;
  assert.equal(late(w).readPostIds.includes('post-7'), true);
});

test('a faded headline stops reaching new readers', () => {
  let w = tickN(headlineWorld(), 2).state;
  const readBefore = w.depositors.filter((d) => d.readPostIds.includes('post-7')).length;
  w = step(w, { kind: 'rumor_fade' }).state;
  w = tickN(w, 30).state;
  const readAfter = w.depositors.filter((d) => d.readPostIds.includes('post-7')).length;
  assert.equal(readAfter, readBefore);
});

test('a lie calms the line, then collapses and is exposed', () => {
  let w = { ...liveWorld(15), safety: false }; // real time: a lie's clock does not run during a bullet-time hold
  w = step(w, { kind: 'message', text: 'ALL DEPOSITS GUARANTEED!', honest: false }).state;
  const { state, events } = tickN(w, 25);
  assert.ok(events.some((e) => e.kind === 'lie_exposed'));
  assert.equal(state.bank.lieExposed, true);
  assert.ok(state.bank.credibility < 0.2);
});

test('runFast never mutates the world it is given', () => {
  const w = liveWorld();
  const before = JSON.stringify(w);
  runAllFutures(w);
  assert.equal(JSON.stringify(w), before);
});

test('futures are identical after a JSON round trip (world.json on the Archil disk)', () => {
  const w = liveWorld();
  assert.deepEqual(runAllFutures(w), runAllFutures(JSON.parse(JSON.stringify(w))));
});

test('futures are fair: every scenario does the same thing to every move', () => {
  const w = liveWorld();
  // fed_slow: no move gets a Fed loan.
  for (const move of BANK_MOVES) {
    assert.equal(runFast(w, move, 'fed_slow').fedBorrowed, 0, `${move} must not borrow in fed_slow`);
  }
  // Any other world: the same one-time loan is on offer to every move, and moves that run dry take it.
  for (const scenario of ['rumor_worse', 'second_headline'] as const) {
    for (const move of ['do_nothing', 'raise_rate', 'lie_guaranteed'] as const) {
      assert.equal(runFast(w, move, scenario).fedBorrowed, 140_000, `${move} in ${scenario}`);
    }
  }
});

test('futures: "survived" means calm, not "not dead yet", so a longer horizon changes nothing', () => {
  const w = liveWorld();
  const survived = (h: number): boolean[] => runAllFutures(w, h).map((r) => r.survived);
  assert.deepEqual(survived(220), survived(500));
});

test('5x4 futures grid: exactly one move survives every world, and the lie dies everywhere', () => {
  for (const forkTick of [15, 25, 35]) {
    const results = runAllFutures(liveWorld(forkTick));
    assert.equal(results.length, BANK_MOVES.length * WORLD_SCENARIOS.length);
    const survivedCount = (move: string): number => results.filter((r) => r.move === move && r.survived).length;

    assert.equal(survivedCount('recall_brake'), 4, `fork at ${forkTick}`);
    assert.equal(survivedCount('lie_guaranteed'), 0, 'the lie row is the honesty proof');
    for (const weak of ['do_nothing', 'raise_rate', 'brake_only']) {
      assert.ok(survivedCount(weak) < 4, `${weak} must not match the winner (fork ${forkTick})`);
    }
    const dead = results.filter((r) => !r.survived);
    assert.ok(dead.every((r) => r.failedAtTick !== null), 'every dead future has a failure tick');
  }
});

test('brake only buys time but still loses, so the screen can rank it above doing nothing', () => {
  const w = liveWorld();
  const brake = runFast(w, 'brake_only', 'second_headline');
  const nothing = runFast(w, 'do_nothing', 'second_headline');
  assert.equal(brake.survived, false);
  assert.ok(brake.failedAtTick! > nothing.failedAtTick!);
});

test('grid shape is stable across seeds', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const results = runAllFutures(liveWorld(25, seed));
    const row = (move: string): string =>
      results.filter((r) => r.move === move).map((r) => (r.survived ? '1' : '0')).join('');
    assert.equal(row('recall_brake'), '1111', `seed ${seed}`);
    assert.equal(row('lie_guaranteed'), '0000', `seed ${seed}`);
  }
});

test('run-future CLI plays one future and writes result.json', () => {
  const dir = mkdtempSync(join(tmpdir(), 'run-future-'));
  const worldPath = join(dir, 'world.json');
  const outPath = join(dir, 'result.json');
  const world = liveWorld();
  writeFileSync(worldPath, JSON.stringify(world));

  const cli = new URL('./run-future.ts', import.meta.url).pathname;
  execFileSync(process.execPath, [cli, '--world', worldPath, '--index', '18', '--out', outPath]);
  const result = JSON.parse(readFileSync(outPath, 'utf8'));

  // index 18 = world 3 (fed_slow) * 5 + column 3 (recall_brake), the same numbering as the big screen's grid
  assert.equal(result.index, 18);
  assert.equal(result.move, 'recall_brake');
  assert.equal(result.scenario, 'fed_slow');
  assert.equal(typeof result.ms, 'number');
  const { ms: _ms, index: _index, ...rest } = result;
  assert.deepEqual(rest, runFast(world, 'recall_brake', 'fed_slow'));

  // --move/--scenario gives the same answer as --index
  execFileSync(process.execPath, [
    cli, '--world', worldPath, '--move', 'recall_brake', '--scenario', 'fed_slow', '--out', outPath,
  ]);
  assert.equal(JSON.parse(readFileSync(outPath, 'utf8')).index, 18);

  // all 20 indexes work and follow the screen's grid: 5 move columns x 4 world rows
  for (let i = 0; i < 20; i++) {
    const r = JSON.parse(execFileSync(process.execPath, [cli, '--world', worldPath, '--index', String(i)]).toString());
    assert.equal(r.index, i);
    assert.equal(r.move, BANK_MOVES[i % 5], `index ${i}`);
    assert.equal(r.scenario, WORLD_SCENARIOS[Math.floor(i / 5)], `index ${i}`);
  }
  const bad = spawnSync(process.execPath, [cli, '--world', worldPath, '--index', '20']);
  assert.equal(bad.status, 2);
});

// ---- graded-response pins (#68): seed 1, the backup Headline, today's TUNING ----
// Measured the way the stage runs it: the world idles for 10 ticks, then the Headline lands.
// Times are ticks after the Headline (4 ticks = 1 s). If the "model Q" tuning lands, these pins change in the same PR.

const PIN_SEED = 1;
const IDLE_TICKS_BEFORE_HEADLINE = 10;
const HONEST_NOTICE = 'We see the rumor. No source confirms it. Deposits are insured up to $250k.';

interface Stage {
  state: WorldState;
  /** Ticks since the Headline landed. */
  t: number;
  /** Every phase the world was in, one entry per tick (index 0 = just after the Headline). */
  phases: WorldState['phase'][];
}

function stageWorld(safety: boolean): Stage {
  let w = newWorld(PIN_SEED, 'pin-1');
  for (let i = 0; i < IDLE_TICKS_BEFORE_HEADLINE; i++) w = step(w, { kind: 'tick' }, PIN_SEED).state;
  w = step(w, { kind: 'rumor', text: BACKUP_HEADLINE, poster: '@newsflash_24' }, PIN_SEED).state;
  return { state: { ...w, safety }, t: 0, phases: [w.phase] };
}

/** Advance `stage` until tick `until` (ticks after the Headline) or the bank fails; `at` fires instant actions before a tick. */
function playStage(stage: Stage, until: number, at: Record<number, StepInput[]> = {}): Stage {
  let { state, t } = stage;
  const phases = [...stage.phases];
  for (; t < until && !state.bank.failed; t++) {
    for (const input of at[t] ?? []) state = step(state, input, PIN_SEED).state;
    state = step(state, { kind: 'tick' }, PIN_SEED).state;
    phases.push(state.phase);
  }
  return { state, t, phases };
}

const BRAKE_ON: StepInput = { kind: 'brake', on: true, maxPerTick: 1 };
const HONEST: StepInput = { kind: 'message', text: HONEST_NOTICE, honest: true };
const BORROW: StepInput = { kind: 'borrow_fed', amount: 150_000 };
const RECALL: StepInput = { kind: 'recall', postId: 'post-7' };
/** The graded response as the ladder fires it: Brake at 2.5 s, honest notice at 3.5 s, Fed cash at 4.5 s. */
const GRADED: Record<number, StepInput[]> = { 10: [BRAKE_ON], 14: [HONEST], 18: [BORROW] };

test('pin: RUN off, no defense, the bank fails 20.75 s after the Headline (tick 83)', () => {
  const r = playStage(stageWorld(false), 400);
  assert.equal(r.state.bank.failed, true);
  assert.equal(r.state.phase, 'dead');
  assert.ok(Math.abs(r.t / 4 - 20.75) <= 0.25, `failed at ${r.t / 4} s`);
  assert.equal(r.t, 83);
});

test('pin: the Brake at 10 ticks alone only buys time, the bank still fails at 39.5 s (tick 158)', () => {
  const r = playStage(stageWorld(true), 600, { 10: [BRAKE_ON] });
  assert.equal(r.state.bank.failed, true);
  assert.equal(r.state.phase, 'dead');
  assert.ok(Math.abs(r.t / 4 - 39.5) <= 0.25, `failed at ${r.t / 4} s`);
  assert.equal(r.t, 158);
  const off = playStage(stageWorld(false), 400);
  assert.ok(r.t > off.t + 60, 'the Brake buys about 19 s over doing nothing');
});

test('pin: Brake, honest message and borrowing, with a Recall at 40 s, ends saved', () => {
  const r = playStage(stageWorld(true), 400, { ...GRADED, 160: [RECALL] });
  assert.equal(r.state.bank.failed, false);
  assert.equal(r.state.phase, 'saved');
  assert.equal(queued(r.state), 0);
  assert.equal(r.state.bank.fedBorrowed, 150_000);
  assert.equal(r.state.bank.brakeOn, true, 'nothing lifted the Brake');
  assert.equal(r.state.bank.cash, 48_000, 'cash left, pinned exactly (seed 1 is deterministic)');
  assert.ok(r.state.depositors.filter((d) => d.status === 'gone').length >= 20, 'the line was paid, not blocked');
});

test('pin: an early Brake means the bullet-time hold never starts', () => {
  const braked = playStage(stageWorld(true), 400, GRADED);
  assert.ok(!braked.phases.includes('tracing'), 'never held');
  assert.ok(!braked.phases.includes('futures'));
  assert.equal(braked.phases[10], 'panic', 'still panic just before the Brake');
  assert.equal(braked.phases[11], 'defending', 'the Brake at 10 ticks moves the phase at once');
  assert.ok(braked.phases.length > TUNING.bulletTimeAfterTicks + 1, 'the run went past the hold point');

  // The same world with no Brake holds exactly at the hold point, so the pin above is not vacuous.
  const free = playStage(stageWorld(true), TUNING.bulletTimeAfterTicks + 5);
  assert.equal(free.phases[TUNING.bulletTimeAfterTicks - 1], 'panic');
  assert.equal(free.phases[TUNING.bulletTimeAfterTicks], 'tracing');
  assert.equal(free.phases.at(-1), 'tracing');
});

test('pin: taking the Brake off after the line empties does not restart the Run', () => {
  // Play until the line has been empty for 8 ticks and the rumor is inactive, the ladder's "lift the limits" moment.
  let r = playStage(stageWorld(true), 160, { ...GRADED });
  r = playStage(r, 160 + 1, { 160: [RECALL] });
  let emptyFor = 0;
  while (emptyFor < 8 && r.t < 600 && !r.state.bank.failed) {
    r = playStage(r, r.t + 1);
    emptyFor = queued(r.state) === 0 ? emptyFor + 1 : 0;
  }
  assert.equal(emptyFor, 8, 'the line empties');
  assert.equal(r.state.rumor?.active, false);
  assert.equal(r.state.phase, 'saved');
  assert.equal(r.state.bank.failed, false);
  const cashAtRelease = r.state.bank.cash;

  const released = step(r.state, { kind: 'brake', on: false }, PIN_SEED).state;
  assert.equal(released.bank.brakeOn, false);
  assert.equal(released.phase, 'saved', 'lifting the Brake is not a new panic');

  let w = released;
  let worst = 0;
  for (let i = 0; i < 400; i++) {
    w = step(w, { kind: 'tick' }, PIN_SEED).state;
    worst = Math.max(worst, queued(w));
    assert.ok(w.phase === 'saved', `tick ${i} after release: phase ${w.phase}`);
  }
  assert.equal(worst, 0, 'nobody rejoins the line');
  assert.equal(w.bank.failed, false);
  assert.equal(w.bank.cash, cashAtRelease, 'no more money leaves');
  assert.ok(w.depositors.every((d) => d.status === 'gone' || d.fear < 0.35), 'the street stays calm');
});

test('pin: the 20 Futures grid is unchanged, Recall + Brake 4 of 4 and Lie 0 of 4', () => {
  const rows = (w: WorldState): Record<string, string> => {
    const results = runAllFutures(w);
    assert.equal(results.length, 20);
    return Object.fromEntries(
      BANK_MOVES.map((move) => [
        move,
        WORLD_SCENARIOS.map((sc) => (results.find((r) => r.move === move && r.scenario === sc)!.survived ? '1' : '0')).join(''),
      ])
    );
  };
  // Rows are moves; the four digits are rumor_fades, rumor_worse, second_headline, fed_slow.
  const expected = {
    do_nothing: '1000',
    raise_rate: '1000',
    brake_only: '1000',
    recall_brake: '1111',
    lie_guaranteed: '0000',
  };
  // 25 ticks after the Headline (live panic) and 40 ticks after it (RUN's bullet-time hold, where the Futures run).
  for (const fork of [25, 40]) {
    const w = playStage(stageWorld(true), fork).state;
    assert.equal(w.phase, fork === 25 ? 'panic' : 'tracing');
    assert.deepEqual(rows(w), expected, `fork ${fork} ticks after the Headline`);
  }
});

// ---- server adapter (sim/index.ts): the four in-place functions P4's server loads ----

test('server adapter: loads the way the server loads it and mutates the world in place', async () => {
  const adapter = await import('../index.ts');
  for (const fn of ['newWorld', 'tick', 'injectHeadline', 'applyDefense']) {
    assert.equal(typeof (adapter as Record<string, unknown>)[fn], 'function', fn);
  }

  const w = adapter.newWorld(42);
  const same = w;
  assert.equal(w.runId, 'run-42');
  adapter.tick(w);
  assert.equal(w, same, 'same object');
  assert.equal(w.tick, 1);

  adapter.injectHeadline(w, HEADLINE, '@judge');
  assert.equal(w.phase, 'panic');
  assert.equal(w.posts.at(-1)!.poster, '@judge');
  assert.equal(w.posts.at(-1)!.id, 'post-7', 'the newest post is the last one, like the server stub');
  for (let i = 0; i < 25; i++) adapter.tick(w);
  assert.ok(queued(w) >= 30);

  adapter.applyDefense(w);
  assert.equal(w.bank.brakeOn, true);
  for (let i = 0; i < 150; i++) adapter.tick(w);
  assert.equal(w.bank.failed, false);
  assert.equal(w.phase, 'saved');
});

test('server adapter: with RUN off (rewind replay) the defense does nothing and the bank dies', async () => {
  const adapter = await import('../index.ts');
  const w = adapter.newWorld(42);
  w.safety = false;
  adapter.injectHeadline(w, HEADLINE, '@judge');
  for (let i = 0; i < 25; i++) adapter.tick(w);
  adapter.applyDefense(w);
  assert.equal(w.bank.brakeOn, false);
  for (let i = 0; i < 200 && !w.bank.failed; i++) adapter.tick(w);
  assert.equal(w.bank.failed, true);
  assert.equal(w.phase, 'dead');
});

test('server adapter: events carry exact withdrawal amounts, and a paid depositor shows balance 0', async () => {
  const adapter = await import('../index.ts');
  const w = adapter.newWorld(42);
  adapter.drainEvents();
  adapter.join(w, { id: 'ph-1', name: 'Phone 1', hasPass: true });
  const balanceBefore = w.depositors.find((d) => d.id === 'ph-1')!.balance;
  adapter.withdraw(w, 'ph-1');
  for (let i = 0; i < 6; i++) adapter.tick(w);
  const events = adapter.drainEvents();
  const paid = events.find((e) => e.kind === 'withdrawal');
  assert.equal(paid?.data.depositorId, 'ph-1');
  assert.equal(paid?.data.amount, balanceBefore);
  assert.equal(w.depositors.find((d) => d.id === 'ph-1')!.balance, 0);
  assert.ok(events.some((e) => e.kind === 'join'));
  assert.deepEqual(adapter.drainEvents(), [], 'drained');
});

test('server adapter: depositors the server pushes itself (no sim-only fields) still work', async () => {
  const adapter = await import('../index.ts');
  const w = adapter.newWorld(42);
  w.depositors.push({
    id: 'srv-1', name: 'Server made', balance: 10_000, fear: 0.05, status: 'calm',
    hasPass: false, isJudge: true, friends: [], readPostIds: [],
  } as WorldState['depositors'][number]);
  adapter.injectHeadline(w, HEADLINE, '@judge');
  for (let i = 0; i < 40; i++) adapter.tick(w);
  assert.ok(w.depositors.find((d) => d.id === 'srv-1')!.readPostIds.length > 0);
});

// ---- runFast result shape P2 asked for ----

test('runFast returns { survived, cashLeft, ticks, curve } for the Archil futures', () => {
  const w = liveWorld();
  const win = runFast(w, 'recall_brake', 'rumor_worse');
  const lose = runFast(w, 'do_nothing', 'fed_slow'); // no Fed loan, so cash only falls

  assert.equal(win.cashLeft, win.finalCash);
  assert.equal(win.ticks, 220, 'a survivor runs the full horizon');
  assert.equal(win.curve.length, win.ticks + 1);
  assert.ok(win.curve.every((v) => v >= 0 && v <= 100));
  assert.equal(win.curve[0], Number(((w.bank.cash / w.bank.startCash) * 100).toFixed(1)));
  assert.ok(win.curve.at(-1)! > 40);

  assert.equal(lose.survived, false);
  assert.equal(lose.ticks, lose.failedAtTick! - w.tick, 'a dead future stops at the failure tick');
  assert.equal(lose.curve.length, lose.ticks + 1);
  assert.ok(lose.curve.at(-1)! < 5);
  assert.ok(lose.curve.every((v, i) => i === 0 || v <= lose.curve[i - 1]), 'cash only falls with no defense');
});

test('the files bundled into the Archil sandbox use no Node APIs', () => {
  for (const file of ['step.ts', 'futures.ts', 'prng.ts', 'world.ts', 'types.ts', 'index.ts']) {
    const source = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /from 'node:|require\(|process\./, file);
  }
});
