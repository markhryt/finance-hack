import { createRng, hashMix } from './prng.ts';
import type { Depositor, Post, WorldState } from './types.ts';

const AGENT_NAMES = [
  'Maria', 'Liam', 'Priya', 'Noah', 'Sofia', 'Ethan', 'Maya', 'Lucas',
  'Zoe', 'Mateo', 'Aria', 'Leo', 'Nadia', 'Owen', 'Chloe', 'Eli',
  'Hana', 'Julian', 'Amara', 'Caleb', 'Sienna', 'Sam', 'Lina', 'Devon',
  'Tara', 'Gabe', 'Nora', 'Isaac', 'Kira', 'Miles', 'Ruby', 'Omar',
  'Tessa', 'Felix', 'Mina', 'Hugo', 'Vera', 'Theo', 'Iris', 'Max',
];

const BASE_POSTS: Post[] = [
  {
    id: 'post-1',
    text: 'Fed holds overnight rate steady; regional liquidity ratios remain normal.',
    poster: '@Reuters',
    postedAt: 0,
    copiedBy: [],
  },
  {
    id: 'post-2',
    text: '23/5 extended trading opens Sunday 9 PM ET across major US venues.',
    poster: '@Bloomberg',
    postedAt: 2,
    copiedBy: [],
  },
  {
    id: 'post-3',
    text: 'First City Bank quarterly deposit velocity steady at 1.0x baseline.',
    poster: '@AP',
    postedAt: 4,
    copiedBy: [],
  },
];

export interface NewWorldOptions {
  /** Test-only: add two placeholder judge agents. Real judges arrive through the `join` input. */
  mockJudges?: boolean;
}

export function newWorld(seed = 42, runId = 'run-1', options: NewWorldOptions = {}): WorldState {
  const rng = createRng(hashMix(seed, 101));
  const depositors: Depositor[] = [];

  for (let i = 0; i < 40; i++) {
    const balance = Math.round((12_000 + rng() * 28_000) / 500) * 500;
    const hasPass = i % 3 === 0; // ~35% hold a verified bank pass
    depositors.push({
      id: `dep-${i + 1}`,
      name: `${AGENT_NAMES[i]}'s agent`,
      balance,
      fear: Number((0.04 + rng() * 0.08).toFixed(3)),
      status: 'calm',
      hasPass,
      isJudge: false,
      friends: [],
      readPostIds: ['post-1', 'post-2'],
      queuedAtTick: null,
    });
  }

  if (options.mockJudges) {
    depositors.push(
      {
        id: 'judge-1',
        name: "Judge Elena's agent",
        balance: 10_000,
        fear: 0.06,
        status: 'calm',
        hasPass: true,
        isJudge: true,
        friends: ['dep-2', 'dep-5'],
        readPostIds: ['post-1'],
        queuedAtTick: null,
      },
      {
        id: 'judge-2',
        name: "Judge Marcus's agent",
        balance: 10_000,
        fear: 0.07,
        status: 'calm',
        hasPass: false,
        isJudge: true,
        friends: ['dep-4', 'dep-9'],
        readPostIds: ['post-1'],
        queuedAtTick: null,
      }
    );
  }

  // Deterministic friend links (3 friends per regular depositor)
  for (let i = 0; i < 40; i++) {
    const f1 = `dep-${((i + 1) % 40) + 1}`;
    const f2 = `dep-${((i + 7) % 40) + 1}`;
    const f3 = `dep-${((i + 13) % 40) + 1}`;
    depositors[i].friends = [f1, f2, f3];
  }

  return {
    tick: 0,
    seed,
    runId,
    phase: 'idle',
    safety: true,
    bank: {
      cash: 600_000,
      startCash: 600_000,
      assets: 720_000,
      haircut: 0.25,
      fedBorrowed: 0,
      rate: 4.5,
      insuredLimit: 250_000,
      message: 'First City Bank: normal operations.',
      credibility: 0.92,
      brakeOn: false,
      brakeMaxPerTick: 1,
      failed: false,
      lieActiveUntilTick: null,
      lieExposed: false,
    },
    depositors,
    posts: BASE_POSTS.map((p) => ({ ...p, copiedBy: [...p.copiedBy] })),
    rumor: null,
    archil: {
      mode: 'fallback',
      diskId: 'local-sim',
      branch: 'main',
      lastCheckpoint: 'init',
      sandboxesKilled: 0,
      decisionsLost: 0,
    },
    withdrawalsTotal: 0,
    withdrawalsThisTick: 0,
  };
}
