# Design Document — Flappy Kiro

## Overview

Flappy Kiro is a browser-based endless-scroller game rendered entirely on an HTML5 Canvas (480 × 640 px). The player controls Ghosty, a ghost sprite, by tapping or pressing Space to flap upward against constant gravity while navigating an infinite stream of pipe obstacles. The game is self-contained — no server, no build step, no framework — just plain HTML, CSS, and vanilla JavaScript modules loaded directly in the browser.

### Key Design Goals

- **Single-file config**: Every tunable constant (physics, speeds, dimensions, colours, difficulty thresholds) lives in `config.js`. No magic numbers anywhere else.
- **Separation of concerns**: Each subsystem (physics, pipes, rendering, audio, input, scoring) is its own module with a clear interface.
- **Retro aesthetic**: Pixel font, limited palette, parallax clouds, scrolling ground, CRT scanline overlay.
- **Zero dependencies**: No external libraries. Property-based tests use a lightweight in-repo PBT helper.

---

## Architecture

### Module Dependency Graph

```mermaid
graph TD
    config["config.js<br/>(constants)"]
    main["main.js<br/>(entry point / game loop)"]
    state["state.js<br/>(game state machine)"]
    physics["physics.js<br/>(Ghosty physics)"]
    pipes["pipes.js<br/>(pipe pool)"]
    renderer["renderer.js<br/>(canvas drawing)"]
    audio["audio.js<br/>(sound manager)"]
    input["input.js<br/>(keyboard / touch)"]
    scoring["scoring.js<br/>(score + localStorage)"]
    assets["assets.js<br/>(asset loader)"]

    config --> physics
    config --> pipes
    config --> renderer
    config --> scoring
    config --> state
    config --> main

    main --> state
    main --> physics
    main --> pipes
    main --> renderer
    main --> audio
    main --> input
    main --> scoring
    main --> assets

    input --> state
    physics --> state
    pipes --> state
    scoring --> state
```

### File Layout

```
flappy-kiro/
├── index.html
├── config.js          ← ALL tunable constants
├── main.js            ← requestAnimationFrame loop, wires modules together
├── state.js           ← finite state machine (START | PLAYING | GAME_OVER)
├── physics.js         ← Ghosty velocity / position update
├── pipes.js           ← pipe pool: spawn, scroll, cull, score detection
├── renderer.js        ← all canvas draw calls
├── audio.js           ← asset-backed sound manager
├── input.js           ← keyboard + pointer event normalisation
├── scoring.js         ← score counter + localStorage high score
├── assets.js          ← parallel asset loading with error handling
└── assets/
    ├── ghosty.png
    ├── jump.wav
    └── game_over.wav
```

---

## Components and Interfaces

### `config.js` — Centralised Constants (First-Class Design Decision)

All game constants are exported from a single frozen object. No other module may define numeric or string literals that represent tunable parameters.

