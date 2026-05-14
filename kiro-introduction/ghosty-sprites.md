# Ghosty Sprite Specifications

## Overview

Ghosty is the player-controlled ghost character in Flappy Kiro. The sprite sheet uses a 32×32 px grid per frame with a retro pixel-art style consistent with the game's 8-bit aesthetic.

---

## Sprite Sheet Layout

- **Frame size**: 32×32 px
- **Format**: PNG with transparency (alpha channel required)
- **Source file**: `assets/ghosty.png`
- **Sheet orientation**: Horizontal strip (frames left to right)
- **Total frames**: 5 (1 idle + 2 flap + 2 death)

```
┌──────────┬──────────┬──────────┬──────────┬──────────┐
│  Frame 0 │  Frame 1 │  Frame 2 │  Frame 3 │  Frame 4 │
│   IDLE   │  FLAP 1  │  FLAP 2  │  DEATH 1 │  DEATH 2 │
│  32×32   │  32×32   │  32×32   │  32×32   │  32×32   │
└──────────┴──────────┴──────────┴──────────┴──────────┘
  x=0        x=32       x=64       x=96       x=128
```

Total sheet dimensions: **160×32 px**

---

## Animation States

### Idle (Frame 0)

- **Trigger**: Start screen and brief moment before first flap
- **Description**: Ghosty floating neutrally — eyes open, body slightly rounded, subtle glow outline
- **Loop**: Single frame (no animation in idle; rotation handles tilt)
- **Duration**: Static

### Flap (Frames 1–2)

- **Trigger**: Each time the player flaps (spacebar / tap)
- **Frame 1** (`x=32`): Wings/arms raised — body compressed slightly upward, eyes wide
- **Frame 2** (`x=64`): Wings/arms at mid-stroke — body elongated, motion blur suggestion on edges
- **Sequence**: Frame 1 → Frame 2 → back to Frame 0 (idle)
- **Duration per frame**: ~50ms (3 frames at 60fps)
- **Loop**: No — plays once per flap then returns to idle

### Death (Frames 3–4)

- **Trigger**: On collision (pipe, ground, or ceiling)
- **Frame 3** (`x=96`): Impact frame — eyes as X marks, body squashed, stars/sparks around head
- **Frame 4** (`x=128`): Fall frame — body elongated downward, eyes still X marks, fading opacity
- **Sequence**: Frame 3 → Frame 4 (hold until game over screen appears)
- **Duration**: Frame 3 holds for ~200ms, Frame 4 holds until state transition
- **Loop**: No

---

## Hitbox

- **Shape**: Circle (used as AABB approximation in-engine)
- **Radius**: 12 px
- **Center**: Sprite center (16, 16) relative to frame top-left
- **AABB equivalent**: 8 px inset on all sides from the 32×32 frame
  - `{ x: ghosty.x + 8, y: ghosty.y + 8, width: 16, height: 16 }`
- **Rationale**: Circular feel with AABB implementation gives forgiving collision that matches visual expectation

---

## Rotation

Ghosty's sprite is rotated around its center point based on vertical velocity:

| Velocity state          | Rotation  |
|-------------------------|-----------|
| Max upward (flap)       | -25°      |
| Neutral (zero velocity) | 0°        |
| Max downward (terminal) | +70°      |

Rotation is applied as a CSS/canvas transform around the sprite center `(16, 16)`. Interpolation is linear between `FLAP_VELOCITY` and `TERMINAL_VELOCITY`.

---

## Rendering Notes

- Draw Ghosty at fixed canvas x = `CONFIG.GHOSTY_X` (100 px from left)
- Apply rotation transform before drawing: `ctx.translate(cx, cy)` → `ctx.rotate(rad)` → `ctx.drawImage(...)` → `ctx.restore()`
- During death animation, optionally reduce `globalAlpha` on Frame 4 to fade out
- The current `assets/ghosty.png` is a single sprite (no sheet); the flap/death frames described here are the target spec for a future sprite sheet update

---

## Color Palette (suggested)

| Element        | Color     | Notes                        |
|----------------|-----------|------------------------------|
| Body           | `#f0f0f0` | Near-white, slightly warm    |
| Outline        | `#2a2a2a` | Dark pixel border, 1px       |
| Eyes (open)    | `#1a1aff` | Bright blue pupils           |
| Eyes (death)   | `#ff2222` | Red X marks                  |
| Glow           | `#ffffff` | 50% alpha outer glow, 2px    |
| Blush / detail | `#ffaaaa` | Optional cheek detail        |
