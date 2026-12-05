import { createRng, hashMix } from './prng.ts';
import type {
  Bank,
  Depositor,
  DepositorStatus,
  RumorState,
  SimEvent,
  StepInput,
  StepResult,
  WorldState,
} from './types.ts';

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function statusFromFear(fear: number, current: DepositorStatus): DepositorStatus {
  if (current === 'gone') return 'gone';
  if (fear >= 0.7) return 'queued';
  // Slight hysteresis so queued agents only leave the line once clearly calmer
  if (current === 'queued' && fear >= 0.45) return 'queued';
  if (fear >= 0.35) return 'worried';
  return 'calm';
}

function cloneState(state: WorldState): WorldState {
  return {
    ...state,
    bank: { ...state.bank },
    depositors: state.depositors.map((d) => ({
      ...d,
      friends: [...d.friends],
      readPostIds: [...d.readPostIds],
    })),
    posts: state.posts.map((p) => ({ ...p, copiedBy: [...p.copiedBy] })),
    rumor: state.rumor ? { ...state.rumor, copiedBy: [...state.rumor.copiedBy] } : null,
    archil: { ...state.archil },
  };
}

function isLieMessage(text: string, honest?: boolean): boolean {
  if (honest === false) return true;
  if (honest === true) return false;
  return /all deposits.*guaranteed|zero risk|100% safe/i.test(text);
}

/**
 * Pure deterministic simulation step.
 * Never mutates `prevState`. Same `(prevState, input, seed)` -> identical `StepResult`.
 */
