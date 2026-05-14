# Implementation Plan: Flappy Kiro

## Overview

Implement a self-contained browser game using vanilla HTML/CSS/JS ES modules with no build step. Each module is created in isolation, wired together in `main.js`, and validated with unit tests and property-based tests (fast-check via CDN). Tasks follow the module dependency order: config → leaf modules → main loop.

## Tasks

- [x] 1. Create `index.html` and `config.js` — project scaffold
  - Create `index.html` with a `<canvas id="game">` element, viewport meta tag, CSS to center and scale the canvas, and `<script type="module" src="main.js">` entry point
  - Create `config.js` exporting a frozen `CONFIG` object with all constants defined in the design (canvas size, physics, pipe geometry, difficulty thresholds, colors, font, localStorage key, cloud layers, CRT settings)
  - No magic numbers may appear in any other module
  - _Requirements: 1.1, 9.1, 9.2, 11.2_

- [x] 2. Implement `state.js` — finite state machine
  - [x] 2.1 Implement `GameState` frozen enum and `createStateMachine()` factory
    - Export `GameState` with `START`, `PLAYING`, `GAME_OVER` values
    - Implement `current` getter, `transition(next)`, and `is(s)` methods
    - _Requirements: 1.3, 7.1, 7.4_

  - [x] 2.2 Write unit tests for state machine transitions
    - Test all valid transitions: START→PLAYING, PLAYING→GAME_OVER, GAME_OVER→START
    - Test that `is()` returns correct boolean for each state
    - _Requirements: 1.3, 7.4_

- [x] 3. Implement `assets.js` — parallel asset loader
  - [x] 3.1 Implement `loadAssets()` using `Promise.all` over `Image.onload` and `Audio.canplaythrough` promises
    - Resolve with `{ ghostyImg, jumpSound, gameOverSound }`
    - Reject with a descriptive `Error` if any asset fails to load
    - _Requirements: 1.4, 1.5_

  - [x] 3.2 Write unit tests for asset load error path
    - Simulate a failed image load and assert the promise rejects with a descriptive message
    - _Requirements: 1.5_

- [x] 4. Implement `physics.js` — Ghosty physics
  - [x] 4.1 Implement `createGhosty`, `applyGravity`, `flap`, `getRotationDeg`, and `getHitbox`
    - `applyGravity`: `vy += CONFIG.GRAVITY`, clamp to `CONFIG.TERMINAL_VELOCITY`, then `y += vy`
    - `flap`: set `vy = CONFIG.FLAP_VELOCITY` unconditionally
    - `getRotationDeg`: linear interpolation from `[FLAP_VELOCITY, TERMINAL_VELOCITY]` to `[MAX_TILT_UP_DEG, MAX_TILT_DOWN_DEG]`, clamped
    - `getHitbox`: return AABB inset by 4 px on all sides
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [x] 4.2 Write property test for Property 1: Gravity and Terminal Velocity Invariant
    - **Property 1: Gravity and Terminal Velocity Invariant**
    - **Validates: Requirements 3.1, 3.4**
    - For arbitrary initial `vy` and tick count `n`, after `n` `applyGravity` calls `ghosty.vy ≤ CONFIG.TERMINAL_VELOCITY` and each step is non-decreasing

  - [x] 4.3 Write property test for Property 2: Flap Overrides Velocity
    - **Property 2: Flap Overrides Velocity**
    - **Validates: Requirements 3.2**
    - For any initial `vy`, after `flap(ghosty)` the velocity must equal exactly `CONFIG.FLAP_VELOCITY`

  - [x] 4.4 Write property test for Property 3: Sprite Rotation is Monotone with Velocity
    - **Property 3: Sprite Rotation is Monotone with Velocity**
    - **Validates: Requirements 3.3**
    - For any `v1 < v2`, `getRotationDeg(v1) ≤ getRotationDeg(v2)`; output clamped within `[MAX_TILT_UP_DEG, MAX_TILT_DOWN_DEG]`

- [x] 5. Implement `pipes.js` — pipe pool
  - [x] 5.1 Implement `createPipePool`, `spawnPipe`, `updatePipes`, and `getPipeHitboxes`
    - `spawnPipe`: randomise `gapTopY` uniformly in `[GAP_MIN_Y, GAP_MAX_Y]`
    - `updatePipes`: advance scroll accumulator, spawn when threshold reached, move all pipes left by `currentSpeed`, cull fully off-screen pipes, return newly-scored pipes
    - `getPipeHitboxes`: return `[topAABB, bottomAABB]` derived from `gapTopY` and `GAP_HEIGHT`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 5.2 Write property test for Property 5: Pipe Gap Bounds Invariant
    - **Property 5: Pipe Gap Bounds Invariant**
    - **Validates: Requirements 4.2, 4.5**
    - For any generated pipe, `GAP_MIN_Y ≤ gapTopY ≤ GAP_MAX_Y` and gap height equals exactly `CONFIG.GAP_HEIGHT`

  - [x] 5.3 Write property test for Property 6: Pipe Scroll and Culling Invariant
    - **Property 6: Pipe Scroll and Culling Invariant**
    - **Validates: Requirements 4.3, 4.4**
    - After `updatePipes`, every retained pipe has `pipe.x + CONFIG.PIPE_WIDTH > 0` and each pipe's x decreased by exactly `currentSpeed`

