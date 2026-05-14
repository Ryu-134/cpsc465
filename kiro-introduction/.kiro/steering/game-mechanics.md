# Game Mechanics — Flappy Kiro

Reference guide for physics, movement, obstacle generation, and scoring mechanics. All numeric values referenced here are defined in `config.js` — never hardcode them elsewhere.

---

## Physics Model

### Gravity Simulation

Gravity is applied as a constant acceleration added to vertical velocity (`vy`) every tick. Velocity is then clamped to terminal velocity before updating position.

```js
// applyGravity — one tick of physics
export function applyGravity(ghosty) {
  ghosty.vy = Math.min(ghosty.vy + CONFIG.GRAVITY, CONFIG.TERMINAL_VELOCITY);
  ghosty.y += ghosty.vy;
}
```

Key invariants:
- `vy` increases by exactly `CONFIG.GRAVITY` each tick before clamping
- `vy` never exceeds `CONFIG.TERMINAL_VELOCITY` (positive = downward)
- `y` is updated after `vy` is clamped — never before
- Gravity is only applied when `state.is(GameState.PLAYING)`

### Flap Impulse

A flap unconditionally overrides the current velocity. It does not add to existing velocity — it replaces it. This ensures consistent jump height regardless of whether Ghosty is ascending or descending.

```js
export function flap(ghosty) {
  ghosty.vy = CONFIG.FLAP_VELOCITY; // negative = upward
}
```

`CONFIG.FLAP_VELOCITY` is negative (upward). `CONFIG.GRAVITY` is positive (downward). The interplay between these two constants determines the feel of the game — adjust them together, not independently.

### Sprite Rotation

Rotation is derived from `vy` using linear interpolation between the flap velocity (max tilt up) and terminal velocity (max tilt down). The result is clamped to the defined degree range.

```js
export function getRotationDeg(vy) {
  const t = (vy - CONFIG.FLAP_VELOCITY) /
            (CONFIG.TERMINAL_VELOCITY - CONFIG.FLAP_VELOCITY);
  const clamped = Math.max(0, Math.min(1, t));
  return CONFIG.MAX_TILT_UP_DEG +
         clamped * (CONFIG.MAX_TILT_DOWN_DEG - CONFIG.MAX_TILT_UP_DEG);
}
```

- At `vy === CONFIG.FLAP_VELOCITY`: rotation = `CONFIG.MAX_TILT_UP_DEG` (e.g. −25°)
- At `vy === CONFIG.TERMINAL_VELOCITY`: rotation = `CONFIG.MAX_TILT_DOWN_DEG` (e.g. 70°)
- Output is always within `[MAX_TILT_UP_DEG, MAX_TILT_DOWN_DEG]`
- Monotone: higher `vy` always produces equal or greater rotation angle

### Hitbox

Ghosty's collision hitbox is inset by 4 px on all sides relative to the sprite bounds. This gives a forgiving feel without being visually dishonest.

```js
export function getHitbox(ghosty) {
  const inset = 4;
  return {
    x:      ghosty.x + inset,
    y:      ghosty.y + inset,
    width:  CONFIG.GHOSTY_WIDTH  - inset * 2,
    height: CONFIG.GHOSTY_HEIGHT - inset * 2,
  };
}
```

Always use `getHitbox(ghosty)` for collision checks — never use raw `ghosty.x/y/width/height`.

---

## Pipe Generation and Scrolling

### Pipe Data Shape

```js
{
  x:       number,  // left edge; starts at CONFIG.CANVAS_WIDTH
  gapTopY: number,  // y of the top edge of the gap
  scored:  boolean, // true once Ghosty's center has passed this pipe
}
```

### Gap Placement

Gap top y is sampled uniformly at random within the allowed bounds:

```js
function randomGapTopY() {
  return CONFIG.GAP_MIN_Y +
         Math.random() * (CONFIG.GAP_MAX_Y - CONFIG.GAP_MIN_Y);
}
```

Invariants that must always hold for any generated pipe:
- `CONFIG.GAP_MIN_Y ≤ gapTopY ≤ CONFIG.GAP_MAX_Y`
- Gap height = exactly `CONFIG.GAP_HEIGHT` (constant across all pipes)
- Top pipe bottom edge = `gapTopY`
- Bottom pipe top edge = `gapTopY + CONFIG.GAP_HEIGHT`

### Pipe Hitboxes

```js
export function getPipeHitboxes(pipe) {
  return [
    // Top pipe segment
    { x: pipe.x, y: 0,
      width: CONFIG.PIPE_WIDTH, height: pipe.gapTopY },
    // Bottom pipe segment
    { x: pipe.x, y: pipe.gapTopY + CONFIG.GAP_HEIGHT,
      width: CONFIG.PIPE_WIDTH,
      height: CONFIG.CANVAS_HEIGHT - (pipe.gapTopY + CONFIG.GAP_HEIGHT) },
  ];
}
```

### Scrolling and Culling

`updatePipes` is called every tick during `PLAYING`. It:
1. Advances the scroll accumulator by `currentSpeed`
2. Spawns a new pipe when `scrollAccumulator >= spawnInterval` (then resets accumulator)
3. Moves every pipe left by `currentSpeed`
4. Removes pipes where `pipe.x + CONFIG.PIPE_WIDTH <= 0`
5. Returns pipes that just crossed the scoring threshold (center passed `CONFIG.GHOSTY_X`)

