// Feature: flappy-kiro, Property 4: One Flap Per Frame
// Validates: Requirements 2.4

import fc from 'https://cdn.jsdelivr.net/npm/fast-check/+esm';
import { CONFIG } from '../config.js';
import { createGhosty, flap } from '../physics.js';
import { GameState, createStateMachine } from '../state.js';

export function runInputTests() {
  // Feature: flappy-kiro, Property 4: One Flap Per Frame
  // Validates: Requirements 2.4
  //
  // For any n >= 1 flap inputs within a single frame during PLAYING state,
  // ghosty.vy === CONFIG.FLAP_VELOCITY and the jump sound is triggered exactly once.
  //
  // We simulate the per-frame deduplication guard from main.js here:
  // lastFlapThisFrame is reset at the start of each frame, and handleFlap
  // checks it before applying a flap.
  fc.assert(
    fc.property(
      fc.integer({ min: 1, max: 20 }), // n flap inputs in one frame
      (n) => {
        const state = createStateMachine();
        state.transition(GameState.PLAYING);

        const ghosty = createGhosty(CONFIG.GHOSTY_START_Y);
        ghosty.vy = CONFIG.TERMINAL_VELOCITY; // start at max downward velocity

        let lastFlapThisFrame = false;
        let jumpSoundCount = 0;

        // Simulate the handleFlap logic from main.js
        function handleFlap() {
          if (lastFlapThisFrame) return;
          lastFlapThisFrame = true;

          if (state.is(GameState.PLAYING)) {
            flap(ghosty);
            jumpSoundCount += 1;
          }
        }

        // Simulate start of frame: reset guard
        lastFlapThisFrame = false;

        // Fire n flap inputs in the same frame
        for (let i = 0; i < n; i++) {
          handleFlap();
        }

        // Regardless of n, velocity must equal FLAP_VELOCITY (not n * FLAP_VELOCITY)
        if (ghosty.vy !== CONFIG.FLAP_VELOCITY) return false;

        // Jump sound must have been triggered exactly once
        if (jumpSoundCount !== 1) return false;

        return true;
      }
    ),
    { numRuns: 100 }
  );

  console.log('Input property tests: all passed');
}
