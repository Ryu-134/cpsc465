// Feature: flappy-kiro, Property 5: Pipe Gap Bounds Invariant
// Feature: flappy-kiro, Property 6: Pipe Scroll and Culling Invariant

import fc from 'https://cdn.jsdelivr.net/npm/fast-check/+esm';
import { CONFIG } from '../config.js';
import { createPipePool, spawnPipe, updatePipes, getPipeHitboxes } from '../pipes.js';

export function runPipesTests() {
  // Feature: flappy-kiro, Property 5: Pipe Gap Bounds Invariant
  // Validates: Requirements 4.2, 4.5
  fc.assert(
    fc.property(
      fc.integer({ min: 1, max: 50 }),
      (n) => {
        for (let i = 0; i < n; i++) {
          const pipe = spawnPipe();

          // gapTopY must be within [GAP_MIN_Y, GAP_MAX_Y]
          if (pipe.gapTopY < CONFIG.GAP_MIN_Y || pipe.gapTopY > CONFIG.GAP_MAX_Y) return false;

          // Gap height must equal exactly CONFIG.GAP_HEIGHT
          const [top, bottom] = getPipeHitboxes(pipe);
          const gapHeight = bottom.y - (top.y + top.height);
          if (Math.abs(gapHeight - CONFIG.GAP_HEIGHT) > 0.001) return false;
        }
        return true;
      }
    ),
    { numRuns: 100 }
  );

  // Feature: flappy-kiro, Property 6: Pipe Scroll and Culling Invariant
  // Validates: Requirements 4.3, 4.4
  fc.assert(
    fc.property(
      fc.float({ min: 1, max: 10, noNaN: true }), // currentSpeed
      fc.integer({ min: 1, max: 5 }),              // number of pipes to pre-populate
      (currentSpeed, numPipes) => {
        const pool = createPipePool();

        // Pre-populate with pipes at various on-screen x positions
        for (let i = 0; i < numPipes; i++) {
          const pipe = spawnPipe();
          pipe.x = CONFIG.PIPE_WIDTH + i * 100; // ensure all pipes are on-screen
          pool.pipes.push(pipe);
        }

        // Snapshot x positions before the update
        const prevXByRef = new Map();
        for (const pipe of pool.pipes) {
          prevXByRef.set(pipe, pipe.x);
        }

        // Use a large spawnInterval to prevent new spawns during this test
        updatePipes(pool, currentSpeed, CONFIG.BASE_SPAWN_INTERVAL * 10);

        // Every retained pipe must not be fully off-screen
        for (const pipe of pool.pipes) {
          if (pipe.x + CONFIG.PIPE_WIDTH <= 0) return false;
        }

        // Every retained pipe's x must have decreased by exactly currentSpeed
        for (const pipe of pool.pipes) {
          const prevX = prevXByRef.get(pipe);
          if (prevX === undefined) return false; // unexpected new pipe in pool
          if (Math.abs((prevX - currentSpeed) - pipe.x) > 0.001) return false;
        }

        return true;
      }
    ),
    { numRuns: 100 }
  );

  console.log('Pipes property tests: all passed');
}
