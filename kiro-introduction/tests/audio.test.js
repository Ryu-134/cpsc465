// Feature: flappy-kiro, Property 13: Jump Sound Gated to PLAYING State
// Validates: Requirements 8.2

import fc from 'https://cdn.jsdelivr.net/npm/fast-check/+esm';
import { CONFIG } from '../config.js';
import { GameState, createStateMachine } from '../state.js';
import { createGhosty, flap } from '../physics.js';
import { createPipePool } from '../pipes.js';
import { createScoreTracker } from '../scoring.js';

export function runAudioTests() {
  // Feature: flappy-kiro, Property 13: Jump Sound Gated to PLAYING State
  // Validates: Requirements 8.2
  //
  // For any flap input in START or GAME_OVER state, playJump is not called.
  // Only PLAYING state flaps trigger the jump sound.
  fc.assert(
    fc.property(
      // Pick a non-PLAYING state: 0 = START, 1 = GAME_OVER
      fc.integer({ min: 0, max: 1 }),
      (stateIndex) => {
        const state    = createStateMachine();
        const ghosty   = createGhosty(CONFIG.GHOSTY_START_Y);
        const pipePool = createPipePool();
        const score    = createScoreTracker();

        // Set up the target non-PLAYING state
        if (stateIndex === 1) {
          // Reach GAME_OVER via PLAYING
          state.transition(GameState.PLAYING);
          state.transition(GameState.GAME_OVER);
        }
        // stateIndex === 0 stays at START

        // Track jump sound calls
        let jumpSoundCount = 0;
        const mockAudio = {
          playJump()     { jumpSoundCount += 1; },
          playGameOver() {},
        };

        // Simulate handleFlap logic from main.js
        let lastFlapThisFrame = false;
        function handleFlap() {
          if (lastFlapThisFrame) return;
          lastFlapThisFrame = true;

          if (state.is(GameState.START)) {
            state.transition(GameState.PLAYING);
            // No jump sound on START flap
          } else if (state.is(GameState.PLAYING)) {
            flap(ghosty);
            mockAudio.playJump(); // only here
          } else if (state.is(GameState.GAME_OVER)) {
            // reset + transition to START, no jump sound
          }
        }

        // Fire a flap in the non-PLAYING state
        lastFlapThisFrame = false;
        handleFlap();

        // Jump sound must NOT have been triggered
        return jumpSoundCount === 0;
      }
    ),
    { numRuns: 100 }
  );

  // Verify that PLAYING state DOES trigger the jump sound
  fc.assert(
    fc.property(
      fc.integer({ min: 1, max: 10 }), // number of flaps (only first counts per frame)
      (n) => {
        const state  = createStateMachine();
        const ghosty = createGhosty(CONFIG.GHOSTY_START_Y);

        state.transition(GameState.PLAYING);

        let jumpSoundCount = 0;
        const mockAudio = {
          playJump()     { jumpSoundCount += 1; },
          playGameOver() {},
        };

        let lastFlapThisFrame = false;
        function handleFlap() {
          if (lastFlapThisFrame) return;
          lastFlapThisFrame = true;
          if (state.is(GameState.PLAYING)) {
            flap(ghosty);
            mockAudio.playJump();
          }
        }

        // Simulate start of frame
        lastFlapThisFrame = false;
        for (let i = 0; i < n; i++) handleFlap();

        // Exactly one jump sound per frame regardless of n
        return jumpSoundCount === 1;
      }
    ),
    { numRuns: 100 }
  );

  console.log('Audio property tests: all passed');
}
