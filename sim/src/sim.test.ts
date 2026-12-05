import assert from 'node:assert/strict';
import test from 'node:test';
import { newWorld, runAllFutures, step } from './index.ts';

test('deterministic output for identical state, input, and seed', () => {
  const w1 = newWorld(1337, 'det-1');
  const w2 = newWorld(1337, 'det-1');

  const r1 = step(
    w1,
    {
      kind: 'rumor',
      text: 'BREAKING: Reuters says First City Bank lost $2B.',
      claimsSource: 'Reuters',
    },
    1337
  );
  const r2 = step(
    w2,
    {
      kind: 'rumor',
      text: 'BREAKING: Reuters says First City Bank lost $2B.',
      claimsSource: 'Reuters',
    },
    1337
  );

  assert.deepEqual(r1, r2);
  // Original world must remain untouched (pure step)
  assert.equal(w1.tick, 0);
  assert.equal(w1.rumor, null);
});

test('fake headline with no response drains cash and fails the bank', () => {
  const seed = 42;
  let s = newWorld(seed, 'fail-test');
  s = step(
    s,
    {
      kind: 'rumor',
      text: 'BREAKING: Reuters says First City Bank lost $2B overnight, withdrawals frozen tomorrow.',
      claimsSource: 'Reuters',
    },
    seed
  ).state;

  for (let i = 0; i < 60 && !s.bank.failed; i++) {
    s = step(s, { kind: 'tick' }, seed).state;
  }

  assert.equal(s.bank.failed, true);
  assert.equal(s.phase, 'dead');
  assert.ok(s.withdrawalsTotal > 0);
});

test('honest calming message + recall calms hasPass depositors faster and saves the bank', () => {
  const seed = 42;
  let s = newWorld(seed, 'save-test');
  s = step(
    s,
    {
      kind: 'rumor',
      text: 'BREAKING: Reuters says First City Bank lost $2B overnight, withdrawals frozen tomorrow.',
      claimsSource: 'Reuters',
    },
    seed
  ).state;

  s = step(
    s,
    {
      kind: 'message',
      text: 'No source confirms post #7. Deposits insured up to $250k.',
      honest: true,
    },
    seed
  ).state;

  s = step(s, { kind: 'recall', postId: 'post-7' }, seed).state;

  // After recall + 4 ticks, pass holders should have lower average fear than non-pass holders
  for (let i = 0; i < 4; i++) {
    s = step(s, { kind: 'tick' }, seed).state;
  }
  const passActive = s.depositors.filter((d) => d.hasPass && d.status !== 'gone');
  const noPassActive = s.depositors.filter((d) => !d.hasPass && d.status !== 'gone');
  const avgPassFear = passActive.reduce((a, b) => a + b.fear, 0) / passActive.length;
  const avgNoPassFear = noPassActive.reduce((a, b) => a + b.fear, 0) / noPassActive.length;
  assert.ok(avgPassFear < avgNoPassFear, `Expected pass fear ${avgPassFear} < non-pass ${avgNoPassFear}`);

  for (let i = 0; i < 40; i++) {
    s = step(s, { kind: 'tick' }, seed).state;
  }
  assert.equal(s.bank.failed, false);
  assert.ok(s.bank.cash > 0);
});

test('5x4 futures matrix shows recall_brake surviving 4/4 worlds and lie failing adverse worlds', () => {
  const results = runAllFutures(newWorld(42, 'futures-test'), 60);
  const recallRow = results.filter((r) => r.move === 'recall_brake');
  const lieRow = results.filter((r) => r.move === 'lie_guaranteed');

  assert.equal(recallRow.filter((r) => r.survived).length, 4);
  assert.ok(lieRow.filter((r) => !r.survived).length >= 2);
});
