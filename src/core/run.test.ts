import { describe, it, expect } from 'vitest';
import { createRun, runStep, runSnapshot, BOSS_MAX_HP } from './run';
import { pathToExit } from './path';

describe('run loop', () => {
  it('creates a run with boss on exit tile', () => {
    const run = createRun(42);
    expect(run.boss).not.toBeNull();
    const exit = run.state.tiles.find(t => t.type === 'exit')!;
    expect(run.boss!.x).toBe(exit.x);
    expect(run.boss!.y).toBe(exit.y);
    expect(run.boss!.hp).toBe(BOSS_MAX_HP);
    expect(run.state.status).toBe('playing');
  });

  it('is deterministic for the same seed', () => {
    const a = createRun(7);
    const b = createRun(7);
    expect(a.state.tiles.map(t => t.type)).toEqual(b.state.tiles.map(t => t.type));
    expect(a.state.embers).toEqual(b.state.embers);
  });

  it('collects loot on hot tiles and does not double-collect', () => {
    const run = createRun(42);
    // teleport player onto a hot tile
    const hot = run.state.tiles.find(t => t.type === 'hot');
    if (!hot) return;
    run.state.player.x = hot.x; run.state.player.y = hot.y;
    // force a step onto the same tile by moving away and back is complex;
    // instead directly step onto hot tile via a move from adjacent
    const adj = [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy]) => ({x: hot.x+dx, y: hot.y+dy}))
      .find(p => { const t = run.state.tiles[p.y*run.state.width+p.x]; return t && t.type !== 'wall'; });
    if (!adj) return;
    run.state.player.x = adj.x; run.state.player.y = adj.y;
    const dx = hot.x - adj.x, dy = hot.y - adj.y;
    const r1 = runStep(run, dx, dy);
    expect(r1.lootGained.score).toBeGreaterThan(0);
    const score = run.loot.score;
    // stepping back and forth onto the same hot tile shouldn't re-collect
    runStep(run, -dx, -dy);
    runStep(run, dx, dy);
    expect(run.loot.score).toBe(score);
  });

  it('boss blocks exit and is defeated by repeated attacks', () => {
    const run = createRun(42);
    const boss = run.boss!;
    // teleport player adjacent to boss
    const adj = [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy]) => ({x: boss.x+dx, y: boss.y+dy}))
      .find(p => { const t = run.state.tiles[p.y*run.state.width+p.x]; return t && t.type !== 'wall'; });
    expect(adj).toBeDefined();
    run.state.player.x = adj!.x; run.state.player.y = adj!.y;
    const dx = boss.x - adj!.x, dy = boss.y - adj!.y;
    let defeated = false;
    for (let i = 0; i < 12 && !defeated; i++) {
      const r = runStep(run, dx, dy);
      if (r.bossHit) {
        // step back so we can attack again
        run.state.player.x = adj!.x; run.state.player.y = adj!.y;
      }
      defeated = run.bossDefeated;
    }
    expect(run.bossDefeated).toBe(true);
    expect(run.boss!.hp).toBe(0);
    expect(run.loot.score).toBeGreaterThanOrEqual(50);
  });

  it('runSnapshot returns a consistent snapshot', () => {
    const run = createRun(42);
    runStep(run, 1, 0);
    const snap = runSnapshot(run);
    expect(snap.turn).toBe(run.state.turn);
    expect(snap.loot).toEqual(run.loot);
    expect(snap.boss).toEqual(run.boss);
  });

  it('full run to completion is deterministic', () => {
    function play(seed: number) {
      const run = createRun(seed);
      let guard = 0;
      while (run.state.status === 'playing' && guard++ < 500) {
        const path = pathToExit(run.state);
        if (!path || path.path.length === 0) break;
        const next = path.path[0];
        const dx = next.x - run.state.player.x, dy = next.y - run.state.player.y;
        runStep(run, dx, dy);
      }
      return { status: run.state.status, turn: run.state.turn, score: run.loot.score };
    }
    const a = play(42);
    const b = play(42);
    expect(a).toEqual(b);
  });
});
