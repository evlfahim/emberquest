import { describe, it, expect } from 'vitest';
import { generate, tileAt } from './generate';

describe('seeded dungeon generation', () => {
  it('is deterministic for the same seed', () => {
    const a = generate(123);
    const b = generate(123);
    expect(a.tiles).toEqual(b.tiles);
    expect(a.embers).toEqual(b.embers);
    expect(a.player).toEqual(b.player);
  });

  it('differs across seeds', () => {
    const a = generate(1);
    const b = generate(2);
    expect(a.tiles.map(t => t.type).join('')).not.toBe(b.tiles.map(t => t.type).join(''));
  });

  it('produces a full grid with border walls', () => {
    const s = generate(7);
    expect(s.tiles).toHaveLength(s.width * s.height);
    for (let x = 0; x < s.width; x++) {
      expect(tileAt(s, x, 0)!.type).toBe('wall');
      expect(tileAt(s, x, s.height - 1)!.type).toBe('wall');
    }
  });

  it('has exactly one start and one exit, with player on start', () => {
    const s = generate(99);
    const starts = s.tiles.filter(t => t.type === 'start');
    const exits = s.tiles.filter(t => t.type === 'exit');
    expect(starts).toHaveLength(1);
    expect(exits).toHaveLength(1);
    expect(s.player.x).toBe(starts[0].x);
    expect(s.player.y).toBe(starts[0].y);
  });

  it('places embers on non-wall tiles', () => {
    const s = generate(5);
    expect(s.embers.length).toBeGreaterThan(0);
    for (const e of s.embers) {
      const t = tileAt(s, e.x, e.y)!;
      expect(t.type).not.toBe('wall');
    }
  });
});
