import { CONFIG } from './config.js';

// Ghosty data shape: { x, y, vy }

export function createGhosty(startY) {
  return {
    x:  CONFIG.GHOSTY_X,
    y:  startY,
    vy: 0,
  };
}

// applyGravity — one tick of physics
export function applyGravity(ghosty) {
  ghosty.vy = Math.min(ghosty.vy + CONFIG.GRAVITY, CONFIG.TERMINAL_VELOCITY);
  ghosty.y += ghosty.vy;
}

export function flap(ghosty) {
  ghosty.vy = CONFIG.FLAP_VELOCITY; // negative = upward
}

export function getRotationDeg(vy) {
  const t = (vy - CONFIG.FLAP_VELOCITY) /
            (CONFIG.TERMINAL_VELOCITY - CONFIG.FLAP_VELOCITY);
  const clamped = Math.max(0, Math.min(1, t));
  return CONFIG.MAX_TILT_UP_DEG +
         clamped * (CONFIG.MAX_TILT_DOWN_DEG - CONFIG.MAX_TILT_UP_DEG);
}

export function getHitbox(ghosty) {
  const inset = 4;
  return {
    x:      ghosty.x + inset,
    y:      ghosty.y + inset,
    width:  CONFIG.GHOSTY_WIDTH  - inset * 2,
    height: CONFIG.GHOSTY_HEIGHT - inset * 2,
  };
}

export function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.width  &&
    a.x + a.width  > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}
