import { describe, it, expect } from 'vitest';
import { generate, tileAt } from './generate';
import { spreadHeat, decayHeat, advanceHeat, ignite, heatAt, MAX_HEAT } from './heat';

describe('ember ignition and heat spread', () => {
  it('spreads heat to orthogonal neighbors and the ember tile', () => {
    const s = generate(11);
    const e = s.embers[0];
    spreadHeat(s);
    const center = tileAt(s, e.x, e.y)!;
    expect(center.heat).toBeGreaterThan(0);
    let neighborHeat = 0;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const t = tileAt(s, e.x + dx, e.y + dy);
      if (t && t.type !== 'wall') neighborHeat += t.heat;
    }
    expect(neighborHeat).toBeGreaterThan(0);
  });

  it('decays heat by 1 and floors at 0', () => {
    const s = generate(11);
    spreadHeat(s);
    const before = s.tiles.map(t => t.heat);
    decayHeat(s);
    for (let i = 0; i < s.tiles.length; i++) {
      expect(s.tiles[i].heat).toBe(Math.max(0, before[i] - 1));
    }
  });

  it('clamps heat to MAX_HEAT', () => {
    const s = generate(11);
    const e = s.embers[0];
    for (let i = 0; i < 10; i++) spreadHeat(s);
    for (const t of s.tiles) expect(t.heat).toBeLessThanOrEqual(MAX_HEAT);
    expect(tileAt(s, e.x, e.y)!.heat).toBe(MAX_HEAT);
  });

  it('advanceHeat spreads then decays (net heat does not grow unbounded)', () => {
    const s = generate(11);
    const before = s.tiles.reduce((a, t) => a + t.heat, 0);
    advanceHeat(s);
    const after = s.tiles.reduce((a, t) => a + t.heat, 0);
    // spread adds, decay subtracts; total should stay bounded
    expect(after).toBeLessThanOrEqual(before + 20);
  });

  it('ignite adds an ember and heats the tile; rejects walls', () => {
    const s = generate(11);
    const wall = s.tiles.find(t => t.type === 'wall')!;
    expect(ignite(s, wall.x, wall.y)).toBeUndefined();
    const floor = s.tiles.find(t => t.type === 'floor')!;
    const id = ignite(s, floor.x, floor.y, 3);
    expect(id).toBeDefined();
    expect(heatAt(s, floor.x, floor.y)).toBeGreaterThan(0);
    expect(s.embers.some(e => e.id === id)).toBe(true);
  });

  it('heatAt returns 0 for out-of-bounds', () => {
    const s = generate(11);
    expect(heatAt(s, -1, 0)).toBe(0);
    expect(heatAt(s, 999, 999)).toBe(0);
  });
});
