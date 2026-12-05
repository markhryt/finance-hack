/**
 * Plays ONE future and writes its result as JSON. This is the command Person 2 runs 20 times on Archil.
 *
 *   node sim/src/run-future.ts --world world.json --index 7 --out result.json
 *   node sim/src/run-future.ts --world world.json --move recall_brake --scenario fed_slow --out result.json
 *
 * --index N (0..19) is a shortcut that matches the big screen's grid (archil/CONTRACT.md):
 * index = world * 5 + column, so scenario = WORLD_SCENARIOS[floor(N / 5)] and move = BANK_MOVES[N % 5].
 * --horizon N overrides the default horizon. Without --out the result is printed to stdout.
 * Needs only Node 22.18+ (it runs .ts directly). `ms` is this run's own time for the simulation.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { BANK_MOVES, DEFAULT_HORIZON_TICKS, WORLD_SCENARIOS, runFast } from './futures.ts';
import type { BankMove, FastRunResult, WorldScenario, WorldState } from './types.ts';

export interface FutureResult extends FastRunResult {
  index: number;
  /** Time spent inside `runFast`, in milliseconds. */
  ms: number;
}

function fail(message: string): never {
  console.error(`run-future: ${message}`);
  process.exit(2);
}

function parseArgs(argv: string[]): Map<string, string> {
  const args = new Map<string, string>();
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (!flag?.startsWith('--') || value === undefined) fail(`bad arguments near "${flag ?? ''}"`);
    args.set(flag.slice(2), value);
  }
  return args;
}

export function runFuture(world: WorldState, move: BankMove, scenario: WorldScenario, horizon: number): FutureResult {
  const index = WORLD_SCENARIOS.indexOf(scenario) * BANK_MOVES.length + BANK_MOVES.indexOf(move);
  const start = performance.now();
  const result = runFast(world, move, scenario, horizon);
  const ms = Number((performance.now() - start).toFixed(2));
  return { index, ...result, ms };
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  const worldPath = args.get('world') ?? fail('missing --world <path to world.json>');

  let move: BankMove;
  let scenario: WorldScenario;
  if (args.has('index')) {
    const n = Number(args.get('index'));
    if (!Number.isInteger(n) || n < 0 || n >= BANK_MOVES.length * WORLD_SCENARIOS.length) {
      fail('--index must be an integer from 0 to 19');
    }
    scenario = WORLD_SCENARIOS[Math.floor(n / BANK_MOVES.length)];
    move = BANK_MOVES[n % BANK_MOVES.length];
  } else {
    const m = args.get('move') ?? fail('give --index N or both --move and --scenario');
    const sc = args.get('scenario') ?? fail('give --index N or both --move and --scenario');
    if (!BANK_MOVES.includes(m as BankMove)) fail(`unknown move "${m}". Use: ${BANK_MOVES.join(', ')}`);
    if (!WORLD_SCENARIOS.includes(sc as WorldScenario)) {
      fail(`unknown scenario "${sc}". Use: ${WORLD_SCENARIOS.join(', ')}`);
    }
    move = m as BankMove;
    scenario = sc as WorldScenario;
  }

  const horizon = args.has('horizon') ? Number(args.get('horizon')) : DEFAULT_HORIZON_TICKS;
  if (!Number.isInteger(horizon) || horizon < 1) fail('--horizon must be a positive integer');

  let world: WorldState;
  try {
    world = JSON.parse(readFileSync(worldPath, 'utf8')) as WorldState;
  } catch (err) {
    fail(`cannot read world file "${worldPath}": ${(err as Error).message}`);
  }

  const json = JSON.stringify(runFuture(world, move, scenario, horizon), null, 2);
  const out = args.get('out');
  if (out) writeFileSync(out, `${json}\n`);
  else console.log(json);
}

// Only run as a command, so tests and other code can import `runFuture` without side effects.
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
