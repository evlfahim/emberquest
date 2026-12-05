export const TILE_TYPES = ['floor', 'wall', 'hot', 'exit', 'start'] as const;
export type TileType = (typeof TILE_TYPES)[number];

export const GAME_STATUSES = ['playing', 'won', 'lost'] as const;
export type GameStatus = (typeof GAME_STATUSES)[number];

export interface Tile {
  x: number;
  y: number;
  type: TileType;
  heat: number;
}

export interface Ember {
  id: number;
  x: number;
  y: number;
  intensity: number;
}

export interface Player {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
}

export interface GameState {
  seed: number;
  turn: number;
  width: number;
  height: number;
  tiles: Tile[];
  embers: Ember[];
  player: Player;
  status: GameStatus;
}
