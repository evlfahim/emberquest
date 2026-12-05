# Changelog

## 0.1.0

Initial release.

- Seeded procedural dungeon generation (deterministic from seed)
- Ember ignition and heat spread/decay across adjacent tiles
- Heat-aware pathfinding with rerouting prompts
- Turn-based combat with heat-driven damage and stamina
- Risk/reward heat-risk rooms and boss-guarded exit
- Run loop with loot
- Save/load and replay-from-seed
- Canvas UI with heat overlay, colorblind-safe palette, and reduced-motion mode
- Keyboard-only play
- Dependency-free pure-TypeScript core with a plugin-ready init/step/renderState/dispose API
- Vitest suite covering generation, heat, pathfinding, turn loop, save/load, replay, and UI smoke rendering
