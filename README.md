# EmberQuest

A seeded browser roguelike where every ember ignites and heats the map, forcing the player to reroute, gamble, and rethink the shortest path.

## Quick start

```bash
npm install
npm run dev      # start the dev server
npm test         # run the Vitest suite (watch mode)
npm test -- --run  # run tests once
npm run build    # type-check + production build into dist/
npm run preview  # preview the production build
```

Requires Node.js (Vite 8 / Vitest 5). No paid services, no runtime dependencies.

## How to play

- Explore a procedurally generated dungeon (deterministic from the seed).
- Embers ignite and spread heat to adjacent tiles; heat decays over time.
- Hot tiles are dangerous (heat damage) but hold better loot — a risk/reward trade-off.
- Reach the exit to win; a boss guards the exit tile.
- Heat-aware pathfinding suggests a safe route; follow it or gamble.

### Controls

| Key | Action |
| --- | --- |
| Arrow keys / WASD | Move |
| Space / Enter / X | Wait (let heat spread) |

Keyboard-only play is supported. A rerouting prompt appears when the heat-aware suggested path diverges from your last move.

### Accessibility

- Keyboard-only play (no mouse required).
- Colorblind-safe heat palette (luminance-distinct) with an optional hatch overlay.
- Reduced-motion mode: stable ember rendering and a HUD label, honoring `prefers-reduced-motion`.

## Project layout

```
src/core/    Pure TypeScript game logic (no DOM/canvas imports)
  types.ts     GameState, Tile, Ember, Player, GameStatus
  generate.ts  Seeded dungeon generation
  heat.ts      Ember ignition and heat spread/decay
  path.ts      Heat-aware pathfinding
  turn.ts      Turn loop and combat resolution
  run.ts       Run loop: loot, boss, heat-risk rooms
  save.ts      Save/load and replay-from-seed
  index.ts     Public API: init / step / renderState / dispose
src/ui/      Canvas renderer and keyboard input (imports core via a small adapter)
```

## Testing

```bash
npm test -- --run
```

The suite covers generation determinism, heat spread/decay, pathfinding, the turn loop, save/load round-trip, replay, and UI smoke rendering.

## Packaging `src/core` as a plugin

`src/core` is pure TypeScript with no DOM/canvas imports. It exposes a small public API from `src/core/index.ts`:

```ts
import { init, saveGame, loadGame, replay, replayRun } from './core';

const handle = init(seed);          // GameHandle (state generated from seed)
handle.step('up');                  // or { dx, dy }; -> TurnResult
const state = handle.renderState(); // RenderState (heatGrid, suggestedPath, ...)
handle.dispose();                   // release the handle
```

`handle.init(newSeed)` is available to re-initialize the same handle with a fresh seed (it returns the new `RenderState`); it is not needed for the normal flow.

To wrap as a plugin:

1. Export `init(seed)`, `step(input)`, `renderState()`, and `dispose()` from `src/core` (already done in `src/core/index.ts`).
2. Ship a thin browser/Node adapter that maps host input (keyboard, gamepad, network) to `step()` and renders `renderState()` (the Canvas UI in `src/ui/` is one such adapter).
3. Keep the core dependency-free; the adapter owns all DOM/canvas concerns.

Save/load and replay are deterministic: `saveGame(state, run?)` / `loadGame(data)` round-trip through JSON, and `replay(seed, inputs)` / `replayRun(seed, inputs)` re-derive the same state from a seed and input list.