```js
// config.js
export const CONFIG = Object.freeze({
  // Canvas
  CANVAS_WIDTH:  480,
  CANVAS_HEIGHT: 640,

  // Physics
  GRAVITY:           0.5,   // px/tick² added to vy each tick
  FLAP_VELOCITY:    -9.0,   // px/tick (negative = upward)
  TERMINAL_VELOCITY: 12.0,  // px/tick maximum downward speed

  // Ghosty sprite
  GHOSTY_X:      100,       // fixed horizontal position
  GHOSTY_WIDTH:   40,
  GHOSTY_HEIGHT:  40,
  GHOSTY_START_Y: 280,      // initial y on game start

  // Pipes
  PIPE_WIDTH:          60,
  GAP_HEIGHT:         160,  // vertical gap between top and bottom pipe
  GAP_MIN_Y:           80,  // minimum y of gap top edge
  GAP_MAX_Y:          380,  // maximum y of gap top edge
  BASE_PIPE_SPEED:      3,  // px/tick at score 0
  MAX_PIPE_SPEED:       8,  // px/tick ceiling
  BASE_SPAWN_INTERVAL: 280, // px of scroll between spawns at score 0
  MIN_SPAWN_INTERVAL:  160, // px floor

  // Difficulty (every DIFFICULTY_STEP points)
  DIFFICULTY_STEP:       10,
  SPEED_INCREMENT:        0.5,
  INTERVAL_DECREMENT:    20,

  // Ground
  GROUND_HEIGHT: 64,
  GROUND_SPEED:   3,        // matches BASE_PIPE_SPEED initially; updated with difficulty

  // Parallax clouds
  CLOUD_LAYERS: [
    { alpha: 0.35, speed: 0.4 },  // far background
    { alpha: 0.65, speed: 0.9 },  // near foreground
  ],

  // Scoring
  LOCALSTORAGE_KEY: 'flappyKiro_highScore',

  // Rotation
  MAX_TILT_UP_DEG:   -25,  // degrees when ascending fast
  MAX_TILT_DOWN_DEG:  70,  // degrees when descending at terminal velocity

  // CRT overlay
  SCANLINE_ALPHA:    0.08,
  SCANLINE_SPACING:   4,   // px between scanlines

  // Colours (limited 8-bit palette)
  COLOR_SKY:        '#5c94fc',
  COLOR_PIPE:       '#74b849',
  COLOR_PIPE_DARK:  '#4a7a2e',
  COLOR_GROUND:     '#ded895',
  COLOR_GROUND_DARK:'#bfb76b',
  COLOR_SCORE:      '#ffffff',
  COLOR_OVERLAY_BG: 'rgba(0,0,0,0.55)',

  // Font
  FONT_FAMILY: '"Press Start 2P", monospace',
  FONT_SIZE_LARGE: '24px',
  FONT_SIZE_MEDIUM:'16px',
  FONT_SIZE_SMALL: '10px',
});
```

**Rationale**: Freezing the object prevents accidental mutation at runtime. Any difficulty formula, rendering tweak, or physics feel adjustment requires editing exactly one file.

---

### `state.js` — Finite State Machine

```js
// State identifiers
export const GameState = Object.freeze({
  START:     'START',
  PLAYING:   'PLAYING',
  GAME_OVER: 'GAME_OVER',
});

export function createStateMachine() {
  let current = GameState.START;
  return {
    get current() { return current; },
    transition(next) { current = next; },
    is(s) { return current === s; },
  };
}
```

Valid transitions:
- `START → PLAYING` (first flap)
- `PLAYING → GAME_OVER` (collision)
- `GAME_OVER → START` (restart flap)

---

### `assets.js` — Asset Loader

```js
/**
 * Loads all game assets in parallel.
 * Resolves with { ghostyImg, jumpSound, gameOverSound }
 * Rejects with a descriptive Error if any asset fails.
 */
export async function loadAssets(): Promise<Assets>
```

Implementation uses `Promise.all` over individual `Image.onload` / `Audio.canplaythrough` promises. On rejection the caller (`main.js`) renders the error message to the canvas and halts the loop.

---

### `physics.js` — Ghosty Physics

```js
/**
 * Creates a Ghosty physics object at the starting position.
 * @param {number} startY - initial y from CONFIG.GHOSTY_START_Y
 */
export function createGhosty(startY: number): Ghosty

/**
 * Applies one tick of gravity to ghosty.
 * vy += CONFIG.GRAVITY, clamped to CONFIG.TERMINAL_VELOCITY.
 * y  += vy
 */
export function applyGravity(ghosty: Ghosty): void

/**
 * Sets vy = CONFIG.FLAP_VELOCITY (overrides current velocity).
 */
export function flap(ghosty: Ghosty): void

/**
 * Returns the rotation angle in degrees for the current vy.
 * Maps [FLAP_VELOCITY .. TERMINAL_VELOCITY] → [MAX_TILT_UP_DEG .. MAX_TILT_DOWN_DEG]
 * using linear interpolation.
 */
export function getRotationDeg(vy: number): number

/**
 * Returns the AABB bounding box for collision detection.
 * Shrinks the hitbox slightly (4 px inset) for fairer feel.
 */
export function getHitbox(ghosty: Ghosty): AABB
```

