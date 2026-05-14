// Feature: flappy-kiro, Property 1: Gravity and Terminal Velocity Invariant
// Feature: flappy-kiro, Property 2: Flap Overrides Velocity
// Feature: flappy-kiro, Property 3: Sprite Rotation is Monotone with Velocity

import fc from 'https://cdn.jsdelivr.net/npm/fast-check/+esm';
import { CONFIG } from '../config.js';
import { createGhosty, applyGravity, flap, getRotationDeg } from '../physics.js';

export function runPhysicsTests() {
  // Feature: flappy-kiro, Property 1: Gravity and Terminal Velocity Invariant
  // Validates: Requirements 3.1, 3.4
  fc.assert(
    fc.property(
      fc.float({ min: -20, max: 20, noNaN: true }),
      fc.integer({ min: 1, max: 200 }),
      (initialVy, ticks) => {
        const ghosty = createGhosty(CONFIG.GHOSTY_START_Y);
        ghosty.vy = initialVy;
        let prevVy = ghosty.vy;
        for (let i = 0; i < ticks; i++) {
          applyGravity(ghosty);
          // vy must be non-decreasing (gravity only accelerates downward)
          if (ghosty.vy < prevVy) return false;
          prevVy = ghosty.vy;
        }
        return ghosty.vy <= CONFIG.TERMINAL_VELOCITY;
      }
    ),
    { numRuns: 100 }
  );

  // Feature: flappy-kiro, Property 2: Flap Overrides Velocity
  // Validates: Requirements 3.2
  fc.assert(
    fc.property(
      fc.float({ min: -20, max: 20, noNaN: true }),
      (initialVy) => {
        const ghosty = createGhosty(CONFIG.GHOSTY_START_Y);
        ghosty.vy = initialVy;
        flap(ghosty);
        return ghosty.vy === CONFIG.FLAP_VELOCITY;
      }
    ),
    { numRuns: 100 }
  );

  // Feature: flappy-kiro, Property 3: Sprite Rotation is Monotone with Velocity
  // Validates: Requirements 3.3
  fc.assert(
    fc.property(
      fc.float({ min: -20, max: 20, noNaN: true }),
      fc.float({ min: -20, max: 20, noNaN: true }),
      (v1, v2) => {
        // Ensure v1 < v2
        if (v1 >= v2) return true; // skip equal/reversed pairs
        const r1 = getRotationDeg(v1);
        const r2 = getRotationDeg(v2);
        // Monotone: higher vy → equal or greater rotation
        if (r1 > r2) return false;
        // Clamped within bounds
        if (r1 < CONFIG.MAX_TILT_UP_DEG || r1 > CONFIG.MAX_TILT_DOWN_DEG) return false;
        if (r2 < CONFIG.MAX_TILT_UP_DEG || r2 > CONFIG.MAX_TILT_DOWN_DEG) return false;
        return true;
      }
    ),
    { numRuns: 100 }
  );

  console.log('Physics property tests: all passed');
}