export function step(prevState: WorldState, input: StepInput, seed = prevState.seed): StepResult {
  const next = cloneState(prevState);
  const events: SimEvent[] = [];
  next.tick = prevState.tick + 1;
  next.withdrawalsThisTick = 0;

  if (next.bank.failed) {
    return { state: next, events };
  }

  const rng = createRng(hashMix(seed, next.tick, input.kind.length));

  // 1. Apply input action
  switch (input.kind) {
    case 'tick':
      break;

    case 'join': {
      const id = input.id ?? `judge-${next.depositors.length + 1}`;
      next.depositors.push({
        id,
        name: input.name,
        balance: input.balance ?? 10_000,
        fear: 0.08,
        status: 'calm',
        hasPass: Boolean(input.hasPass),
        isJudge: input.isJudge ?? true,
        friends: ['dep-1', 'dep-5'],
        readPostIds: next.posts.slice(0, 2).map((p) => p.id),
      });
      break;
    }

    case 'withdraw': {
      const target = next.depositors.find((d) => d.id === input.depositorId);
      if (target && target.status !== 'gone') {
        target.fear = Math.max(target.fear, 0.92);
        target.status = 'queued';
      }
      break;
    }

    case 'rumor': {
      const postId = input.id ?? `post-${next.posts.length + 4}`;
      const poster = input.poster ?? '@newsflash_24';
      const copiedBy = input.copiedBy ?? [
        '@alert_wire99',
        '@alpha_desk01',
        '@macro_leak7',
        '@zero_lag_bot',
      ];
      next.posts.unshift({
        id: postId,
        text: input.text,
        poster,
        claimsSource: input.claimsSource,
        postedAt: next.tick,
        copiedBy,
      });

      const hasBreaking = /breaking/i.test(input.text);
      const hasSource = Boolean(input.claimsSource) || /reuters|bloomberg|ap\b|fed\b/i.test(input.text);
      const intensity =
        input.intensity ??
        clamp01(0.45 + (hasBreaking ? 0.25 : 0) + (hasSource ? 0.25 : 0));

      const rumor: RumorState = {
        active: true,
        id: postId,
        text: input.text,
        poster,
        claimsSource: input.claimsSource,
        intensity,
        postedAtTick: next.tick,
        copiedBy,
      };
      next.rumor = rumor;
      next.phase = 'panic';

      events.push({
        tick: next.tick,
        kind: 'post',
        data: { postId, poster, text: input.text, intensity },
      });
      events.push({
        tick: next.tick,
        kind: 'spike',
        data: { postId, intensity },
      });
      break;
    }

    case 'message': {
      const lie = isLieMessage(input.text, input.honest);
      next.bank.message = input.text;
      if (lie) {
        next.bank.lieActiveUntilTick = next.tick + 18;
        next.bank.lieExposed = false;
      } else {
        next.bank.lieActiveUntilTick = null;
        next.bank.credibility = clamp01(next.bank.credibility + 0.04);
      }
      break;
    }

    case 'recall': {
      next.bank.message =
        input.message ??
        `Verified Recall: ${input.postId ?? 'post-7'} is unconfirmed. Deposits insured up to $${(
          next.bank.insuredLimit / 1000
        ).toFixed(0)}k.`;
      next.bank.lieActiveUntilTick = null;
      next.bank.credibility = clamp01(next.bank.credibility + 0.06);
      if (next.rumor) {
        next.rumor.active = false;
        next.rumor.intensity *= 0.28;
      }
      let recalled = 0;
      for (const dep of next.depositors) {
        if (dep.hasPass && dep.status !== 'gone') {
          dep.fear = clamp01(dep.fear - 0.52);
          dep.status = statusFromFear(dep.fear, dep.status);
          recalled++;
        }
      }
      if (next.phase === 'panic' || next.phase === 'tracing' || next.phase === 'futures') {
        next.phase = 'defending';
      }
      events.push({
        tick: next.tick,
        kind: 'recall',
        data: { recalledCount: recalled, message: next.bank.message },
      });
      break;
    }

    case 'brake': {
      next.bank.brakeOn = input.on;
      if (input.maxPerTick !== undefined) {
        next.bank.brakeMaxPerTick = Math.max(1, input.maxPerTick);
      }
      if (input.on && (next.phase === 'panic' || next.phase === 'tracing')) {
        next.phase = 'defending';
      }
      events.push({
        tick: next.tick,
        kind: 'brake',
        data: { brakeOn: next.bank.brakeOn, maxPerTick: next.bank.brakeMaxPerTick },
      });
      break;
    }

    case 'raise_rate': {
      next.bank.rate = Math.max(0, Number((next.bank.rate + input.deltaRate).toFixed(2)));
      events.push({
        tick: next.tick,
        kind: 'liquidity_action',
        data: { action: 'raise_rate', rate: next.bank.rate },
      });
      break;
    }

    case 'sell_assets': {
      const sold = Math.min(next.bank.assets, Math.max(0, input.amount));
      const proceeds = Math.round(sold * (1 - next.bank.haircut));
      next.bank.assets -= sold;
      next.bank.cash += proceeds;
      events.push({
        tick: next.tick,
        kind: 'liquidity_action',
        data: { action: 'sell_assets', sold, proceeds, cash: next.bank.cash },
      });
      break;
    }

    case 'borrow_fed': {
      const maxBorrow = Math.max(0, Math.round(next.bank.assets * (1 - next.bank.haircut)) - next.bank.fedBorrowed);
      const borrowed = Math.min(maxBorrow, Math.max(0, input.amount));
      next.bank.fedBorrowed += borrowed;
      next.bank.cash += borrowed;
      events.push({
        tick: next.tick,
        kind: 'liquidity_action',
        data: { action: 'borrow_fed', borrowed, cash: next.bank.cash },
      });
      break;
    }
  }

  // 2. Check if a deceptive bank message ("ALL DEPOSITS GUARANTEED") just collapsed
  const bank: Bank = next.bank;
  if (bank.lieActiveUntilTick !== null && next.tick >= bank.lieActiveUntilTick && !bank.lieExposed) {
    bank.lieExposed = true;
    bank.lieActiveUntilTick = null;
    bank.credibility = 0.14;
    bank.message = 'Correction: Only up to $250k is FDIC insured (prior statement retracted).';
    if (next.rumor) {
      next.rumor.active = true;
      next.rumor.intensity = Math.max(next.rumor.intensity, 0.85);
    }
    for (const dep of next.depositors) {
      if (dep.status !== 'gone') {
        dep.fear = clamp01(dep.fear + 0.45);
      }
    }
    events.push({
      tick: next.tick,
      kind: 'lie_exposed',
      data: { credibility: bank.credibility },
    });
  }

  // 3. Fear update: rumor spike + friend contagion + queue panic - honest calming
  const fearById = new Map<string, number>();
  for (const d of prevState.depositors) {
    fearById.set(d.id, d.fear);
  }

  const activeCount = next.depositors.filter((d) => d.status !== 'gone').length || 1;
  const queuedBefore = next.depositors.filter((d) => d.status === 'queued').length;
  const queuePressure = queuedBefore / activeCount;

  const isHonestCalmActive =
    bank.lieActiveUntilTick === null &&
    !bank.lieExposed &&
    /unconfirmed|insured up to|no source confirms|recalled/i.test(bank.message);
  const isLieTemporaryCalm = bank.lieActiveUntilTick !== null && next.tick < bank.lieActiveUntilTick;

  const rateBonus = Math.max(0, (bank.rate - 4.5) * 0.024);

  for (const dep of next.depositors) {
    if (dep.status === 'gone') continue;

    let delta = 0;
    const jitter = (rng() - 0.5) * 0.03;

    // Reading active rumor spikes fear immediately (staggered slightly by sensitivity)
    if (next.rumor && next.rumor.active) {
      const alreadyRead = dep.readPostIds.includes(next.rumor.id);
      if (!alreadyRead) {
        dep.readPostIds.push(next.rumor.id);
        const sensitivity = 0.85 + rng() * 0.35;
        delta += (0.28 + next.rumor.intensity * 0.38) * sensitivity;
      } else {
        delta += 0.042 * next.rumor.intensity;
      }
    }

    // Friend contagion: panicked/worried friends push fear up
    let friendFearSum = 0;
    for (const fid of dep.friends) {
      const fFear = fearById.get(fid);
      if (fFear !== undefined && fFear > 0.42) {
        friendFearSum += fFear - 0.42;
      }
    }
    if (dep.friends.length > 0) {
      delta += (friendFearSum / dep.friends.length) * 0.22;
    }

    // Line-at-the-door social proof
    delta += queuePressure * 0.055;

    // Calming forces
    if (isLieTemporaryCalm) {
      delta -= 0.145;
    } else if (isHonestCalmActive) {
      // Verified pass holders receive direct message & calm much faster
      const passMultiplier = dep.hasPass ? 2.6 : 1.15;
      const rumorDamp = next.rumor?.active ? 0.65 : 1.0;
      delta -= 0.082 * bank.credibility * passMultiplier * rumorDamp;
    } else if (!next.rumor?.active) {
      // Baseline calm recovery once a rumor fades or is recalled
      delta -= 0.105 * bank.credibility;
    }

    delta -= rateBonus;

    dep.fear = Number(clamp01(dep.fear + delta + jitter).toFixed(3));
    dep.status = statusFromFear(dep.fear, dep.status);
  }

  // Natural decay of rumor intensity once recalled or aged
  if (next.rumor) {
    const decay = next.rumor.active ? 0.02 : 0.08;
    next.rumor.intensity = Math.max(0, Number((next.rumor.intensity - decay).toFixed(3)));
    if (next.rumor.intensity <= 0.05) {
      next.rumor.active = false;
    }
  }

  // 4. Process queued withdrawals at the teller
  // Normal: 1 withdrawal per tick (~$26k/tick). Brake active: 1 withdrawal every 3 ticks.
  const maxTellerSlots = bank.brakeOn
    ? next.tick % 3 === 0
      ? bank.brakeMaxPerTick
      : 0
    : 1;
  let processed = 0;

  for (const dep of next.depositors) {
    if (processed >= maxTellerSlots) break;
    if (dep.status !== 'queued') continue;

    if (bank.cash >= dep.balance) {
      bank.cash -= dep.balance;
      next.withdrawalsTotal += dep.balance;
      next.withdrawalsThisTick += dep.balance;
      dep.status = 'gone';
      dep.fear = 0.25;
      processed++;

      events.push({
        tick: next.tick,
        kind: 'withdrawal',
        data: { depositorId: dep.id, name: dep.name, amount: dep.balance, cashLeft: bank.cash },
      });
    } else {
      // Liquidity/cash cannot cover demand at the window -> clean bank failure
      bank.failed = true;
      next.phase = 'dead';
      events.push({
        tick: next.tick,
        kind: 'bank_failed',
        data: {
          cashLeft: bank.cash,
          unmetDemand: dep.balance,
          depositorId: dep.id,
          withdrawalsTotal: next.withdrawalsTotal,
        },
      });
      break;
    }
  }

  // Update phase to 'saved' if calm returned after defending
  if (!bank.failed && next.phase === 'defending') {
    const remainingQueued = next.depositors.filter((d) => d.status === 'queued').length;
    const avgFear =
      next.depositors.reduce((acc, d) => acc + (d.status === 'gone' ? 0 : d.fear), 0) /
      Math.max(1, next.depositors.filter((d) => d.status !== 'gone').length);
    if (remainingQueued === 0 && avgFear < 0.3) {
      next.phase = 'saved';
    }
  }

  return { state: next, events };
}
