import { describe, it, expect } from 'vitest';
import { TILE_TYPES, GAME_STATUSES } from './types';
import type { GameState, Tile, Ember } from './types';

describe('core types', () => {
  it('exposes tile types', () => {
    expect(TILE_TYPES).toContain('floor');
    expect(TILE_TYPES).toContain('wall');
    expect(TILE_TYPES).toContain('hot');
  });

  it('exposes game statuses', () => {
    expect(GAME_STATUSES).toContain('playing');
    expect(GAME_STATUSES).toContain('won');
    expect(GAME_STATUSES).toContain('lost');
  });

  it('defines Tile, Ember and GameState shapes', () => {
    const tile: Tile = { x: 1, y: 2, type: 'floor', heat: 0 };
    const ember: Ember = { id: 7, x: 3, y: 4, intensity: 5 };
    const state: GameState = {
      seed: 42, turn: 0, width: 10, height: 10,
      tiles: [tile], embers: [ember],
      player: { x: 1, y: 1, hp: 20, maxHp: 20, stamina: 10, maxStamina: 10 },
      status: 'playing',
    };
    expect(state.tiles).toHaveLength(1);
    expect(state.embers[0].intensity).toBe(5);
    expect(state.player.hp).toBe(20);
  });
});
