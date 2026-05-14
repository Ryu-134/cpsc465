// main.js — Entry point and game loop for Flappy Kiro.
// Wires all modules together and drives the requestAnimationFrame loop.

import { CONFIG } from './config.js';
import { GameState, createStateMachine } from './state.js';
import { loadAssets } from './assets.js';
import { createGhosty, applyGravity, flap, getRotationDeg, getHitbox, aabbOverlap } from './physics.js';
import { createPipePool, updatePipes, getPipeHitboxes } from './pipes.js';
import { createScoreTracker } from './scoring.js';
import { createAudioManager } from './audio.js';
import { attachInputListeners } from './input.js';
import {
  drawBackground,
  drawClouds,
  drawPipes,
  drawGround,
  drawGhosty,
  drawHUD,
  drawStartScreen,
  drawGameOverScreen,
  drawScanlineOverlay,
  drawErrorScreen,
} from './renderer.js';

// ---------------------------------------------------------------------------
// Difficulty and scale helpers (exported for property tests)
// ---------------------------------------------------------------------------

/**
 * Computes current pipe speed and spawn interval from score.
 * @param {number} score
 * @returns {{ speed: number, interval: number }}
 */
export function computeDifficulty(score) {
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

/**
 * Computes the CSS scale factor to fit the canvas in the viewport
 * while preserving the 480×640 aspect ratio.
 * @param {number} viewportW
 * @param {number} viewportH
 * @returns {number}
 */
export function computeScale(viewportW, viewportH) {
  return Math.min(
    viewportW  / CONFIG.CANVAS_WIDTH,
    viewportH / CONFIG.CANVAS_HEIGHT
  );
}

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

if (!ctx) {
  document.body.innerHTML = '<p style="color:white;font-family:monospace;padding:20px">Error: Canvas 2D context unavailable.</p>';
  throw new Error('Canvas 2D context unavailable');
}

// Apply responsive scaling
function applyScale() {
  const s = computeScale(window.innerWidth, window.innerHeight);
  canvas.style.transform = `scale(${s})`;
}
window.addEventListener('resize', applyScale);
applyScale();

// ---------------------------------------------------------------------------
// Game state
// ---------------------------------------------------------------------------

const state      = createStateMachine();
const ghosty     = createGhosty(CONFIG.GHOSTY_START_Y);
const pipePool   = createPipePool();
const score      = createScoreTracker();

// Scroll offsets
const cloudOffsets = CONFIG.CLOUD_LAYERS.map(() => 0);
let groundOffset = 0;

// Per-frame flap guard
let lastFlapThisFrame = false;

// Blinking prompt state
let promptVisible = true;
setInterval(() => { promptVisible = !promptVisible; }, 800);

// Track whether the last game over was a new best (set before finalise() updates highScore)
let lastSessionWasNewBest = false;

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------

function handleFlap() {
  if (lastFlapThisFrame) return;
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

function resetGame() {
  ghosty.y  = CONFIG.GHOSTY_START_Y;
  ghosty.vy = 0;
  pipePool.pipes.length = 0;
  pipePool.scrollAccumulator = 0;
  score.reset();
}

// ---------------------------------------------------------------------------
// Game loop
// ---------------------------------------------------------------------------

let audio; // set after assets load

function gameLoop() {
  lastFlapThisFrame = false; // 1. reset per-frame guard

  if (state.is(GameState.PLAYING)) {
    // 2. Physics
    applyGravity(ghosty);

    // 2b. Pipes + scoring
    const { speed, interval } = computeDifficulty(score.score);
    const scoredPipes = updatePipes(pipePool, speed, interval);
    scoredPipes.forEach(() => score.increment());

    // 3. Collision detection
    const hitbox    = getHitbox(ghosty);
    const groundY   = CONFIG.CANVAS_HEIGHT - CONFIG.GROUND_HEIGHT;
    const hitPipe   = pipePool.pipes.some(pipe =>
      getPipeHitboxes(pipe).some(box => aabbOverlap(hitbox, box))
    );
    const hitGround  = ghosty.y + CONFIG.GHOSTY_HEIGHT >= groundY;
    const hitCeiling = ghosty.y <= 0;

    if (hitPipe || hitGround || hitCeiling) {
      // 4. State transition
      lastSessionWasNewBest = score.score > score.highScore;
      score.finalise();
      audio.playGameOver();
      state.transition(GameState.GAME_OVER);
    }

    // 5. Advance scroll offsets (reuse speed from step 2b)
    CONFIG.CLOUD_LAYERS.forEach((layer, i) => {
      cloudOffsets[i] = (cloudOffsets[i] + layer.speed) % CONFIG.CANVAS_WIDTH;
    });
    groundOffset = (groundOffset + speed) % (CONFIG.CANVAS_WIDTH * 2);
  }

  // 6. Render (painter's algorithm)
  drawBackground(ctx);
  drawClouds(ctx, cloudOffsets);
  drawPipes(ctx, pipePool.pipes);
  drawGround(ctx, groundOffset);

  const rotationDeg = getRotationDeg(ghosty.vy);
  drawGhosty(ctx, ghosty, ghostyImg, rotationDeg);

  if (state.is(GameState.PLAYING)) {
    drawHUD(ctx, score.score);
  } else if (state.is(GameState.START)) {
    drawHUD(ctx, score.score);
    drawStartScreen(ctx, score.highScore, promptVisible);
  } else if (state.is(GameState.GAME_OVER)) {
    drawHUD(ctx, score.score);
    drawGameOverScreen(ctx, score.score, score.highScore, lastSessionWasNewBest, promptVisible);
  }

  drawScanlineOverlay(ctx);

  // 7. Schedule next frame
  requestAnimationFrame(gameLoop);
}

// ---------------------------------------------------------------------------
// Asset loading and startup
// ---------------------------------------------------------------------------

// ghostyImg is declared here so gameLoop can reference it after assets load
let ghostyImg = null;

loadAssets()
  .then(({ ghostyImg: img, jumpSound, gameOverSound }) => {
    ghostyImg = img;
    audio = createAudioManager(jumpSound, gameOverSound);
    attachInputListeners(canvas, handleFlap);
    requestAnimationFrame(gameLoop);
  })
  .catch((err) => {
    drawErrorScreen(ctx, err.message);
  });
