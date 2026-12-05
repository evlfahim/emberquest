import { describe, it, expect } from 'vitest';
import { generate } from './generate';
import { step } from './turn';
import { createRun, runStep } from './run';
import { saveGame, loadGame, saveToString, loadFromString, replay, replayRun } from './save';

describe('save/load', () => {
  it('round-trips a GameState through JSON', () => {
    const s = generate(42);
    step(s, 1, 0);
    const json = saveToString(s);
    const loaded = loadFromString(json);
    expect(loaded).toEqual(s);
  });

  it('round-trips a run with loot and boss', () => {
    const run = createRun(7);
    runStep(run, 1, 0);
    const data = saveGame(run.state, run);
    expect(data.run?.loot).toEqual(run.loot);
    expect(data.run?.boss).toEqual(run.boss);
    const loaded = loadGame(data);
    expect(loaded).toEqual(run.state);
  });

  it('rejects invalid save data', () => {
    expect(() => loadGame({ version: 2, seed: 1, state: generate(1) } as any)).toThrow();
    expect(() => loadGame({ version: 1, seed: 99, state: generate(1) })).toThrow();
  });

  it('replays a seed deterministically', () => {
    const inputs = ['right', 'down', 'right', 'up', 'wait'] as const;
    const a = replay(123, [...inputs]);
    const b = replay(123, [...inputs]);
    expect(a).toEqual(b);
    expect(a.turn).toBeGreaterThan(0);
  });

  it('replays a run deterministically', () => {
    const inputs = ['right', 'down', 'right', 'up'] as const;
    const a = replayRun(99, [...inputs]);
    const b = replayRun(99, [...inputs]);
    expect(a.state).toEqual(b.state);
    expect(a.loot).toEqual(b.loot);
    expect(a.boss).toEqual(b.boss);
  });

  it('replay matches live stepping', () => {
    const s = generate(5);
    const inputs = ['right', 'down', 'left', 'down'] as const;
    for (const i of [...inputs] as string[]) step(s, i === 'right' ? 1 : i === 'left' ? -1 : 0, i === 'down' ? 1 : i === 'up' ? -1 : 0);
    const replayed = replay(5, [...inputs]);
    expect(replayed.player).toEqual(s.player);
    expect(replayed.turn).toBe(s.turn);
  });
});
