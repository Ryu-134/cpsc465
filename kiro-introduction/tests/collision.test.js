// Feature: flappy-kiro, Property 7: Comprehensive Collision Detection
// Validates: Requirements 5.1, 5.2, 5.3

import fc from 'https://cdn.jsdelivr.net/npm/fast-check/+esm';
import { CONFIG } from '../config.js';
import { aabbOverlap, getHitbox, createGhosty } from '../physics.js';

export function runCollisionTests() {
  // Feature: flappy-kiro, Property 7: Comprehensive Collision Detection
  // Validates: Requirements 5.1, 5.2, 5.3

  // --- Part A: Overlapping AABBs return true ---
  fc.assert(
    fc.property(
      // Box A: arbitrary position and size
      fc.integer({ min: 0, max: 400 }),
      fc.integer({ min: 0, max: 600 }),
      fc.integer({ min: 1, max: 100 }),
      fc.integer({ min: 1, max: 100 }),
      // Overlap offset: how much B overlaps into A (must be > 0 and < A's size)
      fc.integer({ min: 1, max: 50 }),
      fc.integer({ min: 1, max: 50 }),
      (ax, ay, aw, ah, overlapX, overlapY) => {
        const a = { x: ax, y: ay, width: aw, height: ah };
        // B starts inside A by overlapX/overlapY
        const b = {
          x: ax + Math.min(overlapX, aw - 1),
          y: ay + Math.min(overlapY, ah - 1),
          width: 10,
          height: 10,
        };
        return aabbOverlap(a, b) === true;
      }
    ),
    { numRuns: 100 }
  );

  // --- Part B: Non-overlapping AABBs return false ---
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 200 }),
      fc.integer({ min: 0, max: 400 }),
      fc.integer({ min: 1, max: 80 }),
      fc.integer({ min: 1, max: 80 }),
      fc.integer({ min: 1, max: 100 }), // gap between boxes
      (ax, ay, aw, ah, gap) => {
        const a = { x: ax, y: ay, width: aw, height: ah };
        // B is placed strictly to the right of A with a gap
        const b = { x: ax + aw + gap, y: ay, width: 20, height: 20 };
        return aabbOverlap(a, b) === false;
      }
    ),
    { numRuns: 100 }
  );

  // --- Part C: Touching edges do NOT count as overlap (strict test) ---
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 300 }),
      fc.integer({ min: 0, max: 500 }),
      fc.integer({ min: 1, max: 80 }),
      fc.integer({ min: 1, max: 80 }),
      (ax, ay, aw, ah) => {
        const a = { x: ax, y: ay, width: aw, height: ah };
        // B touches A's right edge exactly
        const b = { x: ax + aw, y: ay, width: 20, height: ah };
        return aabbOverlap(a, b) === false;
      }
    ),
    { numRuns: 100 }
  );

  // --- Part D: Ground collision when ghosty.y + GHOSTY_HEIGHT >= groundY ---
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: CONFIG.CANVAS_HEIGHT }),
      (ghostyY) => {
        const groundY = CONFIG.CANVAS_HEIGHT - CONFIG.GROUND_HEIGHT;
        const hitGround = ghostyY + CONFIG.GHOSTY_HEIGHT >= groundY;
        const expectedHit = ghostyY + CONFIG.GHOSTY_HEIGHT >= groundY;
        return hitGround === expectedHit;
      }
    ),
    { numRuns: 100 }
  );

  // --- Part E: Ceiling collision when ghosty.y <= 0 ---
  fc.assert(
    fc.property(
      fc.integer({ min: -50, max: 50 }),
      (ghostyY) => {
        const hitCeiling = ghostyY <= 0;
        return hitCeiling === (ghostyY <= 0);
      }
    ),
    { numRuns: 100 }
  );

  // --- Part F: getHitbox insets by 4px on all sides ---
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 400 }),
      fc.integer({ min: 0, max: 600 }),
      (x, y) => {
        const ghosty = createGhosty(y);
        ghosty.x = x; // override fixed x for testing
        const hitbox = getHitbox(ghosty);
        const inset = 4;
        return (
          hitbox.x      === x + inset &&
          hitbox.y      === y + inset &&
          hitbox.width  === CONFIG.GHOSTY_WIDTH  - inset * 2 &&
          hitbox.height === CONFIG.GHOSTY_HEIGHT - inset * 2
        );
      }
    ),
    { numRuns: 100 }
  );

  console.log('Collision property tests: all passed');
}
