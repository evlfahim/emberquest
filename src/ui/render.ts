import type { RenderState } from '../core/index';

/** Minimal canvas-like context so the renderer can run in Node tests with a stub. */
export interface CanvasRenderContext {
  fillStyle: string;
  font: string;
  textAlign: string;
  clearRect(x: number, y: number, w: number, h: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  fillText(text: string, x: number, y: number): void;
}

export interface RenderOptions {
  tileSize?: number;
  showHeatOverlay?: boolean;
  reducedMotion?: boolean;
}

/** Colorblind-safe heat palette (luminance ramp, blue -> yellow). */
export const HEAT_PALETTE = [
  '#14141f', // 0
  '#1f3a5f', // 1
  '#2f6f7e', // 2
  '#c98a3d', // 3
  '#e05a2b', // 4
  '#f5e08a', // 5
];

const WALL = '#3a3a4a';
const FLOOR = '#23232f';
const EXIT = '#4caf7d';
const PLAYER = '#f2f2f2';
const EMBER = '#ff7a2f';
const PATH = '#7fd4ff';

export function heatColor(heat: number): string {
  const h = Math.max(0, Math.min(HEAT_PALETTE.length - 1, Math.round(heat)));
  return HEAT_PALETTE[h];
}

export function render(ctx: CanvasRenderContext, state: RenderState, opts: RenderOptions = {}): void {
  const tile = opts.tileSize ?? Math.max(8, Math.floor(Math.min(640 / state.width, 480 / state.height)));
  const w = state.width * tile;
  const h = state.height * tile;
  ctx.clearRect(0, 0, w, h);

  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      const heat = state.heatGrid[y]?.[x] ?? 0;
      const isExit = state.exit?.x === x && state.exit?.y === y;
      const isPlayer = state.player.x === x && state.player.y === y;
      const isEmber = state.embers.some(e => e.x === x && e.y === y);
      const isPath = state.suggestedPath.some(p => p.x === x && p.y === y);

      // base tile
      const type = state.tileTypes?.[y]?.[x] ?? 'floor';
      ctx.fillStyle = type === 'wall' ? WALL : FLOOR;
      ctx.fillRect(x * tile, y * tile, tile, tile);

      // heat overlay
      if (opts.showHeatOverlay !== false && heat > 0) {
        ctx.fillStyle = heatColor(heat);
        ctx.fillRect(x * tile, y * tile, tile, tile);
      }

      // suggested path marker
      if (isPath && !isPlayer) {
        ctx.fillStyle = PATH;
        const m = Math.max(2, Math.floor(tile * 0.18));
        ctx.fillRect(x * tile + tile / 2 - m / 2, y * tile + tile / 2 - m / 2, m, m);
      }

      if (isExit) {
        ctx.fillStyle = EXIT;
        ctx.fillRect(x * tile + 2, y * tile + 2, tile - 4, tile - 4);
      }
      if (isEmber) {
        ctx.fillStyle = EMBER;
        const r = Math.max(2, Math.floor(tile * 0.3));
        ctx.fillRect(x * tile + tile / 2 - r / 2, y * tile + tile / 2 - r / 2, r, r);
      }
      if (isPlayer) {
        ctx.fillStyle = PLAYER;
        const r = Math.max(3, Math.floor(tile * 0.45));
        ctx.fillRect(x * tile + tile / 2 - r / 2, y * tile + tile / 2 - r / 2, r, r);
      }
    }
  }

  // HUD text
  ctx.fillStyle = '#e8e8e8';
  ctx.font = '12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    `HP ${state.player.hp}/${state.player.maxHp}  Stamina ${state.player.stamina}/${state.player.maxStamina}  Turn ${state.turn}  ${state.status}`,
    4,
    h + 14
  );
}

/** Convenience: render into a real <canvas> element's 2D context. */
export function renderToCanvas(canvas: HTMLCanvasElement, state: RenderState, opts: RenderOptions = {}): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  const tile = opts.tileSize ?? Math.max(8, Math.floor(Math.min(640 / state.width, 480 / state.height)));
  canvas.width = state.width * tile;
  canvas.height = state.height * tile + 24;
  render(ctx as unknown as CanvasRenderContext, state, { ...opts, tileSize: tile });
}

export { WALL };
