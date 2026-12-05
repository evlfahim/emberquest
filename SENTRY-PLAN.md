# EmberQuest

> EmberQuest is a seeded browser roguelike where every ember ignites and heats the map, forcing the player to reroute, gamble, and rethink the shortest path.

Task: EmberQuest: browser roguelike where embers ignite paths and force rerouting; better than generic roguelikes by making heat the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic turn-based roguelikes with static obstacles: heat is dynamic and changes the board every turn
- Pure dungeon crawlers: heat becomes a readable resource that drives movement, risk, and reward
- Heavy engines: runs locally in the browser with a tiny dependency-free core and deterministic seeds

## Features
- Procedural dungeon generation with deterministic seed
- Ember ignition system that spreads heat across adjacent tiles
- Heat-aware pathfinding and player movement with rerouting prompts
- Risk/reward rooms: hot zones hold better loot but cost HP or heat
- Turn-based combat with heat-driven damage and stamina
- Heat map overlay and danger tinting for readability
- Save/load and replay from seed
- Accessibility: keyboard-only play, colorblind-safe heat palette, reduced-motion mode
- Unit tests for generation, heat spread, pathfinding, and turn loop

## Stack
TypeScript + Vite + plain Canvas/DOM UI + Vitest; Node only for build/test, no paid services

## Becoming a plugin
Keep src/core pure TypeScript with no DOM/canvas imports; UI imports core via a small adapter. To wrap as a plugin, export init(seed), step(input), renderState(), and dispose() from src/core, then ship a thin browser/Node adapter that maps host input to step() and renders renderState().

## Steps
- [x] 1. npm create vite@latest emberquest -- --template vanilla-ts && cd emberquest && npm i -D vitest && npm test -- --run
- [x] 2. Add src/core/types.ts and a failing Vitest test for GameState, Tile, and Ember
- [x] 3. Implement seeded dungeon generation in src/core/generate.ts and test deterministic layouts
- [x] 4. Implement ember ignition and heat spread in src/core/heat.ts and test adjacency/decay rules
- [x] 5. Implement heat-aware pathfinding in src/core/path.ts and test hot-tile avoidance
- [x] 6. Implement turn loop and combat resolution in src/core/turn.ts and test deterministic outcomes
- [x] 7. Add src/core/index.ts public API and test init/step/renderState/dispose
- [x] 8. Build Canvas UI in src/ui/render.ts that only reads core state and test a smoke render
- [x] 9. Add keyboard input and rerouting prompts in src/ui/input.ts and test command mapping
- [x] 10. Add run loop, loot, boss, and heat-risk rooms in src/core/run.ts with tests
- [x] 11. Add save/load and replay-from-seed in src/core/save.ts and test round-trip
- [x] 12. Add heat overlay, colorblind palette, and reduced-motion mode in src/ui/render.ts
- [x] 13. Run full test suite and production build: npm test -- --run && npm run build
- [x] 14. Write README.md with how to run locally, how to test, controls, and how to package src/core as a plugin
- [x] 15. Wire src/core and src/ui into src/main.ts so the browser page renders the EmberQuest canvas and routes keyboard input to step().
- [ ] 16. Update index.html title/body and remove or repurpose the unused Vite starter assets (hero/counter) so the page presents the game.
- [ ] 17. Clean up turn.ts damage accounting so reported damage matches applied damage in one place.
- [ ] 18. Fix the README plugin example to show the real init/step/renderState/dispose flow without the redundant handle.init(seed).
