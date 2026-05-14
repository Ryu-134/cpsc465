// config.js — ALL tunable constants for Flappy Kiro.
// No other module may define numeric or string literals that represent
// tunable parameters. Import CONFIG and reference keys by name.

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
  DIFFICULTY_STEP:      10,
  SPEED_INCREMENT:       0.5,
  INTERVAL_DECREMENT:   20,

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
  COLOR_SKY:         '#5c94fc',
  COLOR_PIPE:        '#74b849',
  COLOR_PIPE_DARK:   '#4a7a2e',
  COLOR_GROUND:      '#ded895',
  COLOR_GROUND_DARK: '#bfb76b',
  COLOR_SCORE:       '#ffffff',
  COLOR_OVERLAY_BG:  'rgba(0,0,0,0.55)',

  // Font
  FONT_FAMILY:      '"Press Start 2P", monospace',
  FONT_SIZE_LARGE:  '24px',
  FONT_SIZE_MEDIUM: '16px',
  FONT_SIZE_SMALL:  '10px',
});
