import { describe, it, expect } from 'vitest';
import { init } from './index';

describe('core public API', () => {
  it('init returns a render state with player on start', () => {
    const g = init(42);
    const r = g.renderState();
    expect(r.seed).toBe(42);
    expect(r.status).toBe('playing');
    expect(r.player.hp).toBeGreaterThan(0);
    expect(r.heatGrid.length).toBe(r.height);
    expect(r.heatGrid[0].length).toBe(r.width);
    g.dispose();
  });

  it('step moves the player and advances turn', () => {
    const g = init(7);
    const before = g.renderState().turn;
    const res = g.step('right');
    expect(g.renderState().turn).toBe(before + (res.moved || res.reason === 'wait' ? 1 : 0));
    g.dispose();
  });

  it('step accepts vector input', () => {
    const g = init(7);
    const res = g.step({ dx: 0, dy: 0 });
    expect(res).toBeDefined();
    g.dispose();
  });

  it('init(seed) re-initializes with a new seed', () => {
    const g = init(1);
    const r = g.init(99);
    expect(r.seed).toBe(99);
    expect(r.turn).toBe(0);
    g.dispose();
  });

  it('renderState is deterministic for the same seed', () => {
    const a = init(123).renderState();
    const b = init(123).renderState();
    expect(a).toEqual(b);
  });

  it('dispose makes step/renderState throw', () => {
    const g = init(5);
    g.dispose();
    expect(() => g.step('up')).toThrow();
    expect(() => g.renderState()).toThrow();
  });

  it('unknown string input throws', () => {
    const g = init(5);
    expect(() => g.step('sideways' as never)).toThrow();
    g.dispose();
  });
});
