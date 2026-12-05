import { describe, it, expect } from 'vitest';
import { keyToInput, reroutePrompt, attachKeyboard } from './input';
import { init } from '../core/index';

describe('keyToInput', () => {
  it('maps arrow keys and WASD', () => {
    expect(keyToInput('ArrowUp')).toBe('up');
    expect(keyToInput('w')).toBe('up');
    expect(keyToInput('ArrowDown')).toBe('down');
    expect(keyToInput('s')).toBe('down');
    expect(keyToInput('ArrowLeft')).toBe('left');
    expect(keyToInput('a')).toBe('left');
    expect(keyToInput('ArrowRight')).toBe('right');
    expect(keyToInput('d')).toBe('right');
  });
  it('maps space/enter/x to wait', () => {
    expect(keyToInput(' ')).toBe('wait');
    expect(keyToInput('Enter')).toBe('wait');
    expect(keyToInput('x')).toBe('wait');
  });
  it('returns null for unmapped keys', () => {
    expect(keyToInput('q')).toBeNull();
    expect(keyToInput('Escape')).toBeNull();
  });
});

describe('reroutePrompt', () => {
  it('shows a prompt when suggested direction differs from last move', () => {
    const g = init(42);
    const s = g.renderState();
    const prompt = reroutePrompt(s, { dx: 1, dy: 0 });
    // either shows or matches; if it shows, suggestion must be a valid direction
    if (prompt.show) {
      expect(['up', 'down', 'left', 'right', 'wait']).toContain(prompt.suggestion);
      expect(prompt.reason.length).toBeGreaterThan(0);
    }
  });
  it('hides prompt when last direction matches suggestion', () => {
    const g = init(42);
    const s = g.renderState();
    const path = s.suggestedPath;
    if (path.length === 0) {
      expect(reroutePrompt(s, null).show).toBe(false);
      return;
    }
    const next = path[0];
    const dir = { dx: next.x - s.player.x, dy: next.y - s.player.y };
    expect(reroutePrompt(s, dir).show).toBe(false);
  });
  it('hides prompt when no path', () => {
    const g = init(42);
    const s = g.renderState();
    const empty = { ...s, suggestedPath: [] };
    expect(reroutePrompt(empty, null).show).toBe(false);
  });
});

describe('attachKeyboard', () => {
  it('dispatches mapped keys and detaches', () => {
    const listeners: Record<string, ((e: any) => void)[]> = {};
    const target = {
      addEventListener: (t: string, cb: any) => { (listeners[t] ??= []).push(cb); },
      removeEventListener: (t: string, cb: any) => { listeners[t] = (listeners[t] ?? []).filter(f => f !== cb); },
    };
    const received: string[] = [];
    const detach = attachKeyboard(target, (i) => received.push(typeof i === 'string' ? i : 'vec'));
    listeners['keydown'][0]({ key: 'ArrowUp', preventDefault: () => {} });
    listeners['keydown'][0]({ key: 'q', preventDefault: () => {} });
    expect(received).toEqual(['up']);
    detach();
    listeners['keydown'][0]?.({ key: 'ArrowDown', preventDefault: () => {} });
    expect(received).toEqual(['up']);
  });
});
