# Architecture

## Choices
- **React, TypeScript, Vite:** static output for GitHub Pages, strong typing.
- **Three.js room (`src/ui/three`):** textures, models and portraits are generated in code, with shadows and bloom. Loaded on demand. HTML buttons over each object serve keyboard and screen reader users.
- **SVG fallback (`src/ui/Room.tsx`):** used when WebGL is unavailable or Simple graphics is on.
- **Pure engine:** generation and rules have no DOM dependency, so they can be tested in bulk and reused for multiplayer.

## Folders
    src/engine    rng, types, generator, validator, game rules
    src/content   theme data (Masquerade)
    src/ui        screens, room art, lock mechanisms
    src/storage   versioned saves and preferences
    src/audio     synthesised sound
    tests         engine tests

## State model
- `Scenario` (immutable, derived from seed): story, things, items, recipes, puzzles, decor.
- `GameState` (mutable, saved): wall, inventory, opened, seen clues, hint levels, elapsed time, outcome.
- `reduce(scenario, state, action)` is the only way state changes.

## Procedural generation
A seeded PRNG drives: story variables → suspects → three puzzle modules → rewards → secret key → placement in 12 slots → decor counts. `GENERATOR_VERSION` is stored with saves; bump it when output for a seed would change.

## Data schemas
See `src/engine/types.ts`. A `Thing` is a hotspot with an optional clue, lock, required clues and rewards. A `Puzzle` is a lock plus four hints. Locks are a tagged union.

## Solvability validation
The validator explores from an empty inventory, opening only what reachable clues and items allow, and re-derives each answer from structured `Evidence`. It rejects unreachable items, locks or puzzles, undetermined answers, ambiguous culprits and slot collisions. Failures regenerate from a derived seed.

Limit: theme dependencies are still written inside modules. A generic graph generator is Phase 2 work, as are full narrative templates and externalising the other themes into content packs.

## Multiplayer strategy (Phase 5, not built)
Clients share `seed` and `generatorVersion` and generate identical scenarios; Firebase Realtime Database holds only shared state. Item pickup and lock opening use transactions. Elapsed time derives from a server timestamp. Presence uses `onDisconnect`; the oldest connected player becomes host. Player positions are throttled and separate from puzzle state. Client-side answers are visible to a determined cheater, so competitive modes need server checks or accept that limit.

## Assets and performance
Generated art and synthesised audio mean no asset downloads; the build is about 90 KB gzipped plus about 160 KB for the 3D view. Future GLB models: Draco or Meshopt compression, lazy loading per theme, a low-graphics fallback to these SVG views.

## Known risks
- The scope is very large; each phase should be finished and played before the next.
- 3D first and third person, character animation and six-player sync are the biggest efforts.
- Mobile screens show small counted objects.
- Saves break when the generator version changes.
- Public hosting means all game logic and answers can be inspected.
