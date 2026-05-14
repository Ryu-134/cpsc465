// renderer.js — All canvas draw calls for Flappy Kiro.
// No game logic lives here. All constants come from CONFIG.
// Draw functions accept ctx as first argument and read from CONFIG.

import { CONFIG } from './config.js';

/**
 * Draws the solid sky background.
 * @param {CanvasRenderingContext2D} ctx
 */
export function drawBackground(ctx) {
  ctx.fillStyle = CONFIG.COLOR_SKY;
  ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
}

/**
 * Draws both parallax cloud layers.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number[]} cloudOffsets - x offset for each cloud layer
 */
export function drawClouds(ctx, cloudOffsets) {
  CONFIG.CLOUD_LAYERS.forEach((layer, i) => {
    ctx.save();
    ctx.globalAlpha = layer.alpha;
    ctx.fillStyle = '#ffffff';

    // Draw a repeating pattern of simple cloud shapes offset by cloudOffsets[i]
    const offset = cloudOffsets[i] % CONFIG.CANVAS_WIDTH;
    const cloudPositions = [
      { x: 60,  y: 80,  w: 80, h: 30 },
      { x: 220, y: 50,  w: 100, h: 35 },
      { x: 360, y: 100, w: 70,  h: 25 },
      { x: 500, y: 65,  w: 90,  h: 30 },
    ];

    for (const cloud of cloudPositions) {
      // Draw cloud at two positions to create seamless wrap
      for (const dx of [-CONFIG.CANVAS_WIDTH, 0, CONFIG.CANVAS_WIDTH]) {
        const cx = ((cloud.x - offset + dx) % CONFIG.CANVAS_WIDTH + CONFIG.CANVAS_WIDTH) % CONFIG.CANVAS_WIDTH;
        drawCloud(ctx, cx, cloud.y, cloud.w, cloud.h);
      }
    }

    ctx.restore();
  });
}

/**
 * Draws a simple rounded cloud shape.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 */
function drawCloud(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.6, w * 0.5, h * 0.4, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.3, y + h * 0.5, w * 0.3, h * 0.45, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.7, y + h * 0.5, w * 0.28, h * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draws all active pipe pairs.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Array<{x: number, gapTopY: number}>} pipes
 */
export function drawPipes(ctx, pipes) {
  for (const pipe of pipes) {
    // Top pipe
    ctx.fillStyle = CONFIG.COLOR_PIPE;
    ctx.fillRect(pipe.x, 0, CONFIG.PIPE_WIDTH, pipe.gapTopY);

    // Top pipe cap (darker, slightly wider)
    const capH = 16;
    const capOverhang = 4;
    ctx.fillStyle = CONFIG.COLOR_PIPE_DARK;
    ctx.fillRect(pipe.x - capOverhang, pipe.gapTopY - capH, CONFIG.PIPE_WIDTH + capOverhang * 2, capH);

    // Bottom pipe
    const bottomY = pipe.gapTopY + CONFIG.GAP_HEIGHT;
    const bottomH = CONFIG.CANVAS_HEIGHT - bottomY;
    ctx.fillStyle = CONFIG.COLOR_PIPE;
    ctx.fillRect(pipe.x, bottomY, CONFIG.PIPE_WIDTH, bottomH);

    // Bottom pipe cap
    ctx.fillStyle = CONFIG.COLOR_PIPE_DARK;
    ctx.fillRect(pipe.x - capOverhang, bottomY, CONFIG.PIPE_WIDTH + capOverhang * 2, capH);
  }
}

/**
 * Draws the scrolling ground strip.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} groundOffset - current scroll offset
 */
export function drawGround(ctx, groundOffset) {
  const groundY = CONFIG.CANVAS_HEIGHT - CONFIG.GROUND_HEIGHT;

  // Main ground fill
  ctx.fillStyle = CONFIG.COLOR_GROUND;
  ctx.fillRect(0, groundY, CONFIG.CANVAS_WIDTH, CONFIG.GROUND_HEIGHT);

  // Dark top edge
  ctx.fillStyle = CONFIG.COLOR_GROUND_DARK;
  ctx.fillRect(0, groundY, CONFIG.CANVAS_WIDTH, 4);

  // Scrolling tile marks
  ctx.fillStyle = CONFIG.COLOR_GROUND_DARK;
  const tileW = 40;
  const offset = groundOffset % tileW;
  for (let x = -offset; x < CONFIG.CANVAS_WIDTH; x += tileW) {
    ctx.fillRect(x, groundY + 8, 2, CONFIG.GROUND_HEIGHT - 12);
  }
}

/**
 * Draws Ghosty sprite with rotation applied around sprite center.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{x: number, y: number}} ghosty
 * @param {HTMLImageElement} img
 * @param {number} rotationDeg
 */
export function drawGhosty(ctx, ghosty, img, rotationDeg) {
  const cx = ghosty.x + CONFIG.GHOSTY_WIDTH / 2;
  const cy = ghosty.y + CONFIG.GHOSTY_HEIGHT / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotationDeg * Math.PI) / 180);
  ctx.drawImage(
    img,
    -CONFIG.GHOSTY_WIDTH / 2,
    -CONFIG.GHOSTY_HEIGHT / 2,
    CONFIG.GHOSTY_WIDTH,
    CONFIG.GHOSTY_HEIGHT
  );
  ctx.restore();
}

