import { describe, it, expect } from 'vitest';
import { generate } from './generate';
import { step } from './turn';
import { tileAt } from './generate';

describe('turn loop', () => {
  it('is deterministic for the same seed and input sequence', () => {
    const a = generate(42);
    const b = generate(42);
    const seq = [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 0, dy: 0 }];
    for (const s of seq) { step(a, s.dx, s.dy); step(b, s.dx, s.dy); }
    expect(a.turn).toBe(b.turn);
    expect(a.player.hp).toBe(b.player.hp);
    expect(a.player.stamina).toBe(b.player.stamina);
    expect(a.player.x).toBe(b.player.x);
    expect(a.player.y).toBe(b.player.y);
    expect(a.status).toBe(b.status);
  });

  it('moves the player and decrements stamina', () => {
    const s = generate(7);
    const p = s.player;
    // find a walkable direction
    const dirs = [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }];
    const d = dirs.find(d => {
      const t = tileAt(s, p.x + d.dx, p.y + d.dy);
      return t && t.type !== 'wall';
    })!;
    const before = p.stamina;
    const r = step(s, d.dx, d.dy);
    expect(r.moved).toBe(true);
    expect(s.player.stamina).toBe(before - 1);
    expect(s.turn).toBe(1);
  });

  it('rejects movement into a wall without advancing the turn', () => {
    const s = generate(7);
    // find a direction that is a wall
    const dirs = [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }];
    const d = dirs.find(d => {
      const t = tileAt(s, s.player.x + d.dx, s.player.y + d.dy);
      return !t || t.type === 'wall';
    });
    if (!d) return; // no wall adjacent; skip
    const r = step(s, d.dx, d.dy);
    expect(r.moved).toBe(false);
    expect(r.reason).toBe('wall');
    expect(s.turn).toBe(0);
  });

  it('waits in place and regenerates stamina', () => {
    const s = generate(7);
    s.player.stamina = 5;
    const r = step(s, 0, 0);
    expect(r.moved).toBe(false);
    expect(r.reason).toBe('wait');
    expect(s.player.stamina).toBe(6);
    expect(s.turn).toBe(1);
  });

  it('applies heat damage on hot tiles', () => {
    const s = generate(7);
    // force a hot tile under player
    const t = tileAt(s, s.player.x, s.player.y)!;
    t.heat = 4;
    const hpBefore = s.player.hp;
    step(s, 0, 0);
    expect(s.player.hp).toBeLessThan(hpBefore);
  });

  it('ends the game when hp reaches 0', () => {
    const s = generate(7);
    s.player.hp = 1;
    const t = tileAt(s, s.player.x, s.player.y)!;
    t.heat = 5;
    step(s, 0, 0);
    expect(s.status).toBe('lost');
  });

  it('wins when the player reaches the exit', () => {
    const s = generate(7);
    const exit = s.tiles.find(t => t.type === 'exit')!;
    // teleport player next to exit
    const dirs = [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }];
    const d = dirs.find(d => {
      const t = tileAt(s, exit.x + d.dx, exit.y + d.dy);
      return t && t.type !== 'wall';
    })!;
    s.player.x = exit.x + d.dx; s.player.y = exit.y + d.dy;
    const r = step(s, -d.dx, -d.dy);
    expect(r.reason).toBe('won');
    expect(s.status).toBe('won');
  });

  it('is a no-op once the game is over', () => {
    const s = generate(7);
    s.status = 'won';
    const r = step(s, 1, 0);
    expect(r.reason).toBe('won');
    expect(s.turn).toBe(0);
  });
});