- [x] 6. Implement `scoring.js` — score tracker and localStorage persistence
  - [x] 6.1 Implement `createScoreTracker` with `score`, `highScore`, `increment()`, `finalise()`, and `reset()`
    - Load `highScore` from `localStorage[CONFIG.LOCALSTORAGE_KEY]` on creation; wrap in try/catch for unavailable storage
    - `finalise()`: write to localStorage only when `score > highScore`; wrap in try/catch
    - `reset()`: set `score = 0`, leave `highScore` unchanged
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [x] 6.2 Write property test for Property 8: Score Increments Exactly Once Per Pipe Passed
    - **Property 8: Score Increments Exactly Once Per Pipe Passed**
    - **Validates: Requirements 6.1**
    - For `n` calls to `increment()`, `score.score === n`; calling `increment()` on an already-scored pipe (via `scored` flag) does not double-count

  - [x] 6.3 Write property test for Property 9: High Score Persistence Round-Trip
    - **Property 9: High Score Persistence Round-Trip**
    - **Validates: Requirements 6.3, 6.4**
    - For any session score `s > storedHighScore`, `finalise()` writes `s` to localStorage and a new `createScoreTracker()` reads back `highScore === s`; for `s ≤ storedHighScore`, localStorage is unchanged

- [x] 7. Implement `audio.js` — sound manager
  - [x] 7.1 Implement `createAudioManager(jumpSound, gameOverSound)` returning `{ playJump, playGameOver }`
    - Each `play*` method resets `currentTime = 0` before calling `.play()`
    - Wrap `.play()` in `.catch(() => {})` to silently handle autoplay policy rejections
    - _Requirements: 8.1, 8.3_

- [x] 8. Implement `input.js` — input normalisation
  - [x] 8.1 Implement `attachInputListeners(canvas, onFlap)` returning a cleanup function
    - Listen for `keydown` (Space) and `pointerdown` (canvas)
    - Enforce one-flap-per-frame via a boolean flag reset at the start of each `requestAnimationFrame` callback (flag managed by caller in `main.js`)
    - Return a function that removes all attached listeners
    - _Requirements: 2.1, 2.2, 2.4_

  - [x] 8.2 Write property test for Property 4: One Flap Per Frame
    - **Property 4: One Flap Per Frame**
    - **Validates: Requirements 2.4**
    - For any `n ≥ 1` flap inputs within a single frame during PLAYING state, `ghosty.vy === CONFIG.FLAP_VELOCITY` and the jump sound is triggered exactly once

- [x] 9. Implement `renderer.js` — all canvas draw calls
  - [x] 9.1 Implement all draw functions: `drawBackground`, `drawClouds`, `drawPipes`, `drawGround`, `drawGhosty`, `drawHUD`, `drawStartScreen`, `drawGameOverScreen`, `drawScanlineOverlay`, `drawErrorScreen`
    - Read all constants from `CONFIG`; no game logic in this module
    - `drawGhosty`: apply rotation transform around sprite center using `rotationDeg`
    - `drawScanlineOverlay`: draw horizontal lines every `CONFIG.SCANLINE_SPACING` px at `CONFIG.SCANLINE_ALPHA` opacity
    - `drawStartScreen`: show title "Flappy Kiro", current high score, and input prompt
    - `drawGameOverScreen`: show final score, high score, and restart prompt
    - _Requirements: 1.2, 3.3, 9.1, 9.2, 9.3, 9.6, 9.7_

  - [x] 9.2 Write property test for Property 11: Cloud Layer Ordering Invariant
    - **Property 11: Cloud Layer Ordering Invariant**
    - **Validates: Requirements 9.4, 9.5**
    - For any two cloud layers where A is foreground and B is background: `A.speed > B.speed`, `A.alpha > B.alpha`, and `0 < layer.alpha < 1.0` for all layers

- [x] 10. Implement difficulty formula and responsive scaling utilities in `main.js`
  - [x] 10.1 Implement `computeDifficulty(score)` and `computeScale(viewportW, viewportH)` as module-level helpers
    - `computeDifficulty`: `speed = min(BASE_PIPE_SPEED + floor(s/DIFFICULTY_STEP) × SPEED_INCREMENT, MAX_PIPE_SPEED)`, `interval = max(BASE_SPAWN_INTERVAL − floor(s/DIFFICULTY_STEP) × INTERVAL_DECREMENT, MIN_SPAWN_INTERVAL)`
    - `computeScale`: `Math.min(vw / CANVAS_WIDTH, vh / CANVAS_HEIGHT)`
    - _Requirements: 10.1, 10.2, 10.3, 11.1, 11.3_

  - [x] 10.2 Write property test for Property 10: Difficulty Formula Correctness
    - **Property 10: Difficulty Formula Correctness**
    - **Validates: Requirements 10.1, 10.2, 10.3**
    - For any `s ≥ 0`, `computeDifficulty(s)` returns speed within `[BASE_PIPE_SPEED, MAX_PIPE_SPEED]` and interval within `[MIN_SPAWN_INTERVAL, BASE_SPAWN_INTERVAL]` matching the exact formula

  - [x] 10.3 Write property test for Property 12: Responsive Scale Preserves Aspect Ratio
    - **Property 12: Responsive Scale Preserves Aspect Ratio**
    - **Validates: Requirements 11.1, 11.3**
    - For any `(vw, vh)` with `vw > 0` and `vh > 0`, `s × CANVAS_WIDTH ≤ vw`, `s × CANVAS_HEIGHT ≤ vh`, and `s` is the largest such value

