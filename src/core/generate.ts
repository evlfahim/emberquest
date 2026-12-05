import type { GameState, Tile, Ember } from './types';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface GenerateOptions {
  width?: number;
  height?: number;
  rooms?: number;
  embers?: number;
}

export function generate(seed: number, opts: GenerateOptions = {}): GameState {
  const width = opts.width ?? 24;
  const height = opts.height ?? 18;
  const roomCount = opts.rooms ?? 6;
  const emberCount = opts.embers ?? 3;
  const rand = mulberry32(seed);

  const tiles: Tile[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const border = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      tiles.push({ x, y, type: border ? 'wall' : 'floor', heat: 0 });
    }
  }
  const idx = (x: number, y: number) => y * width + x;
  const at = (x: number, y: number) => tiles[idx(x, y)];

  // place non-overlapping rooms
  interface Room { x: number; y: number; w: number; h: number; cx: number; cy: number }
  const rooms: Room[] = [];
  let attempts = 0;
  while (rooms.length < roomCount && attempts < 200) {
    attempts++;
    const w = 3 + Math.floor(rand() * 4);
    const h = 3 + Math.floor(rand() * 3);
    const x = 1 + Math.floor(rand() * (width - w - 2));
    const y = 1 + Math.floor(rand() * (height - h - 2));
    const overlap = rooms.some(r => x < r.x + r.w + 1 && x + w + 1 > r.x && y < r.y + r.h + 1 && y + h + 1 > r.y);
    if (overlap) continue;
    rooms.push({ x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) });
  }

  for (const r of rooms) {
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++) at(x, y).type = 'floor';
  }

  // corridors between consecutive room centers (L-shaped)
  for (let i = 1; i < rooms.length; i++) {
    let x = rooms[i - 1].cx, y = rooms[i - 1].cy;
    const tx = rooms[i].cx, ty = rooms[i].cy;
    while (x !== tx) { x += Math.sign(tx - x); if (at(x, y).type === 'wall') at(x, y).type = 'floor'; }
    while (y !== ty) { y += Math.sign(ty - y); if (at(x, y).type === 'wall') at(x, y).type = 'floor'; }
  }

  // start in first room, exit in last room
  const start = rooms[0], exit = rooms[rooms.length - 1];
  at(start.cx, start.cy).type = 'start';
  at(exit.cx, exit.cy).type = 'exit';

  // hot tiles: random floor tiles away from start/exit
  const floorTiles = tiles.filter(t => t.type === 'floor');
  const hotCount = Math.max(1, Math.floor(floorTiles.length * 0.08));
  for (let i = 0; i < hotCount; i++) {
    const t = floorTiles[Math.floor(rand() * floorTiles.length)];
    if (t && t.type === 'floor') { t.type = 'hot'; t.heat = 1; }
  }

  // embers: random floor/hot tiles
  const embers: Ember[] = [];
  const emberSpots = tiles.filter(t => (t.type === 'floor' || t.type === 'hot') && t.type !== 'start' && t.type !== 'exit');
  for (let i = 0; i < emberCount && emberSpots.length > 0; i++) {
    const t = emberSpots[Math.floor(rand() * emberSpots.length)];
    embers.push({ id: i, x: t.x, y: t.y, intensity: 2 + Math.floor(rand() * 3) });
  }

  return {
    seed,
    turn: 0,
    width,
    height,
    tiles,
    embers,
    player: { x: start.cx, y: start.cy, hp: 20, maxHp: 20, stamina: 10, maxStamina: 10 },
    status: 'playing',
  };
}

export function tileAt(state: GameState, x: number, y: number): Tile | undefined {
  if (x < 0 || y < 0 || x >= state.width || y >= state.height) return undefined;
  return state.tiles[y * state.width + x];
}
