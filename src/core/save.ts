import type { GameState } from './types';
import { generate } from './generate';
import { step as turnStep } from './turn';
import { createRun, runStep, type RunState, type RunResult } from './run';

export interface SaveData {
  version: 1;
  seed: number;
  state: GameState;
  run?: {
    loot: RunState['loot'];
    boss: RunState['boss'];
    bossDefeated: boolean;
    collected: string[];
    log: string[];
  };
}

/** Serialize a GameState (or run) to a plain JSON-safe object. */
export function saveGame(state: GameState, run?: RunState): SaveData {
  const data: SaveData = {
    version: 1,
    seed: state.seed,
    state: JSON.parse(JSON.stringify(state)),
  };
  if (run) {
    data.run = {
      loot: { ...run.loot },
      boss: run.boss ? { ...run.boss } : null,
      bossDefeated: run.bossDefeated,
      collected: [...run.collected],
      log: [...run.log],
    };
  }
  return data;
}

/** Restore a GameState from saved data. Throws on version mismatch. */
export function loadGame(data: SaveData): GameState {
  if (!data || data.version !== 1 || !data.state) throw new Error('Invalid save data');
  const s = JSON.parse(JSON.stringify(data.state)) as GameState;
  if (s.seed !== data.seed) throw new Error('Seed mismatch');
  return s;
}

/** Serialize to a JSON string. */
export function saveToString(state: GameState, run?: RunState): string {
  return JSON.stringify(saveGame(state, run));
}

/** Parse a JSON string back into a GameState. */
export function loadFromString(json: string): GameState {
  return loadGame(JSON.parse(json) as SaveData);
}

/** Replay a seed: regenerate the dungeon and apply the given inputs in order. */
export function replay(seed: number, inputs: ({ dx: number; dy: number } | 'up' | 'down' | 'left' | 'right' | 'wait')[]): GameState {
  const state = generate(seed);
  const DIRS: Record<string, { dx: number; dy: number }> = {
    up: { dx: 0, dy: -1 }, down: { dx: 0, dy: 1 },
    left: { dx: -1, dy: 0 }, right: { dx: 1, dy: 0 },
    wait: { dx: 0, dy: 0 },
  };
  for (const input of inputs) {
    const d = typeof input === 'string' ? DIRS[input] : input;
    if (!d) throw new Error(`Unknown input: ${input}`);
    turnStep(state, d.dx, d.dy);
    if (state.status !== 'playing') break;
  }
  return state;
}

/** Replay a run from seed with inputs; returns the final RunState. */
export function replayRun(seed: number, inputs: ({ dx: number; dy: number } | 'up' | 'down' | 'left' | 'right' | 'wait')[]): RunState {
  const run = createRun(seed);
  const DIRS: Record<string, { dx: number; dy: number }> = {
    up: { dx: 0, dy: -1 }, down: { dx: 0, dy: 1 },
    left: { dx: -1, dy: 0 }, right: { dx: 1, dy: 0 },
    wait: { dx: 0, dy: 0 },
  };
  for (const input of inputs) {
    if (run.state.status !== 'playing') break;
    const d = typeof input === 'string' ? DIRS[input] : input;
    if (!d) throw new Error(`Unknown input: ${input}`);
    runStep(run, d.dx, d.dy);
  }
  return run;
}

export type { RunResult };