**Ghosty data shape:**
```js
{
  x:  number,  // fixed = CONFIG.GHOSTY_X
  y:  number,  // current top-left y
  vy: number,  // current vertical velocity (px/tick)
}
```

---

### `pipes.js` — Pipe Pool

```js
/**
 * Creates an empty pipe pool with scroll distance accumulator.
 */
export function createPipePool(): PipePool

/**
 * Called each tick during PLAYING.
 * - Advances scrollDistanceSinceLastSpawn by currentSpeed
 * - Spawns a new pipe pair when threshold reached
 * - Moves all pipes left by currentSpeed
 * - Culls pipes that are fully off-screen
 * - Returns pipes whose center just passed GHOSTY_X (for scoring)
 */
export function updatePipes(pool: PipePool, currentSpeed: number): Pipe[]

/**
 * Generates a single Pipe pair with a randomised gap position.
 * Gap top y is uniform random in [GAP_MIN_Y, GAP_MAX_Y].
 */
export function spawnPipe(spawnInterval: number): Pipe

/**
 * Returns the two AABBs (top segment, bottom segment) for a pipe.
 */
export function getPipeHitboxes(pipe: Pipe): [AABB, AABB]
```

**Pipe data shape:**
```js
{
  x:       number,  // left edge x (starts at CANVAS_WIDTH)
  gapTopY: number,  // y of gap top edge
  scored:  boolean, // true once Ghosty has passed this pipe
}
```

---

### `renderer.js` — Canvas Drawing

All draw functions accept the canvas 2D context and read constants from `CONFIG`. No game logic lives here.

```js
export function drawBackground(ctx, cloudOffsets)
export function drawClouds(ctx, cloudOffsets)
export function drawPipes(ctx, pipes)
export function drawGround(ctx, groundOffset)
export function drawGhosty(ctx, ghosty, img, rotationDeg)
export function drawHUD(ctx, score)
export function drawStartScreen(ctx, highScore)
export function drawGameOverScreen(ctx, score, highScore)
export function drawScanlineOverlay(ctx)
export function drawErrorScreen(ctx, message)
```

