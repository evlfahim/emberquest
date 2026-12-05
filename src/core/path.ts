import type { GameState, Tile } from './types';
import { tileAt } from './generate';
import { isWalkable } from './heat';

export interface PathOptions {
  heatWeight?: number; // extra cost per heat point
  maxCost?: number;    // optional cap on total cost
}

export interface PathResult {
  path: { x: number; y: number }[]; // excluding start, including end
  cost: number;
}

const DIRS = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
];

function tileCost(t: Tile, heatWeight: number): number {
  return 1 + t.heat * heatWeight;
}

/** Heat-aware A* pathfinding. Returns path (excluding start) or null if unreachable. */
export function findPath(
  state: GameState,
  sx: number, sy: number,
  tx: number, ty: number,
  opts: PathOptions = {},
): PathResult | null {
  const heatWeight = opts.heatWeight ?? 2;
  const start = tileAt(state, sx, sy);
  const target = tileAt(state, tx, ty);
  if (!start || !target || !isWalkable(start) || !isWalkable(target)) return null;
  if (sx === tx && sy === ty) return { path: [], cost: 0 };

  const key = (x: number, y: number) => y * state.width + x;
  const open: { x: number; y: number; f: number; g: number }[] = [{ x: sx, y: sy, f: 0, g: 0 }];
  const gScore = new Map<number, number>([[key(sx, sy), 0]]);
  const came = new Map<number, number>();
  const closed = new Set<number>();

  const heuristic = (x: number, y: number) => Math.abs(x - tx) + Math.abs(y - ty);

  while (open.length > 0) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const cur = open.splice(bi, 1)[0];
    const ck = key(cur.x, cur.y);
    if (closed.has(ck)) continue;
    closed.add(ck);

    if (cur.x === tx && cur.y === ty) {
      // reconstruct
      const path: { x: number; y: number }[] = [];
      let k = ck;
      while (k !== key(sx, sy)) {
        const x = k % state.width, y = Math.floor(k / state.width);
        path.push({ x, y });
        k = came.get(k)!;
      }
      path.reverse();
      const cost = gScore.get(ck) ?? 0;
      if (opts.maxCost !== undefined && cost > opts.maxCost) return null;
      return { path, cost };
    }

    for (const { dx, dy } of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      const t = tileAt(state, nx, ny);
      if (!isWalkable(t)) continue;
      const nk = key(nx, ny);
      if (closed.has(nk)) continue;
      const g = cur.g + tileCost(t!, heatWeight);
      if (g < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, g);
        came.set(nk, ck);
        const f = g + heuristic(nx, ny);
        open.push({ x: nx, y: ny, f, g });
      }
    }
  }
  return null;
}

/** Find path from player to the exit tile. */
export function pathToExit(state: GameState, opts: PathOptions = {}): PathResult | null {
  const exit = state.tiles.find(t => t.type === 'exit');
  if (!exit) return null;
  return findPath(state, state.player.x, state.player.y, exit.x, exit.y, opts);
}

/** Best adjacent move (excluding staying) that reduces heat exposure / reaches exit. */
export function bestMove(state: GameState, opts: PathOptions = {}): { x: number; y: number } | null {
  const p = state.player;
  let best: { x: number; y: number } | null = null;
  let bestScore = Infinity;
  for (const { dx, dy } of DIRS) {
    const nx = p.x + dx, ny = p.y + dy;
    const t = tileAt(state, nx, ny);
    if (!isWalkable(t)) continue;
    const r = findPath(state, nx, ny, exitX(state), exitY(state), opts);
    if (!r) continue;
    const score = r.cost + t!.heat * (opts.heatWeight ?? 2);
    if (score < bestScore) { bestScore = score; best = { x: nx, y: ny }; }
  }
  return best;
}

function exitX(state: GameState): number { return state.tiles.find(t => t.type === 'exit')?.x ?? 0; }
function exitY(state: GameState): number { return state.tiles.find(t => t.type === 'exit')?.y ?? 0; }
