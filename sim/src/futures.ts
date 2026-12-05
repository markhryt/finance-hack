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

/** Long enough for a slow death (brake only) to finish, so "survived" means calm, not "not dead yet". */
export const DEFAULT_HORIZON_TICKS = 220;

/** A settled run has at most this many agents still waiting in line. */
const SETTLED_MAX_QUEUE = 2;

/** The one-time Fed discount-window loan, available to every move except in the `fed_slow` world. */
const FED_LOAN = 140_000;
const FED_LOAN_WHEN_CASH_BELOW = 0.4;

/** RUN-style recall of each new fake headline, two ticks after it appears (part of `recall_brake`). */
const RECALL_REACTION_TICKS = 2;

/**
 * Deterministic fast-forward simulation of a candidate bank move against a world scenario.
 * Designed for Person 2 to execute inside 20 parallel Archil sandboxes / disk.exec calls.
 *
 * Fairness rule: a scenario does exactly the same thing to every move. The move is the only difference.
 *   - rumor_fades:     the headline loses its audience at tick 4.
 *   - rumor_worse:     one stronger follow-up headline at tick 12.
 *   - second_headline: two more fake headlines, at ticks 10 and 24.
 *   - fed_slow:        no Fed loan arrives. In the other three worlds, every move gets a one-time
 *                      $140k loan the first time cash drops below 40% of its starting level.
 * The one behaviour that belongs to a move itself: `recall_brake` means "brake now, recall now, and
 * keep recalling every new fake headline within 2 ticks". The other moves never recall anything.
 *
 * `curve` is bank cash as a percent of starting cash at every tick, for drawing each mini-bank.
 * This file and `step.ts` use no Node APIs, so they can be bundled into a sandbox script.
 *
 * Every move is applied with instant actions (no time passes), so all moves start on the same tick.
 */
export function runFast(
  initialWorld: WorldState,
  move: BankMove,
  scenario: WorldScenario,
  horizonTicks = DEFAULT_HORIZON_TICKS
): FastRunResult {
  // Futures play in real time with no bullet-time hold, whatever phase the live world was in when RUN forked them.
  // Otherwise a `do_nothing` future forked from a held (`tracing`) world would stand still and look like it survived.
  let state: WorldState = initialWorld.safety ? { ...initialWorld, safety: false } : initialWorld;
  const seed = state.seed;

  // If the headline has not landed yet, land it now.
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

  // Apply the candidate bank move (instant: no clock movement)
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

  const startTick = state.tick;
  const pct = (): number => Number(((state.bank.cash / state.bank.startCash) * 100).toFixed(1));
  const curve: number[] = [pct()];
  let failedAtTick: number | null = state.bank.failed ? state.tick : null;
  let fedLoanUsed = false;
  let lastSeenRumorId = state.rumor?.id ?? null;
  let recallDueTick: number | null = null;

  for (let t = 0; t < horizonTicks && !state.bank.failed; t++) {
    // World scenario: identical for every move
    if (scenario === 'rumor_fades' && t === 4) {
      state = step(state, { kind: 'rumor_fade' }, seed).state;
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

    // Fed lender of last resort: same offer to every move, except in the fed_slow world
    if (
      scenario !== 'fed_slow' &&
      !fedLoanUsed &&
      state.bank.cash < state.bank.startCash * FED_LOAN_WHEN_CASH_BELOW
    ) {
      state = step(state, { kind: 'borrow_fed', amount: FED_LOAN }, seed).state;
      fedLoanUsed = true;
    }

    // recall_brake only: RUN keeps recalling each new fake headline
    if (move === 'recall_brake') {
      if (state.rumor && state.rumor.id !== lastSeenRumorId) {
        lastSeenRumorId = state.rumor.id;
        recallDueTick = state.tick + RECALL_REACTION_TICKS;
      }
      if (recallDueTick !== null && state.tick >= recallDueTick) {
        state = step(state, { kind: 'recall', postId: state.rumor?.id ?? 'post-followup' }, seed).state;
        recallDueTick = null;
      }
    }

    state = step(state, { kind: 'tick' }, seed).state;
    curve.push(pct());
  }

  if (state.bank.failed) {
    failedAtTick = state.tick;
  }

  const finalCashPct = Math.round((state.bank.cash / state.bank.startCash) * 100);
  const panickedEndCount = state.depositors.filter(
    (d) => d.status === 'queued' || (d.status !== 'gone' && d.fear >= 0.7)
  ).length;
  const inLine = state.depositors.filter((d) => d.status === 'queued').length;
  const settled = !state.bank.failed && inLine <= SETTLED_MAX_QUEUE;

  return {
    move,
    scenario,
    survived: settled,
    failedAtTick,
    finalCash: state.bank.cash,
    cashLeft: state.bank.cash,
    ticks: state.tick - startTick,
    curve,
    finalCashPct,
    withdrawalsTotal: state.withdrawalsTotal,
    fedBorrowed: state.bank.fedBorrowed,
    panickedEndCount,
    settled,
  };
}

export function runAllFutures(world: WorldState, horizonTicks = DEFAULT_HORIZON_TICKS): FastRunResult[] {
  const results: FastRunResult[] = [];
  for (const move of BANK_MOVES) {
    for (const scenario of WORLD_SCENARIOS) {
      results.push(runFast(world, move, scenario, horizonTicks));
    }
  }
  return results;
}
