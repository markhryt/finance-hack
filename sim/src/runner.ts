import { newWorld, runAllFutures, step } from './index.ts';
import type { WorldState } from './types.ts';

function formatMoney(n: number): string {
  return `$${n.toLocaleString('en-US')}`;
}

function summarize(label: string, s: WorldState): void {
  const calm = s.depositors.filter((d) => d.status === 'calm').length;
  const worried = s.depositors.filter((d) => d.status === 'worried').length;
  const queued = s.depositors.filter((d) => d.status === 'queued').length;
  const gone = s.depositors.filter((d) => d.status === 'gone').length;
  console.log(
    `  [${label}] tick=${String(s.tick).padStart(2)} | cash=${formatMoney(s.bank.cash).padStart(
      9
    )} | calm=${String(calm).padStart(2)} worried=${String(worried).padStart(
      2
    )} queued=${String(queued).padStart(2)} gone=${String(gone).padStart(2)} | failed=${
      s.bank.failed
    }`
  );
}

function runScenario(title: string, mode: 'none' | 'honest_message' | 'recall_brake'): WorldState {
  console.log(`\n=== ${title} ===`);
  const seed = 42;
  let state = newWorld(seed, `demo-${mode}`);

  // Tick 1: Fake headline hits
  state = step(
    state,
    {
      kind: 'rumor',
      id: 'post-7',
      text: 'BREAKING: Reuters says First City Bank lost $2B overnight, withdrawals frozen tomorrow.',
      poster: '@newsflash_24',
      claimsSource: 'Reuters',
    },
    seed
  ).state;
  summarize('shock', state);

  // Tick 2: Bank response (or none)
  if (mode === 'honest_message') {
    state = step(
      state,
      {
        kind: 'message',
        text: 'No source confirms post #7. Deposits insured up to $250k. Live vault cash: $360k.',
        honest: true,
      },
      seed
    ).state;
    // Also send recall to verified pass holders on tick 3
    state = step(
      state,
      {
        kind: 'recall',
        postId: 'post-7',
        message: 'Verified Recall: Post #7 is unconfirmed by Reuters. Deposits insured up to $250k.',
      },
      seed
    ).state;
  } else if (mode === 'recall_brake') {
    state = step(state, { kind: 'brake', on: true, maxPerTick: 1 }, seed).state;
    state = step(
      state,
      {
        kind: 'recall',
        postId: 'post-7',
      },
      seed
    ).state;
  }

  for (let i = 0; i < 45; i++) {
    state = step(state, { kind: 'tick' }, seed).state;
    if (i % 8 === 0 || state.bank.failed) {
      summarize(`t=${state.tick}`, state);
    }
    if (state.bank.failed) break;
  }

  summarize('FINAL', state);
  return state;
}

const noResp = runScenario('1. Fake Headline — NO RESPONSE', 'none');
const honest = runScenario('2. Fake Headline — HONEST CALMING MESSAGE + RECALL', 'honest_message');
const defended = runScenario('3. Fake Headline — RECALL + PLAIN-CODE BRAKE', 'recall_brake');

console.log('\n=== 4. 5x4 FUTURES MATRIX (runFast) ===');
const base = newWorld(42, 'futures-check');
const matrix = runAllFutures(base, 60);
for (const r of matrix) {
  const icon = r.survived ? '✅' : '💀';
  console.log(
    `  ${icon} ${r.move.padEnd(15)} | ${r.scenario.padEnd(16)} | cash=${String(
      r.finalCashPct
    ).padStart(3)}% | failedAt=${r.failedAtTick ?? '-'}`
  );
}

console.log('\nSummary:');
console.log(`- No response failed? ${noResp.bank.failed} (cash left: ${formatMoney(noResp.bank.cash)})`);
console.log(`- Honest calming survived? ${!honest.bank.failed} (cash left: ${formatMoney(honest.bank.cash)})`);
console.log(`- Recall + Brake survived? ${!defended.bank.failed} (cash left: ${formatMoney(defended.bank.cash)})`);