/**
 * Draws the in-game HUD (current score).
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} score
 */
export function drawHUD(ctx, score) {
  ctx.save();
  ctx.fillStyle = CONFIG.COLOR_SCORE;
  ctx.font = `${CONFIG.FONT_SIZE_LARGE} ${CONFIG.FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(String(score), 20, 20);
  ctx.restore();
}

/**
 * Draws the start screen.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} highScore
 * @param {boolean} promptVisible - controls blinking prompt visibility
 */
export function drawStartScreen(ctx, highScore, promptVisible = true) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Title
  ctx.fillStyle = '#ffffff';
  ctx.font = `${CONFIG.FONT_SIZE_LARGE} ${CONFIG.FONT_FAMILY}`;
  ctx.fillText('FLAPPY KIRO', CONFIG.CANVAS_WIDTH / 2, 160);

  // High score
  ctx.font = `${CONFIG.FONT_SIZE_MEDIUM} ${CONFIG.FONT_FAMILY}`;
  ctx.fillText(`BEST: ${highScore}`, CONFIG.CANVAS_WIDTH / 2, 320);

  // Blinking prompt
  if (promptVisible) {
    ctx.font = `${CONFIG.FONT_SIZE_SMALL} ${CONFIG.FONT_FAMILY}`;
    ctx.fillText('PRESS SPACE OR TAP TO PLAY', CONFIG.CANVAS_WIDTH / 2, 540);
  }

  ctx.restore();
}

/**
 * Draws the game over overlay screen.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} score
 * @param {number} highScore
 * @param {boolean} isNewBest
 * @param {boolean} promptVisible - controls blinking prompt visibility
 */
export function drawGameOverScreen(ctx, score, highScore, isNewBest = false, promptVisible = true) {
  ctx.save();

  // Semi-transparent overlay
  ctx.fillStyle = CONFIG.COLOR_OVERLAY_BG;
  ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // "GAME OVER" title
  ctx.fillStyle = '#ffffff';
  ctx.font = `${CONFIG.FONT_SIZE_LARGE} ${CONFIG.FONT_FAMILY}`;
  ctx.fillText('GAME OVER', CONFIG.CANVAS_WIDTH / 2, 180);

  // Final score
  ctx.font = `${CONFIG.FONT_SIZE_MEDIUM} ${CONFIG.FONT_FAMILY}`;
  ctx.fillText(`SCORE: ${score}`, CONFIG.CANVAS_WIDTH / 2, 360);

  // High score
  ctx.fillStyle = '#ffd700';
  ctx.fillText(`BEST: ${highScore}`, CONFIG.CANVAS_WIDTH / 2, 410);

  // New best badge
  if (isNewBest) {
    ctx.font = `${CONFIG.FONT_SIZE_SMALL} ${CONFIG.FONT_FAMILY}`;
    ctx.fillText('\u2605 NEW BEST! \u2605', CONFIG.CANVAS_WIDTH / 2, 460);
  }

  // Blinking retry prompt
  if (promptVisible) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `${CONFIG.FONT_SIZE_SMALL} ${CONFIG.FONT_FAMILY}`;
    ctx.fillText('PRESS SPACE OR TAP TO RETRY', CONFIG.CANVAS_WIDTH / 2, 540);
  }

  ctx.restore();
}

/**
 * Draws the CRT scanline overlay as a post-processing layer.
 * @param {CanvasRenderingContext2D} ctx
 */
export function drawScanlineOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${CONFIG.SCANLINE_ALPHA})`;
  for (let y = 0; y < CONFIG.CANVAS_HEIGHT; y += CONFIG.SCANLINE_SPACING) {
    ctx.fillRect(0, y, CONFIG.CANVAS_WIDTH, 1);
  }
  ctx.restore();
}

/**
 * Draws an error screen with a descriptive message.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} message
 */
export function drawErrorScreen(ctx, message) {
  ctx.save();

  // Dark background
  ctx.fillStyle = '#1a0000';
  ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Error title
  ctx.fillStyle = '#ff4444';
  ctx.font = `${CONFIG.FONT_SIZE_MEDIUM} ${CONFIG.FONT_FAMILY}`;
  ctx.fillText('LOAD ERROR', CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT / 2 - 40);

  // Error message (word-wrap manually for long messages)
  ctx.fillStyle = '#ffffff';
  ctx.font = `${CONFIG.FONT_SIZE_SMALL} ${CONFIG.FONT_FAMILY}`;
  const maxWidth = CONFIG.CANVAS_WIDTH - 40;
  wrapText(ctx, message, CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT / 2 + 20, maxWidth, 20);

  ctx.restore();
}

/**
 * Helper to wrap long text across multiple lines.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text
 * @param {number} x
 * @param {number} y
 * @param {number} maxWidth
 * @param {number} lineHeight
 */
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = word;
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) ctx.fillText(line, x, currentY);
}