```js
export function updatePipes(pool, currentSpeed, spawnInterval) {
  pool.scrollAccumulator += currentSpeed;

  if (pool.scrollAccumulator >= spawnInterval) {
    pool.pipes.push(spawnPipe());
    pool.scrollAccumulator = 0;
  }

  const scored = [];
  for (let i = pool.pipes.length - 1; i >= 0; i--) {
    pool.pipes[i].x -= currentSpeed;

    // Score detection: pipe center just passed Ghosty's x
    const pipeCenter = pool.pipes[i].x + CONFIG.PIPE_WIDTH / 2;
    if (!pool.pipes[i].scored && pipeCenter < CONFIG.GHOSTY_X) {
      pool.pipes[i].scored = true;
      scored.push(pool.pipes[i]);
    }

    // Cull off-screen pipes
    if (pool.pipes[i].x + CONFIG.PIPE_WIDTH <= 0) {
      pool.pipes.splice(i, 1);
    }
  }

  return scored;
}
```

Iterate in reverse when splicing to avoid index shifting bugs.

---

## Collision Detection

### AABB Overlap

```js
export function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.width  &&
    a.x + a.width  > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}
```

Touching edges (e.g. `a.x + a.width === b.x`) do not count as overlap — the test is strict (`<` and `>`).

### Boundary Collisions

Ground and ceiling are threshold comparisons, not AABB:

```js
const groundY   = CONFIG.CANVAS_HEIGHT - CONFIG.GROUND_HEIGHT;
const hitGround  = ghosty.y + CONFIG.GHOSTY_HEIGHT >= groundY;
const hitCeiling = ghosty.y <= 0;
```

### Full Collision Check (game loop)

```js
const hitbox  = getHitbox(ghosty);
const hitPipe = pipePool.pipes.some(pipe =>
  getPipeHitboxes(pipe).some(box => aabbOverlap(hitbox, box))
);
const hitGround  = ghosty.y + CONFIG.GHOSTY_HEIGHT >=
                   CONFIG.CANVAS_HEIGHT - CONFIG.GROUND_HEIGHT;
const hitCeiling = ghosty.y <= 0;

if (hitPipe || hitGround || hitCeiling) {
  // trigger GAME_OVER transition
}
```

---

## Difficulty Progression

Speed and spawn interval are derived from score using a step function. Both are computed fresh each tick — do not cache them between frames.

```js
export function computeDifficulty(score) {
  const level    = Math.floor(score / CONFIG.DIFFICULTY_STEP);
  const speed    = Math.min(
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

Guaranteed bounds for all `score >= 0`:
- `speed` ∈ `[CONFIG.BASE_PIPE_SPEED, CONFIG.MAX_PIPE_SPEED]`
- `interval` ∈ `[CONFIG.MIN_SPAWN_INTERVAL, CONFIG.BASE_SPAWN_INTERVAL]`

The ground scroll speed should match `currentSpeed` so the ground and pipes feel coupled. Update `groundSpeed` alongside pipe speed each tick.

---

## Scoring

A pipe is scored exactly once: when its center x crosses `CONFIG.GHOSTY_X` and `pipe.scored === false`. The `scored` flag is set to `true` immediately to prevent double-counting.

```js
// In scoring.js
export function createScoreTracker() {
  let score = 0;
  let highScore = readHighScore();

  return {
    get score()     { return score; },
    get highScore() { return highScore; },
    increment()  { score += 1; },
    finalise()   {
      if (score > highScore) {
        highScore = score;
        writeHighScore(score);
      }
    },
    reset() { score = 0; },
  };
}
```

`finalise()` is called exactly once per session, on collision. `reset()` is called on restart — it zeroes the session score but leaves `highScore` unchanged.

---

## Responsive Scaling

The canvas internal resolution is always 480 × 640. Only the CSS presentation scale changes.

```js
export function computeScale(viewportW, viewportH) {
  return Math.min(
    viewportW  / CONFIG.CANVAS_WIDTH,
    viewportH / CONFIG.CANVAS_HEIGHT
  );
}
```

Apply via CSS transform:

```js
function applyScale() {
  const s = computeScale(window.innerWidth, window.innerHeight);
  canvas.style.transform = `scale(${s})`;
}

window.addEventListener('resize', applyScale);
applyScale(); // call once at startup
```

The canvas element should have `transform-origin: top left` (or `center center` with matching CSS centering) so scaling doesn't shift the visual position unexpectedly.

---

## Parallax Clouds

Each cloud layer has an independent scroll offset accumulated each tick during `PLAYING`. Offsets wrap modulo the canvas width to create a seamless loop.

```js
// cloudOffsets[i] is the current x-offset for layer i
function advanceCloudOffsets(cloudOffsets, currentSpeed) {
  CONFIG.CLOUD_LAYERS.forEach((layer, i) => {
    cloudOffsets[i] = (cloudOffsets[i] + layer.speed) % CONFIG.CANVAS_WIDTH;
  });
}
```

Layer ordering invariant (enforced by `CONFIG.CLOUD_LAYERS` definition):
- Background layer: lower `alpha`, lower `speed`
- Foreground layer: higher `alpha`, higher `speed`
- All layers: `0 < alpha < 1.0`

---

## Input Responsiveness

The flap response must be immediate — applied in the same frame the input is received. The per-frame deduplication guard (`lastFlapThisFrame`) prevents stacking but must not introduce a one-frame delay.

```js
// input.js — fires synchronously on event
export function attachInputListeners(canvas, onFlap) {
  function onKey(e)     { if (e.code === 'Space') { e.preventDefault(); onFlap(); } }
  function onPointer()  { onFlap(); }

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', onPointer);

  return function cleanup() {
    window.removeEventListener('keydown', onKey);
    canvas.removeEventListener('pointerdown', onPointer);
  };
}
```

`Space` key default behavior (page scroll) must be prevented with `e.preventDefault()`. Pointer events on the canvas are sufficient — no need to listen on `window` for touch.