- [x] 11. Checkpoint — wire modules together in `main.js` and verify core loop
  - Implement the full `requestAnimationFrame` game loop in `main.js`:
    - Call `loadAssets()`; on failure call `drawErrorScreen` and halt
    - Initialise all module instances (`createStateMachine`, `createGhosty`, `createPipePool`, `createScoreTracker`, `createAudioManager`, `attachInputListeners`)
    - Implement `handleFlap` callback with per-frame deduplication guard
    - Each tick: apply gravity, `updatePipes`, collision detection (pipe AABB, ground, ceiling), state transitions, scroll offset advancement, render pipeline in painter's-algorithm order
    - Attach `window.resize` listener calling `computeScale` and updating canvas CSS transform
  - _Requirements: 1.3, 1.4, 1.5, 2.3, 5.1, 5.2, 5.3, 5.4, 7.1, 7.2, 11.2, 11.3_
  - Ensure all tests pass, ask the user if questions arise.

- [x] 12. Implement collision detection helper and integrate into game loop
  - [x] 12.1 Implement `aabbOverlap(a, b)` (can live in `physics.js` or a shared utility)
    - Strict AABB test: `a.x < b.x+b.width && a.x+a.width > b.x && a.y < b.y+b.height && a.y+a.height > b.y`
    - _Requirements: 5.4_

  - [x] 12.2 Write property test for Property 7: Comprehensive Collision Detection
    - **Property 7: Comprehensive Collision Detection**
    - **Validates: Requirements 5.1, 5.2, 5.3**
    - For overlapping AABBs `aabbOverlap` returns `true`; for non-overlapping returns `false`; ground collision when `ghosty.y + GHOSTY_HEIGHT ≥ CANVAS_HEIGHT − GROUND_HEIGHT`; ceiling collision when `ghosty.y ≤ 0`

- [x] 13. Implement game-over and restart flow
  - [x] 13.1 Complete `handleFlap` and `resetGame` in `main.js`
    - `resetGame`: set `ghosty.y = CONFIG.GHOSTY_START_Y`, `ghosty.vy = 0`, clear `pipePool.pipes`, call `score.reset()`
    - On GAME_OVER flap: call `resetGame()` then `state.transition(GameState.START)`
    - _Requirements: 7.3, 7.4_

  - [x] 13.2 Write property test for Property 14: Game State Reset on Restart
    - **Property 14: Game State Reset on Restart**
    - **Validates: Requirements 7.4**
    - After a restart flap from GAME_OVER with arbitrary prior state: `score.score === 0`, `ghosty.y === CONFIG.GHOSTY_START_Y`, `ghosty.vy === 0`, `pipePool.pipes.length === 0`

- [x] 14. Implement audio gating and validate sound behaviour
  - [x] 14.1 Confirm `handleFlap` only calls `audio.playJump()` when `state.is(GameState.PLAYING)`
    - Jump sound must not fire on START or GAME_OVER flap inputs
    - Game over sound fires exactly once on collision transition
    - _Requirements: 8.1, 8.2_

  - [x] 14.2 Write property test for Property 13: Jump Sound Gated to PLAYING State
    - **Property 13: Jump Sound Gated to PLAYING State**
    - **Validates: Requirements 8.2**
    - For any flap input in START or GAME_OVER state, `playJump` is not called; only PLAYING state flaps trigger the sound

- [x] 15. Create test harness HTML and wire all property-based tests
  - Create `tests/index.html` that imports fast-check via CDN (`https://cdn.jsdelivr.net/npm/fast-check/+esm`) and imports each test module
  - Create individual test files (e.g., `tests/physics.test.js`, `tests/pipes.test.js`, `tests/scoring.test.js`, `tests/collision.test.js`, `tests/difficulty.test.js`, `tests/input.test.js`, `tests/renderer.test.js`) each using `fc.assert` with `{ numRuns: 100 }`
  - Tag every property test with `// Feature: flappy-kiro, Property N: <property text>`
  - _Requirements: all_

- [x] 16. Final checkpoint — full integration review
  - Verify render order: background → clouds (far then near) → pipes → ground → Ghosty → HUD/overlay → scanlines
  - Verify difficulty ramps correctly at score 10, 20, and at the cap
  - Verify high score persists across a simulated page reload (localStorage round-trip)
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use fast-check via CDN — no build step required
- All 14 correctness properties from the design document are covered by property test sub-tasks
- Checkpoints at tasks 11 and 16 ensure incremental validation before and after full integration
