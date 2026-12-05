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

const HEADLINE = 'BREAKING: Reuters says First City Bank lost $2B overnight, withdrawals frozen tomorrow.';
const DEFENSE_TICK = 25; // RUN acts after the panic is visible, like on stage

function runScenario(title: string, mode: 'none' | 'honest_message' | 'recall_brake'): WorldState {
  console.log(`\n=== ${title} ===`);
  const seed = 42;
  let state = newWorld(seed, `demo-${mode}`);

  state = step(
    state,
    { kind: 'rumor', id: 'post-7', text: HEADLINE, poster: '@newsflash_24', claimsSource: 'Reuters' },
    seed
  ).state;
  summarize('shock', state);

  for (let i = 0; i < 160 && !state.bank.failed; i++) {
    if (state.tick === DEFENSE_TICK) {
      if (mode === 'honest_message') {
        state = step(
          state,
          { kind: 'message', text: 'No source confirms post #7. Deposits insured up to $250k.', honest: true },
          seed
        ).state;
        state = step(state, { kind: 'recall', postId: 'post-7' }, seed).state;
      } else if (mode === 'recall_brake') {
        state = step(state, { kind: 'brake', on: true, maxPerTick: 1 }, seed).state;
        state = step(state, { kind: 'recall', postId: 'post-7' }, seed).state;
      }
    }
    state = step(state, { kind: 'tick' }, seed).state;
    if (state.tick % 10 === 0 || state.bank.failed) summarize(`t=${state.tick}`, state);
    if (state.phase === 'saved') break;
  }

  summarize('FINAL', state);
  return state;
}

const noResp = runScenario('1. Fake Headline: NO RESPONSE', 'none');
const honest = runScenario(`2. Honest message + recall at tick ${DEFENSE_TICK}`, 'honest_message');
const defended = runScenario(`3. Recall + brake at tick ${DEFENSE_TICK}`, 'recall_brake');

console.log(`\n=== 4. 5x4 FUTURES MATRIX (forked from the live world at tick ${DEFENSE_TICK}) ===`);
let live = newWorld(42, 'futures-check');
live = step(live, { kind: 'rumor', id: 'post-7', text: HEADLINE, claimsSource: 'Reuters' }, 42).state;
while (live.tick < DEFENSE_TICK) live = step(live, { kind: 'tick' }, 42).state;
for (const r of runAllFutures(live)) {
  const icon = r.survived ? 'OK  ' : 'DEAD';
  console.log(
    `  ${icon} ${r.move.padEnd(15)} | ${r.scenario.padEnd(16)} | cash=${String(
      r.finalCashPct
    ).padStart(3)}% | failedAt=${r.failedAtTick ?? '-'}`
  );
}

console.log('\nSummary:');
console.log(`- No response failed? ${noResp.bank.failed} at tick ${noResp.tick} (cash left: ${formatMoney(noResp.bank.cash)})`);
console.log(`- Honest message + recall survived? ${!honest.bank.failed} (cash left: ${formatMoney(honest.bank.cash)})`);
console.log(`- Recall + brake survived? ${!defended.bank.failed} (cash left: ${formatMoney(defended.bank.cash)})`);
