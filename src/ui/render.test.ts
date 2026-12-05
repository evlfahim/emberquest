import { describe, it, expect } from 'vitest';
import { init } from '../core/index';
import { render, heatColor, type CanvasRenderContext } from './render';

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