**Render order per frame** (painter's algorithm):
1. `drawBackground` (solid sky fill)
2. `drawClouds` (far layer, then near layer)
3. `drawPipes`
4. `drawGround`
5. `drawGhosty`
6. `drawHUD` / `drawStartScreen` / `drawGameOverScreen` (state-dependent)
7. `drawScanlineOverlay` (always last — post-processing)

---

### `audio.js` — Sound Manager

```js
/**
 * Wraps HTMLAudioElement instances.
 * playSound restarts the clip from t=0 if already playing,
 * preventing overlapping instances of the same clip.
 */
export function createAudioManager(jumpSound, gameOverSound): AudioManager

// AudioManager interface:
{
  playJump():    void,
  playGameOver(): void,
}
```

---

### `input.js` — Input Normalisation

```js
/**
 * Attaches keydown (Space) and pointerdown (canvas) listeners.
 * Calls onFlap() at most once per animation frame.
 * Returns a cleanup function to remove listeners.
 */
export function attachInputListeners(canvas, onFlap: () => void): () => void
```

The per-frame deduplication is implemented with a boolean flag reset at the start of each `requestAnimationFrame` callback.

---

### `scoring.js` — Score and Persistence

```js
export function createScoreTracker(): ScoreTracker

// ScoreTracker interface:
{
  score:     number,   // current session score (read-only)
  highScore: number,   // loaded from localStorage on creation
  increment():  void,  // score += 1
  finalise():   void,  // if score > highScore, write to localStorage
  reset():      void,  // score = 0 (highScore unchanged)
}
```

---

## Data Models

### AABB

```js
{ x: number, y: number, width: number, height: number }
```

### Collision Detection

```js
/**
 * Returns true if two AABBs overlap (strict AABB test).
 */
function aabbOverlap(a: AABB, b: AABB): boolean {
  return (
    a.x < b.x + b.width  &&
    a.x + a.width  > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}
```

Ghosty's hitbox is inset by 4 px on all sides relative to the sprite bounds for a forgiving feel.

### Difficulty Formula

```js
function computeDifficulty(score) {
  const level = Math.floor(score / CONFIG.DIFFICULTY_STEP);
  const speed = Math.min(
    CONFIG.BASE_PIPE_SPEED + level * CONFIG.SPEED_INCREMENT,
    CONFIG.MAX_PIPE_SPEED
  );
  const interval = Math.max(
    CONFIG.BASE_SPAWN_INTERVAL - level * CONFIG.INTERVAL_DECREMENT,
    CONFIG.MIN_SPAWN_INTERVAL
  );
  return { speed, interval };
}
```

### Responsive Scaling

```js
function computeScale(viewportW, viewportH) {
  return Math.min(
    viewportW  / CONFIG.CANVAS_WIDTH,
    viewportH / CONFIG.CANVAS_HEIGHT
  );
}
```

The canvas element's CSS `transform: scale(s)` is updated on `window.resize`. The internal canvas resolution stays fixed at 480 × 640; only the CSS presentation scale changes.

---

## Game Loop Structure

```js
// main.js (simplified)
let lastFlapThisFrame = false;

function gameLoop(timestamp) {
  lastFlapThisFrame = false;          // reset per-frame flap guard

  if (state.is(GameState.PLAYING)) {
    applyGravity(ghosty);

    const { speed, interval } = computeDifficulty(score.score);
    const scoredPipes = updatePipes(pipePool, speed, interval);
    scoredPipes.forEach(() => score.increment());

    // Collision checks
    const hitbox = getHitbox(ghosty);
    const groundY = CONFIG.CANVAS_HEIGHT - CONFIG.GROUND_HEIGHT;
    const ceilingY = 0;

    const hitPipe = pipePool.pipes.some(pipe =>
      getPipeHitboxes(pipe).some(box => aabbOverlap(hitbox, box))
    );
    const hitGround  = ghosty.y + CONFIG.GHOSTY_HEIGHT >= groundY;
    const hitCeiling = ghosty.y <= ceilingY;

    if (hitPipe || hitGround || hitCeiling) {
      score.finalise();
      audio.playGameOver();
      state.transition(GameState.GAME_OVER);
    }
  }

  // Scroll background offsets regardless of state (frozen in START/GAME_OVER)
  if (state.is(GameState.PLAYING)) {
    advanceScrollOffsets();
  }

  // Render
  render();

  requestAnimationFrame(gameLoop);
}
```

**Input callback** (called by `input.js`):
```js
function handleFlap() {
  if (lastFlapThisFrame) return;       // one flap per frame guard
  lastFlapThisFrame = true;

  if (state.is(GameState.START)) {
    state.transition(GameState.PLAYING);
  } else if (state.is(GameState.PLAYING)) {
    flap(ghosty);
    audio.playJump();
  } else if (state.is(GameState.GAME_OVER)) {
    resetGame();
    state.transition(GameState.START);
  }
}
```

---

## Error Handling

| Scenario | Handling |
|---|---|
| Asset load failure | `assets.js` rejects; `main.js` catches, calls `drawErrorScreen(ctx, msg)`, halts loop |
| localStorage unavailable | `scoring.js` wraps read/write in try/catch; silently degrades (high score = 0, not persisted) |
| Audio play() rejected (autoplay policy) | `audio.js` wraps `play()` in `.catch(() => {})` — silent failure, gameplay unaffected |
| Canvas context unavailable | `main.js` checks `canvas.getContext('2d')` and shows a DOM-level error message |

---

## Testing Strategy

### Unit Tests (example-based)

Focused on specific scenarios and edge cases. Implemented with a minimal test harness (no external framework required — plain `assert` or a tiny helper).

- State machine transitions (all valid and invalid paths)
- `flap()` sets velocity to `CONFIG.FLAP_VELOCITY` regardless of current velocity
- `computeDifficulty()` at score 0, 10, 20, and at the cap
- `aabbOverlap()` with touching, overlapping, and non-overlapping boxes
- `scoring.finalise()` writes to localStorage only when score > highScore
- Asset load error path renders error screen

### Property-Based Tests

Implemented using [fast-check](https://github.com/dubzzz/fast-check) (browser-compatible, no build step needed via CDN import in test HTML). Each property test runs a minimum of 100 iterations.

Tag format: `// Feature: flappy-kiro, Property N: <property text>`

See the Correctness Properties section below for the full list of properties and their fast-check implementations.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection (Redundancy Analysis)

Before listing properties, the following consolidations were made:

- **5.1 + 5.2 + 5.3** (pipe overlap, ground, ceiling collisions) are all AABB boundary checks. They share the same underlying `aabbOverlap` function and can be expressed as a single comprehensive collision property.
- **10.1 + 10.2** (speed increases at milestones, capped at max) are both aspects of the same difficulty formula and are combined into one property.
- **10.3** (spawn interval decreases at milestones, floored at min) is the symmetric counterpart and combined with 10.1/10.2 into one difficulty property.
- **6.3 + 6.4** (high score update and persistence) are both aspects of the localStorage round-trip and combined into one property.
- **9.4 + 9.5** (cloud alpha < 1.0, foreground faster than background) are both cloud layer invariants and combined into one property.
- **3.1 + 3.4** (gravity applied each tick, terminal velocity clamped) are both aspects of the physics update and combined into one property.
- **4.3 + 4.4** (pipes scroll left, off-screen pipes culled) are both aspects of the pipe update invariant and combined.
- **2.4** (one flap per frame) and **8.2** (no jump sound outside PLAYING) are both input-gating properties and kept separate as they test different subsystems.

---

### Property 1: Gravity and Terminal Velocity Invariant

*For any* initial vertical velocity `vy` and any number of ticks `n` without a flap, after applying `n` gravity ticks the resulting velocity must be `≤ CONFIG.TERMINAL_VELOCITY`, and each intermediate velocity must be strictly greater than or equal to the previous (gravity only accelerates downward).

**Validates: Requirements 3.1, 3.4**

---

### Property 2: Flap Overrides Velocity

*For any* current vertical velocity `vy` (positive, negative, or zero), calling `flap(ghosty)` must set `ghosty.vy` to exactly `CONFIG.FLAP_VELOCITY`, regardless of the prior value.

**Validates: Requirements 3.2**

---

### Property 3: Sprite Rotation is Monotone with Velocity

*For any* two velocity values `v1 < v2`, `getRotationDeg(v1) ≤ getRotationDeg(v2)` — i.e., higher downward velocity always produces equal or greater tilt-down angle. The output must also be clamped within `[MAX_TILT_UP_DEG, MAX_TILT_DOWN_DEG]`.

**Validates: Requirements 3.3**

---

### Property 4: One Flap Per Frame

*For any* number `n ≥ 1` of flap inputs delivered within a single animation frame during PLAYING state, Ghosty's velocity after the frame must equal `CONFIG.FLAP_VELOCITY` (not `n × FLAP_VELOCITY`), and the jump sound must have been triggered exactly once.

**Validates: Requirements 2.4**

---

### Property 5: Pipe Gap Bounds Invariant

*For any* generated pipe pair, its `gapTopY` must satisfy `CONFIG.GAP_MIN_Y ≤ gapTopY ≤ CONFIG.GAP_MAX_Y`, and the gap height (distance between top pipe bottom edge and bottom pipe top edge) must equal exactly `CONFIG.GAP_HEIGHT`.

**Validates: Requirements 4.2, 4.5**

---

### Property 6: Pipe Scroll and Culling Invariant

*For any* pipe pool state after calling `updatePipes`, every pipe remaining in the active list must have `pipe.x + CONFIG.PIPE_WIDTH > 0` (no fully off-screen pipe is retained), and every pipe's x-position must have decreased by exactly `currentSpeed` compared to the previous tick.

**Validates: Requirements 4.3, 4.4**

---

### Property 7: Comprehensive Collision Detection

*For any* Ghosty position and pipe configuration where the Ghosty hitbox overlaps a pipe hitbox, `aabbOverlap` must return `true`. Conversely, *for any* non-overlapping configuration it must return `false`. Additionally, *for any* Ghosty y-position `≥ CANVAS_HEIGHT − GROUND_HEIGHT`, ground collision must be detected; *for any* y-position `≤ 0`, ceiling collision must be detected.

**Validates: Requirements 5.1, 5.2, 5.3**

---

### Property 8: Score Increments Exactly Once Per Pipe Passed

*For any* sequence of `n` pipe pairs that Ghosty passes without collision, the score must equal exactly `n`. No pipe may be counted more than once (the `scored` flag prevents double-counting).

**Validates: Requirements 6.1**

---

### Property 9: High Score Persistence Round-Trip

*For any* session score `s` that is strictly greater than the stored high score, calling `score.finalise()` must write `s` to `localStorage[CONFIG.LOCALSTORAGE_KEY]`, and a subsequent `createScoreTracker()` must read back `highScore === s`. If `s ≤` stored high score, localStorage must remain unchanged.

**Validates: Requirements 6.3, 6.4**

---

### Property 10: Difficulty Formula Correctness

*For any* score value `s ≥ 0`, `computeDifficulty(s)` must return:
- `speed = min(BASE_PIPE_SPEED + floor(s / DIFFICULTY_STEP) × SPEED_INCREMENT, MAX_PIPE_SPEED)`
- `interval = max(BASE_SPAWN_INTERVAL − floor(s / DIFFICULTY_STEP) × INTERVAL_DECREMENT, MIN_SPAWN_INTERVAL)`

Both values must always remain within their respective `[base, cap]` / `[floor, base]` bounds for all non-negative integer scores.

**Validates: Requirements 10.1, 10.2, 10.3**

---

### Property 11: Cloud Layer Ordering Invariant

*For any* two cloud layers `A` and `B` where `A` is the foreground layer and `B` is the background layer: `A.speed > B.speed` and `A.alpha > B.alpha` (foreground is faster and more opaque). Additionally, *for any* cloud layer, `0 < layer.alpha < 1.0`.

**Validates: Requirements 9.4, 9.5**

---

### Property 12: Responsive Scale Preserves Aspect Ratio

*For any* viewport dimensions `(vw, vh)` with `vw > 0` and `vh > 0`, `computeScale(vw, vh)` must produce a scale `s` such that `s × CANVAS_WIDTH ≤ vw` and `s × CANVAS_HEIGHT ≤ vh`, and `s` must be the largest such value (i.e., the canvas fills as much of the viewport as possible without overflow).

**Validates: Requirements 11.1, 11.3**

---

### Property 13: Jump Sound Gated to PLAYING State

*For any* flap input delivered while the game state is `START` or `GAME_OVER`, the jump sound must not be triggered. Only flap inputs in `PLAYING` state may trigger the jump sound.

**Validates: Requirements 8.2**

---

### Property 14: Game State Reset on Restart

*For any* game state at `GAME_OVER` (arbitrary score, pipe positions, Ghosty position), after a restart flap the resulting `START` state must have: `score.score === 0`, `ghosty.y === CONFIG.GHOSTY_START_Y`, `ghosty.vy === 0`, and `pipePool.pipes.length === 0`.

**Validates: Requirements 7.4**

---

## Property Test Examples

### Example Implementation

Each property test uses fast-check with `{ numRuns: 100 }` minimum. Tests are tagged with a comment referencing the design property.

```js
// Feature: flappy-kiro, Property 1: Gravity and Terminal Velocity Invariant
fc.assert(
  fc.property(
    fc.float({ min: -20, max: 20 }),  // arbitrary initial vy
    fc.integer({ min: 1, max: 200 }), // arbitrary tick count
    (initialVy, ticks) => {
      const ghosty = { vy: initialVy };
      for (let i = 0; i < ticks; i++) applyGravity(ghosty);
      return ghosty.vy <= CONFIG.TERMINAL_VELOCITY;
    }
  ),
  { numRuns: 100 }
);
```

### Integration Tests

- Asset loading with real files (smoke test in browser)
- localStorage read/write in a real browser context
- Full game loop: start → play → collision → game over → restart (end-to-end example)

### Manual / Visual Tests

- CRT scanline overlay appearance
- Pixel font rendering
- Parallax depth effect
- Responsive scaling on mobile viewport sizes
- Audio playback on user gesture
