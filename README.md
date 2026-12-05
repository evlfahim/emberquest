# EmberQuest

A seeded browser roguelike where every ember ignites and heats the map — forcing you to reroute, gamble, and rethink the shortest path.

![EmberQuest desktop](docs/screenshots/desktop.png)

![EmberQuest mobile](docs/screenshots/mobile.png)

## Why EmberQuest?

| | Generic turn-based roguelike | Pure dungeon crawler | EmberQuest |
| --- | --- | --- | --- |
| Obstacles | Static | Static | **Dynamic heat spreads every turn** |
| Readability | Fog/walls only | Fog/walls only | **Heat map overlay + danger tinting** |
| Risk/reward | Loot placement | Loot placement | **Hot zones hold better loot but cost HP/heat** |
| Stack | Heavy engines | Heavy engines | **Dependency-free core, runs in the browser** |

## Features

- Procedural dungeon generation, deterministic from a seed
- Ember ignition system that spreads heat to adjacent tiles and decays over time
- Heat-aware pathfinding with rerouting prompts
- Risk/reward heat-risk rooms: hotter zones, better loot, higher cost
- Turn-based combat with heat-driven damage and stamina
- Boss guarding the exit; loot and run loop
- Save/load and replay-from-seed
- Accessibility: keyboard-only play, colorblind-safe heat palette, reduced-motion mode

## Install and run

Requires Node.js (Vite 8 / Vitest 5). No runtime dependencies.

```bash
npm install
npm run dev      # start the dev server
npm run build    # type-check + production build into dist/
npm run preview  # preview the production build
```

Open the printed URL (or `http://localhost:5173`). Use `?seed=1234` in the URL to pick a seed.

## Controls

| Key | Action |
| --- | --- |
| Arrow keys / WASD | Move |
| Space / Enter / X | Wait (let heat spread) |
| R | Re-seed a new run |

Keyboard-only play is supported. A rerouting prompt appears when the heat-aware suggested path diverges from your last move.

## Tests

```bash
npm test -- --run
```

The suite covers generation determinism, heat spread/decay, pathfinding, the turn loop, save/load round-trip, replay, and UI smoke rendering.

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

## Packaging `src/core` as a plugin

`src/core` is pure TypeScript with no DOM/canvas imports. It exposes a small public API from `src/core/index.ts`:

```ts
import { init } from './core';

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
