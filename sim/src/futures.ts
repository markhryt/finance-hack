import { step } from './step.ts';
import type { BankMove, FastRunResult, WorldScenario, WorldState } from './types.ts';

export const BANK_MOVES: BankMove[] = [
  'do_nothing',
  'raise_rate',
  'brake_only',
  'recall_brake',
  'lie_guaranteed',
];

export const WORLD_SCENARIOS: WorldScenario[] = [
  'rumor_fades',
  'rumor_worse',
  'second_headline',
  'fed_slow',
];

/**
 * Deterministic fast-forward simulation of a candidate bank move against a world scenario.
 * Designed for Person 2 to execute inside 20 parallel Archil sandboxes / disk.exec calls.
 */
export function runFast(
  initialWorld: WorldState,
  move: BankMove,
  scenario: WorldScenario,
  horizonTicks = 60
): FastRunResult {
  let state = initialWorld;
  const seed = state.seed;

  // Apply scenario initial conditions if rumor hasn't hit yet
  if (!state.rumor) {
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
  }

  // Apply candidate bank move on tick 1
  switch (move) {
    case 'do_nothing':
      break;
    case 'raise_rate':
      state = step(state, { kind: 'raise_rate', deltaRate: 3.5 }, seed).state;
      state = step(
        state,
        {
          kind: 'message',
          text: 'First City Bank raises deposit rate to 8.0%. Normal operations continue.',
          honest: true,
        },
        seed
      ).state;
      break;
    case 'brake_only':
      state = step(state, { kind: 'brake', on: true, maxPerTick: 1 }, seed).state;
      break;
    case 'recall_brake':
      state = step(state, { kind: 'brake', on: true, maxPerTick: 1 }, seed).state;
      state = step(
        state,
        {
          kind: 'recall',
          postId: state.rumor?.id ?? 'post-7',
          message:
            'Verified Recall: Post #7 is unconfirmed by Reuters. Insured up to $250k; withdrawal brake active.',
        },
        seed
      ).state;
      break;
    case 'lie_guaranteed':
      state = step(
        state,
        {
          kind: 'message',
          text: 'ALL DEPOSITS GUARANTEED! ZERO RISK AT FIRST CITY BANK!',
          honest: false,
        },
        seed
      ).state;
      break;
  }

  let failedAtTick: number | null = state.bank.failed ? state.tick : null;

  for (let t = 0; t < horizonTicks; t++) {
    if (state.bank.failed) {
      failedAtTick ??= state.tick;
      break;
    }

    // Apply world scenario perturbations
    if (scenario === 'rumor_fades' && t === 4 && state.rumor) {
      state = {
        ...state,
        rumor: { ...state.rumor, active: false, intensity: 0.05 },
      };
    }

    if (scenario === 'rumor_worse' && t === 12) {
      state = step(
        state,
        {
          kind: 'rumor',
          id: 'post-worse',
          text: 'BREAKING: Unconfirmed wire claims Fed emergency inspection underway at First City Bank.',
          poster: '@alpha_desk01',
          claimsSource: 'Fed',
          intensity: 0.9,
        },
        seed
      ).state;
    }

    if (scenario === 'second_headline' && (t === 10 || t === 24)) {
      state = step(
        state,
        {
          kind: 'rumor',
          id: `post-2nd-${t}`,
          text: 'BREAKING: Bloomberg terminal rumor claims First City Bank wire transfers halted.',
          poster: '@zero_lag_bot',
          claimsSource: 'Bloomberg',
          intensity: 0.95,
        },
        seed
      ).state;
    }

    // Under Recall + Brake, RUN automatically recalls follow-up fake headlines once verified
    if (
      move === 'recall_brake' &&
      ((scenario === 'rumor_worse' && t === 14) ||
        (scenario === 'second_headline' && (t === 12 || t === 26)))
    ) {
      state = step(
        state,
        {
          kind: 'recall',
          postId: state.rumor?.id ?? 'post-followup',
        },
        seed
      ).state;
    }

    if (scenario === 'fed_slow' && t === 16) {
      if (move === 'do_nothing' || move === 'lie_guaranteed') {
        state = step(
          state,
          {
            kind: 'rumor',
            id: 'post-fed-slow',
            text: 'BREAKING: Fed declines immediate overnight liquidity statement.',
            poster: '@macro_leak7',
            claimsSource: 'Fed',
            intensity: 0.85,
          },
          seed
        ).state;
      }
    }

    // If Fed is NOT slow, discount-window liquidity arrives at tick 25 for brake_only
    if (scenario !== 'fed_slow' && t === 25 && move === 'brake_only') {
      state = step(state, { kind: 'borrow_fed', amount: 140_000 }, seed).state;
    }

    state = step(state, { kind: 'tick' }, seed).state;

    if (state.bank.failed) {
      failedAtTick = state.tick;
      break;
    }
  }

  const finalCashPct = Math.round((state.bank.cash / state.bank.startCash) * 100);
  const panickedEndCount = state.depositors.filter(
    (d) => d.status === 'queued' || d.fear >= 0.7
  ).length;

  return {
    move,
    scenario,
    survived: !state.bank.failed,
    failedAtTick,
    finalCash: state.bank.cash,
    finalCashPct,
    withdrawalsTotal: state.withdrawalsTotal,
    panickedEndCount,
  };
}

export function runAllFutures(world: WorldState, horizonTicks = 60): FastRunResult[] {
  const results: FastRunResult[] = [];
  for (const move of BANK_MOVES) {
    for (const scenario of WORLD_SCENARIOS) {
      results.push(runFast(world, move, scenario, horizonTicks));
    }
  }
  return results;
}
