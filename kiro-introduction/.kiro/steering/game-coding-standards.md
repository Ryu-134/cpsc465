# Game Coding Standards — Flappy Kiro

These standards apply to all JavaScript modules in the Flappy Kiro project. Follow them consistently across every file.

---

## Module Structure

Each module has a single responsibility. No module may import from another module at the same level except through `main.js`. All tunable constants come from `config.js` — never hardcode numbers or strings in other modules.

```js
// Good
import { CONFIG } from './config.js';
const speed = CONFIG.BASE_PIPE_SPEED;

// Bad
const speed = 3; // magic number
```

Every module exports only pure factory functions or pure utility functions. Avoid module-level mutable state outside of factory-created objects.

---

## Naming Conventions

| Construct | Convention | Example |
|---|---|---|
| Constants / config keys | SCREAMING_SNAKE_CASE | `CANVAS_WIDTH`, `FLAP_VELOCITY` |
| Factory functions | camelCase prefixed with `create` | `createGhosty()`, `createPipePool()` |
| Pure utility functions | camelCase verb phrases | `applyGravity()`, `getHitbox()` |
| Boolean flags | camelCase prefixed with `is`/`has`/`did` | `isPlaying`, `hasScored`, `didFlap` |
| Event callbacks | camelCase prefixed with `on`/`handle` | `onFlap`, `handleResize` |
| DOM / canvas variables | camelCase noun | `canvas`, `ctx`, `ghostyImg` |

---

## Factory Function Pattern

Prefer factory functions over classes. Return plain objects with a clear interface. Keep internal state closed over in the factory scope.

```js
// Good — factory function
export function createScoreTracker() {
  let score = 0;
  let highScore = loadHighScore();

  return {
    get score() { return score; },
    get highScore() { return highScore; },
    increment() { score += 1; },
    finalise() { if (score > highScore) saveHighScore(score); },
    reset() { score = 0; },
  };
}

// Avoid — class with public mutable fields
export class ScoreTracker {
  score = 0; // mutable from outside
}
```

---

## Game Loop Structure

The `requestAnimationFrame` loop in `main.js` follows a strict tick order. Never deviate from this sequence:

1. Reset per-frame guards (e.g., `lastFlapThisFrame = false`)
2. Update game state (physics, pipes, scoring)
3. Run collision detection
4. Trigger state transitions
5. Advance scroll offsets
6. Render (painter's algorithm order)
7. Schedule next frame with `requestAnimationFrame(gameLoop)`

```js
function gameLoop(timestamp) {
  lastFlapThisFrame = false;       // 1. reset guards

  if (state.is(GameState.PLAYING)) {
    applyGravity(ghosty);          // 2. physics
    const scored = updatePipes(pipePool, speed);
    scored.forEach(() => score.increment());

    if (detectCollision()) {       // 3. collision
      score.finalise();
      audio.playGameOver();
      state.transition(GameState.GAME_OVER); // 4. transition
    }

    advanceScrollOffsets();        // 5. scroll
  }

  render();                        // 6. render
  requestAnimationFrame(gameLoop); // 7. next frame
}
```

Never call `requestAnimationFrame` more than once per loop iteration. Never nest `requestAnimationFrame` calls.

---

## Canvas API Patterns

### Context Setup

Always retrieve the context once at startup and pass `ctx` as a parameter to draw functions. Never call `canvas.getContext('2d')` inside a draw function or the game loop.

```js
// main.js — once at startup
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
```

### Draw Function Signature

All draw functions accept `ctx` as their first argument and read constants from `CONFIG`. No draw function may modify game state.

```js
// Good
export function drawGhosty(ctx, ghosty, img, rotationDeg) { ... }

// Bad — modifies state inside a draw function
export function drawGhosty(ctx, ghosty) {
  ghosty.vy += 1; // never do this
}
```

### Save/Restore for Transforms

Always wrap rotation and translation transforms in `ctx.save()` / `ctx.restore()` to avoid leaking transform state between draw calls.

```js
export function drawGhosty(ctx, ghosty, img, rotationDeg) {
  const cx = ghosty.x + CONFIG.GHOSTY_WIDTH / 2;
  const cy = ghosty.y + CONFIG.GHOSTY_HEIGHT / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotationDeg * Math.PI) / 180);
  ctx.drawImage(img, -CONFIG.GHOSTY_WIDTH / 2, -CONFIG.GHOSTY_HEIGHT / 2,
    CONFIG.GHOSTY_WIDTH, CONFIG.GHOSTY_HEIGHT);
  ctx.restore();
}
```

### Render Order (Painter's Algorithm)

Always render in this order so layers composite correctly:

1. Background (sky fill)
2. Far cloud layer
3. Near cloud layer
4. Pipes
5. Ground
6. Ghosty sprite
7. HUD / start screen / game over screen (state-dependent)
8. Scanline overlay (always last)

---

## Collision Detection

Use strict AABB (axis-aligned bounding box) overlap for all collision checks. The canonical implementation lives in `physics.js` (or a shared utility) and is the only collision function used across the codebase.

```js
// Canonical AABB overlap — strict (touching edges do not count as overlap)
export function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.width  &&
    a.x + a.width  > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}
```

Ghosty's hitbox is inset by 4 px on all sides for a forgiving feel. Always use `getHitbox(ghosty)` rather than the raw sprite bounds for collision checks.

Ground and ceiling collisions are simple threshold comparisons — do not use AABB for these:

```js
const hitGround  = ghosty.y + CONFIG.GHOSTY_HEIGHT >= CONFIG.CANVAS_HEIGHT - CONFIG.GROUND_HEIGHT;
const hitCeiling = ghosty.y <= 0;
```

---

## State Management

The finite state machine in `state.js` is the single source of truth for game phase. All conditional logic that depends on game phase must call `state.is(GameState.X)` — never compare strings directly.

```js
// Good
if (state.is(GameState.PLAYING)) { ... }

// Bad
if (state.current === 'PLAYING') { ... }
```

Valid transitions only:

| From | To | Trigger |
|---|---|---|
| `START` | `PLAYING` | First flap input |
| `PLAYING` | `GAME_OVER` | Collision detected |
| `GAME_OVER` | `START` | Flap input on game over screen |

Never transition to the same state (e.g., `PLAYING → PLAYING`). Never skip states.

---

## Input Handling

Input listeners are attached once in `main.js` via `attachInputListeners`. The returned cleanup function must be called if the game is ever torn down.

Per-frame deduplication is enforced with a boolean flag in `main.js`, not inside `input.js`. The `onFlap` callback is responsible for checking `lastFlapThisFrame`.

```js
function handleFlap() {
  if (lastFlapThisFrame) return;
  lastFlapThisFrame = true;
  // ... state-dependent logic
}
```

Never attach raw `addEventListener` calls outside of `input.js`.

---

## Memory Management

- **Object pooling for pipes**: `pipes.js` culls off-screen pipes by splicing them from the array. Do not create new arrays on every tick — mutate the existing pool array.
- **No per-frame allocations**: Avoid `new Array()`, object literals `{}`, or spread operators inside the game loop. Pre-allocate hitbox objects if needed.
- **Scroll offsets**: Use a single numeric accumulator per scrolling layer. Do not store per-cloud or per-tile objects.
- **Audio**: Reuse the same `HTMLAudioElement` instances loaded at startup. Reset `currentTime = 0` before replaying rather than creating new elements.

---

## Error Handling

| Scenario | Pattern |
|---|---|
| Asset load failure | Reject the `loadAssets()` promise with a descriptive `Error`; `main.js` catches and calls `drawErrorScreen` |
| `localStorage` unavailable | Wrap all read/write in `try/catch`; silently degrade (high score = 0, not persisted) |
| `audio.play()` rejection | Wrap in `.catch(() => {})` — silent failure, gameplay unaffected |
| Canvas context unavailable | Check `canvas.getContext('2d')` at startup; show a DOM-level error if null |

Never `throw` inside the game loop. All errors must be caught and handled gracefully without halting the `requestAnimationFrame` cycle (except asset load failure at startup).

---

## Property-Based Tests

Every correctness property is tagged with a comment in the test file:

```js
// Feature: flappy-kiro, Property N: <property description>
```

All `fc.assert` calls use `{ numRuns: 100 }` minimum. Tests import game modules directly as ES modules — no bundler, no transpilation. The test harness is `tests/index.html` loading fast-check via CDN.

Do not use `console.log` for test output. Use `fc.assert` — it throws on failure, which the harness catches and reports.
