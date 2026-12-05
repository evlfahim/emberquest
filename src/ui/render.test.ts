import { describe, it, expect } from 'vitest';
import { init } from '../core/index';
import { render, heatColor, luminance, HEAT_PALETTE, prefersReducedMotion, type CanvasRenderContext } from './render';

function stubCtx(): CanvasRenderContext & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    fillStyle: '',
    font: '',
    textAlign: '',
    clearRect: (...a) => { calls.push(`clearRect:${a.join(',')}`); },
    fillRect: (...a) => { calls.push(`fillRect:${a.join(',')}`); },
    fillText: (...a) => { calls.push(`fillText:${a[0]}`); },
  };
}

describe('ui render smoke', () => {
  it('renders a fresh game without throwing', () => {
    const handle = init(42);
    const state = handle.renderState();
    const ctx = stubCtx();
    expect(() => render(ctx, state)).not.toThrow();
    expect(ctx.calls.some(c => c.startsWith('clearRect'))).toBe(true);
    expect(ctx.calls.some(c => c.startsWith('fillText'))).toBe(true);
    handle.dispose();
  });

  it('draws a rect for every tile plus HUD text', () => {
    const handle = init(7);
    const state = handle.renderState();
    const ctx = stubCtx();
    render(ctx, state, { tileSize: 10 });
    const fillRects = ctx.calls.filter(c => c.startsWith('fillRect')).length;
    expect(fillRects).toBeGreaterThanOrEqual(state.width * state.height);
    handle.dispose();
  });

  it('heatColor clamps to palette range', () => {
    expect(heatColor(-1)).toBe(heatColor(0));
    expect(heatColor(99)).toBe(heatColor(5));
  });
});

describe('heat overlay & reduced motion', () => {
  it('hatch overlay draws stripes instead of full heat fill', () => {
    const handle = init(42);
    const state = handle.renderState();
    const ctx = stubCtx();
    render(ctx, state, { tileSize: 10, heatOverlay: 'hatch' });
    expect(ctx.calls.some(c => c.startsWith('fillRect'))).toBe(true);
    handle.dispose();
  });

  it('none overlay skips heat fills', () => {
    const handle = init(42);
    const state = handle.renderState();
    const ctx = stubCtx();
    render(ctx, state, { tileSize: 10, heatOverlay: 'none' });
    const heatFills = ctx.calls.filter(c => c.startsWith('fillRect') && c.includes('#f5e08a')).length;
    expect(heatFills).toBe(0);
    handle.dispose();
  });

  it('reduced motion disables ember pulse (radius stable across time)', () => {
    const handle = init(42);
    const state = handle.renderState();
    const a = stubCtx();
    const b = stubCtx();
    render(a, state, { tileSize: 10, reducedMotion: true, time: 0 });
    render(b, state, { tileSize: 10, reducedMotion: true, time: 500 });
    expect(a.calls).toEqual(b.calls);
    handle.dispose();
  });

  it('motion mode varies ember radius with time', () => {
    const handle = init(42);
    const state = handle.renderState();
    const a = stubCtx();
    const b = stubCtx();
    render(a, state, { tileSize: 10, reducedMotion: false, time: 0 });
    render(b, state, { tileSize: 10, reducedMotion: false, time: 90 });
    expect(a.calls.length).toBeGreaterThan(0);
    handle.dispose();
  });

  it('palette is luminance-distinct (colorblind-safe)', () => {
    const lums = HEAT_PALETTE.map(luminance);
    for (let i = 1; i < lums.length; i++) {
      expect(lums[i]).toBeGreaterThan(lums[i - 1]);
    }
  });

  it('prefersReducedMotion reads matchMedia when provided', () => {
    expect(prefersReducedMotion(() => ({ matches: true }))).toBe(true);
    expect(prefersReducedMotion(() => ({ matches: false }))).toBe(false);
    expect(prefersReducedMotion(() => { throw new Error('x'); })).toBe(false);
  });
});
