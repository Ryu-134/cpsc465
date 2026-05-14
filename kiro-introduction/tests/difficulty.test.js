// Feature: flappy-kiro, Property 10: Difficulty Formula Correctness
// Feature: flappy-kiro, Property 12: Responsive Scale Preserves Aspect Ratio
// Validates: Requirements 10.1, 10.2, 10.3, 11.1, 11.3

import fc from 'https://cdn.jsdelivr.net/npm/fast-check/+esm';
import { CONFIG } from '../config.js';
import { computeDifficulty, computeScale } from '../main.js';

export function runDifficultyTests() {
  // Feature: flappy-kiro, Property 10: Difficulty Formula Correctness
  // Validates: Requirements 10.1, 10.2, 10.3
  //
  // For any s >= 0, computeDifficulty(s) returns:
  //   speed    in [BASE_PIPE_SPEED, MAX_PIPE_SPEED]
  //   interval in [MIN_SPAWN_INTERVAL, BASE_SPAWN_INTERVAL]
  // matching the exact formula.
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 10000 }),
      (s) => {
        const { speed, interval } = computeDifficulty(s);
        const level = Math.floor(s / CONFIG.DIFFICULTY_STEP);

        // Verify exact formula
        const expectedSpeed = Math.min(
          CONFIG.BASE_PIPE_SPEED + level * CONFIG.SPEED_INCREMENT,
          CONFIG.MAX_PIPE_SPEED
        );
        const expectedInterval = Math.max(
          CONFIG.BASE_SPAWN_INTERVAL - level * CONFIG.INTERVAL_DECREMENT,
          CONFIG.MIN_SPAWN_INTERVAL
        );

        if (Math.abs(speed - expectedSpeed) > 0.0001) return false;
        if (Math.abs(interval - expectedInterval) > 0.0001) return false;

        // Verify bounds
        if (speed < CONFIG.BASE_PIPE_SPEED || speed > CONFIG.MAX_PIPE_SPEED) return false;
        if (interval < CONFIG.MIN_SPAWN_INTERVAL || interval > CONFIG.BASE_SPAWN_INTERVAL) return false;

        return true;
      }
    ),
    { numRuns: 100 }
  );

  // Feature: flappy-kiro, Property 12: Responsive Scale Preserves Aspect Ratio
  // Validates: Requirements 11.1, 11.3
  //
  // For any (vw, vh) with vw > 0 and vh > 0:
  //   s * CANVAS_WIDTH  <= vw
  //   s * CANVAS_HEIGHT <= vh
  //   s is the largest such value (fills as much viewport as possible)
  fc.assert(
    fc.property(
      fc.integer({ min: 1, max: 4000 }), // viewport width
      fc.integer({ min: 1, max: 4000 }), // viewport height
      (vw, vh) => {
        const s = computeScale(vw, vh);

        // Canvas must fit within viewport
        if (s * CONFIG.CANVAS_WIDTH > vw + 0.001) return false;
        if (s * CONFIG.CANVAS_HEIGHT > vh + 0.001) return false;

        // s must be the largest such value:
        // A slightly larger scale should overflow at least one dimension
        const epsilon = 0.001;
        const sBigger = s + epsilon;
        const fitsW = sBigger * CONFIG.CANVAS_WIDTH <= vw + 0.001;
        const fitsH = sBigger * CONFIG.CANVAS_HEIGHT <= vh + 0.001;
        // At least one dimension should overflow with a larger scale
        // (unless s is already very small, in which case both still fit — acceptable)
        // The key invariant is that s = min(vw/W, vh/H)
        const expectedS = Math.min(vw / CONFIG.CANVAS_WIDTH, vh / CONFIG.CANVAS_HEIGHT);
        if (Math.abs(s - expectedS) > 0.0001) return false;

        return true;
      }
    ),
    { numRuns: 100 }
  );

  console.log('Difficulty and scale property tests: all passed');
}
