import { describe, it, expect } from 'vitest';
import { generate } from './generate';
import { findPath, pathToExit, bestMove } from './path';
import { tileAt } from './generate';

describe('pathfinding', () => {
  it('finds a path from player to exit', () => {
    const s = generate(42);
    const r = pathToExit(s);
    expect(r).not.toBeNull();
    expect(r!.path.length).toBeGreaterThan(0);
    const exit = s.tiles.find(t => t.type === 'exit')!;
    const last = r!.path[r!.path.length - 1];
    expect(last).toEqual({ x: exit.x, y: exit.y });
  });

  it('avoids hot tiles when possible', () => {
    const s = generate(7);
    // heat everything on the direct corridor
    for (const t of s.tiles) if (t.type !== 'wall') t.heat = 4;
    const r = findPath(s, s.player.x, s.player.y, s.tiles.find(t => t.type === 'exit')!.x, s.tiles.find(t => t.type === 'exit')!.y, { heatWeight: 10 });
    expect(r).not.toBeNull();
    // cost should reflect heat penalty
    expect(r!.cost).toBeGreaterThan(r!.path.length);
  });

  it('returns null for unreachable target', () => {
    const s = generate(1);
    // wall off everything except player tile
    for (const t of s.tiles) if (t.type !== 'wall' && !(t.x === s.player.x && t.y === s.player.y)) t.type = 'wall';
    const r = findPath(s, s.player.x, s.player.y, 1, 1);
    expect(r).toBeNull();
  });

  it('returns empty path when start equals target', () => {
    const s = generate(3);
    const r = findPath(s, s.player.x, s.player.y, s.player.x, s.player.y);
    expect(r).toEqual({ path: [], cost: 0 });
  });

  it('bestMove returns a walkable adjacent tile', () => {
    const s = generate(11);
    const m = bestMove(s);
    expect(m).not.toBeNull();
    const t = tileAt(s, m!.x, m!.y)!;
    expect(t.type).not.toBe('wall');
    expect(Math.abs(m!.x - s.player.x) + Math.abs(m!.y - s.player.y)).toBe(1);
  });

  it('is deterministic for the same seed', () => {
    const a = generate(99);
    const b = generate(99);
    expect(pathToExit(a)!.path).toEqual(pathToExit(b)!.path);
  });
});
