# UI Mockups — Flappy Kiro

Canvas resolution: **480×640 px** (internal). Scaled to viewport via CSS transform.
Font: **Press Start 2P** (pixel monospace). All coordinates are canvas pixels.

---

## Screen 1: Main Menu

```
┌────────────────────────────────────────────────┐  y=0
│                                                │
│         ░░░░░░░░░░░░░░░░░░░░░░░░░░░           │  ← scrolling sky (#5c94fc)
│    ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░      │  ← parallax clouds (semi-transparent)
│                                                │
│                                                │  y=140
│         ┌──────────────────────────┐           │
│         │     FLAPPY  KIRO        │           │  ← title, 24px, white, centered x=240
│         └──────────────────────────┘           │
│                                                │  y=200
│                  👻                            │  ← Ghosty sprite, centered, idle frame
│                                                │
│                                                │  y=300
│         ┌──────────────────────────┐           │
│         │   BEST:  0042           │           │  ← high score, 16px, white, centered
│         └──────────────────────────┘           │
│                                                │
│                                                │  y=420
│         ┌──────────────────────────┐           │
│         │  ▶  PLAY                │           │  ← play button area (tap/click anywhere)
│         └──────────────────────────┘           │
│                                                │
│         ┌──────────────────────────┐           │  y=480
│         │  🏆 HIGH SCORES         │           │  ← high scores label (future feature)
│         └──────────────────────────┘           │
│                                                │
│                                                │  y=540
│         PRESS SPACE OR TAP TO PLAY            │  ← prompt, 10px, white, blinking (0.8s)
│                                                │
├────────────────────────────────────────────────┤  y=576
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│  ← scrolling ground strip (#ded895), h=64
└────────────────────────────────────────────────┘  y=640
```

**Layout notes**:
- No separate "Play" button — the entire canvas is the tap target
- High Scores button is a visual affordance only (v1: shows best score from localStorage)
- Ghosty bobs gently in place (optional: ±4px sine wave, 1.5s period)
- Blinking prompt uses `setInterval` toggle on `visible` flag, 800ms on/off

---

## Screen 2: In-Game HUD

```
┌────────────────────────────────────────────────┐  y=0
│  0 0 3                                         │  ← current score, 24px, white, x=20, y=48
│                                                │
│    ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░      │  ← far cloud layer (alpha=0.35, slow)
│                                                │
│         ░░░░░░░░░░░░░░░░░░░░░░░░░░░           │  ← near cloud layer (alpha=0.65, faster)
│                                                │
│  ┌──┐                                          │  ← top pipe (green, #74b849)
│  │  │                                          │
│  │  │                                          │
│  └──┘                                          │
│                                                │  ← gap (140px)
│  ┌──┐                                          │
│  │  │                                          │
│  │  │                                          │
│  │  │                                          │
│                                                │
│              👻                               │  ← Ghosty at x=100, rotated by velocity
│                                                │
│                          ┌──┐                  │  ← next pipe pair
│                          │  │                  │
│                          │  │                  │
│                          └──┘                  │
│                                                │
│                          ┌──┐                  │
│                          │  │                  │
├────────────────────────────────────────────────┤  y=576
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│  ← scrolling ground, h=64
└────────────────────────────────────────────────┘  y=640
│░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│  ← CRT scanline overlay (last layer)
```

**HUD elements**:

| Element       | Position         | Size  | Color   | Notes                          |
|---------------|------------------|-------|---------|--------------------------------|
| Score         | x=20, y=48       | 24px  | white   | Left-aligned, top of screen    |
| CRT overlay   | full canvas      | —     | black   | alpha=0.08, every 4px          |

**No pause button in v1** — simplicity is intentional for the retro feel.

---

## Screen 3: Game Over

```
┌────────────────────────────────────────────────┐  y=0
│  0 0 3                                         │  ← final score still visible in background
│                                                │
│    (frozen background — pipes and Ghosty       │
│     remain visible but stopped)                │
│                                                │
│                                                │
├ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┤  ← semi-transparent overlay rgba(0,0,0,0.55)
│                                                │
│                                                │  y=160
│         ┌──────────────────────────┐           │
│         │      GAME  OVER         │           │  ← 24px, white, centered x=240
│         └──────────────────────────┘           │
│                                                │
│                  💀                            │  ← Ghosty death frame, centered, y=260
│                                                │
│                                                │  y=340
│         ┌──────────────────────────┐           │
│         │   SCORE:  0 0 3         │           │  ← final score, 16px, white, centered
│         └──────────────────────────┘           │
│                                                │  y=390
│         ┌──────────────────────────┐           │
│         │   BEST:   0 0 4 2       │           │  ← high score, 16px, yellow (#ffd700), centered
│         └──────────────────────────┘           │
│                                                │
│                                                │  y=460
│         ┌──────────────────────────┐           │
│         │  ★ NEW BEST! ★          │           │  ← only shown if score > previous best, 10px
│         └──────────────────────────┘           │
│                                                │
│                                                │  y=530
│         PRESS SPACE OR TAP TO RETRY           │  ← 10px, white, blinking (0.8s)
│                                                │
├────────────────────────────────────────────────┤  y=576
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓│
└────────────────────────────────────────────────┘  y=640
```

**Game over elements**:

| Element         | Position          | Size  | Color     | Condition              |
|-----------------|-------------------|-------|-----------|------------------------|
| "GAME OVER"     | x=240, y=180      | 24px  | white     | Always                 |
| Ghosty (death)  | x=240, y=260      | 32px  | —         | Always                 |
| "SCORE: NNN"    | x=240, y=360      | 16px  | white     | Always                 |
| "BEST: NNN"     | x=240, y=410      | 16px  | `#ffd700` | Always                 |
| "★ NEW BEST! ★" | x=240, y=460      | 10px  | `#ffd700` | Only if new high score |
| Retry prompt    | x=240, y=540      | 10px  | white     | Blinking               |
| Dark overlay    | full canvas       | —     | rgba overlay | Always              |

---

## Typography Reference

| Use case         | Size  | Weight | Color     |
|------------------|-------|--------|-----------|
| Title / Game Over | 24px | normal | `#ffffff` |
| Score / Labels   | 16px  | normal | `#ffffff` |
| High score value | 16px  | normal | `#ffd700` |
| Prompts / small  | 10px  | normal | `#ffffff` |
| New best badge   | 10px  | normal | `#ffd700` |

All text uses `"Press Start 2P", monospace`. Text is rendered with `ctx.textAlign = 'center'` for centered elements and `'left'` for the in-game score.

---

## Transition Behaviour

| From       | To         | Trigger              | Animation                        |
|------------|------------|----------------------|----------------------------------|
| Menu       | Playing    | Flap input           | Instant — no transition          |
| Playing    | Game Over  | Collision            | Overlay fades in over ~300ms     |
| Game Over  | Menu       | Flap input           | Instant reset, back to menu      |
