import type { GameState } from './types';
import { generate } from './generate';
import { step as turnStep, type TurnResult } from './turn';
import { pathToExit } from './path';
import { heatAt } from './heat';
import { tileAt } from './generate';

export interface RenderState {
  seed: number;
  turn: number;
  status: GameState['status'];
  width: number;
  height: number;
  player: { x: number; y: number; hp: number; maxHp: number; stamina: number; maxStamina: number };
  embers: { id: number; x: number; y: number; intensity: number }[];
  heatGrid: number[][];
  tileTypes: string[][];
  exit: { x: number; y: number } | null;
  suggestedPath: { x: number; y: number }[];
}

export type StepInput =
  | { dx: number; dy: number }
  | 'up' | 'down' | 'left' | 'right' | 'wait';

export interface GameHandle {
  init(seed: number): RenderState;
  step(input: StepInput): TurnResult;
  renderState(): RenderState;
  dispose(): void;
}

const DIR_MAP: Record<string, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
  wait: { dx: 0, dy: 0 },
};

function normalizeInput(input: StepInput): { dx: number; dy: number } {
  if (typeof input === 'string') {
    const d = DIR_MAP[input];
    if (!d) throw new Error(`Unknown input: ${input}`);
    return d;
  }
  return { dx: input.dx, dy: input.dy };
}

export function init(seed: number): GameHandle {
  let state: GameState | null = generate(seed);
  let disposed = false;

  function ensure(): GameState {
    if (disposed || !state) throw new Error('Game disposed');
    return state;
  }

  function renderState(): RenderState {
    const s = ensure();
    const exit = s.tiles.find(t => t.type === 'exit') ?? null;
    const path = pathToExit(s);
    const heatGrid: number[][] = [];
    const tileTypes: string[][] = [];
    for (let y = 0; y < s.height; y++) {
      const row: number[] = [];
      const trow: string[] = [];
      for (let x = 0; x < s.width; x++) {
        row.push(heatAt(s, x, y));
        trow.push(tileAt(s, x, y)?.type ?? 'wall');
      }
      heatGrid.push(row);
      tileTypes.push(trow);
    }
    return {
      seed: s.seed,
      turn: s.turn,
      status: s.status,
      width: s.width,
      height: s.height,
      player: { ...s.player },
      embers: s.embers.map(e => ({ ...e })),
      heatGrid,
      tileTypes,
      exit: exit ? { x: exit.x, y: exit.y } : null,
      suggestedPath: path ? path.path : [],
    };
  }

  return {
    init(newSeed: number): RenderState {
      if (disposed) throw new Error('Game disposed');
      state = generate(newSeed);
      return renderState();
    },
    step(input: StepInput): TurnResult {
      const s = ensure();
      const { dx, dy } = normalizeInput(input);
      return turnStep(s, dx, dy);
    },
    renderState,
    dispose(): void {
      disposed = true;
      state = null;
    },
  };
}

export { generate, tileAt } from './generate';
export { spreadHeat, decayHeat, advanceHeat, ignite, heatAt, MAX_HEAT } from './heat';
export { findPath, pathToExit, bestMove } from './path';
export { step as turnStep, emberFlareDamage, HEAT_DAMAGE_THRESHOLD } from './turn';
export type { GameState, Tile, Ember, Player, TileType, GameStatus } from './types';
export { saveGame, loadGame, saveToString, loadFromString, replay, replayRun } from './save';
export type { SaveData } from './save';
