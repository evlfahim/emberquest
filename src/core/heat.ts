import type { GameState, Tile } from './types';
import { tileAt } from './generate';

export const MAX_HEAT = 5;
export const HEAT_RADIUS = 1;

const DIRS = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
];

export function isWalkable(t: Tile | undefined): boolean {
  return !!t && t.type !== 'wall';
}

/** Add heat to a tile, clamped to MAX_HEAT. */
export function addHeat(t: Tile, amount: number): void {
  t.heat = Math.min(MAX_HEAT, Math.max(0, t.heat + amount));
}

/** Spread heat from every ember to its orthogonal neighbors (and the ember tile itself). */
export function spreadHeat(state: GameState): void {
  for (const e of state.embers) {
    const center = tileAt(state, e.x, e.y);
    if (center) addHeat(center, e.intensity);
    for (const { dx, dy } of DIRS) {
      const t = tileAt(state, e.x + dx, e.y + dy);
      if (isWalkable(t)) addHeat(t!, Math.max(1, e.intensity - 1));
    }
  }
}

/** Decay all tile heat by 1 (floor 0). */
export function decayHeat(state: GameState): void {
  for (const t of state.tiles) {
    if (t.heat > 0) t.heat = Math.max(0, t.heat - 1);
  }
}

/** Advance heat one turn: spread from embers, then decay. Returns the number of tiles heated. */
export function advanceHeat(state: GameState): number {
  const before = state.tiles.map(t => t.heat);
  spreadHeat(state);
  decayHeat(state);
  let heated = 0;
  for (let i = 0; i < state.tiles.length; i++) {
    if (state.tiles[i].heat > before[i]) heated++;
  }
  return heated;
}

/** Ignite a new ember at (x, y). Returns the created ember, or undefined if the tile is a wall. */
export function ignite(state: GameState, x: number, y: number, intensity = 2): number | undefined {
  const t = tileAt(state, x, y);
  if (!isWalkable(t)) return undefined;
  const id = state.embers.length > 0 ? Math.max(...state.embers.map(e => e.id)) + 1 : 0;
  state.embers.push({ id, x, y, intensity });
  addHeat(t!, intensity);
  return id;
}

/** Heat at a tile (0 if out of bounds). */
export function heatAt(state: GameState, x: number, y: number): number {
  return tileAt(state, x, y)?.heat ?? 0;
}
