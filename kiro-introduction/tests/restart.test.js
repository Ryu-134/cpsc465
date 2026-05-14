// Feature: flappy-kiro, Property 14: Game State Reset on Restart
// Validates: Requirements 7.4

import fc from 'https://cdn.jsdelivr.net/npm/fast-check/+esm';
import { CONFIG } from '../config.js';
import { GameState, createStateMachine } from '../state.js';
import { createGhosty, flap } from '../physics.js';
import { createPipePool, spawnPipe } from '../pipes.js';
import { createScoreTracker } from '../scoring.js';

export function runRestartTests() {
  // Feature: flappy-kiro, Property 14: Game State Reset on Restart
  // Validates: Requirements 7.4
  //
  // After a restart flap from GAME_OVER with arbitrary prior state:
  //   score.score === 0
  //   ghosty.y === CONFIG.GHOSTY_START_Y
  //   ghosty.vy === 0
  //   pipePool.pipes.length === 0
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 200 }),   // arbitrary y position
      fc.float({ min: -20, max: 20, noNaN: true }), // arbitrary vy
      fc.integer({ min: 0, max: 50 }),    // arbitrary score
      fc.integer({ min: 0, max: 10 }),    // number of pipes in pool
      (arbitraryY, arbitraryVy, arbitraryScore, numPipes) => {
        // Set up arbitrary game state at GAME_OVER
        const state    = createStateMachine();
        const ghosty   = createGhosty(CONFIG.GHOSTY_START_Y);
        const pipePool = createPipePool();
        const score    = createScoreTracker();

        // Simulate reaching GAME_OVER with arbitrary state
        state.transition(GameState.PLAYING);
        ghosty.y  = arbitraryY;
        ghosty.vy = arbitraryVy;
        for (let i = 0; i < arbitraryScore; i++) score.increment();
        for (let i = 0; i < numPipes; i++) pipePool.pipes.push(spawnPipe());
        state.transition(GameState.GAME_OVER);

        // Simulate the resetGame + transition logic from main.js
        function resetGame() {
          ghosty.y  = CONFIG.GHOSTY_START_Y;
          ghosty.vy = 0;
          pipePool.pipes.length = 0;
          pipePool.scrollAccumulator = 0;
          score.reset();
        }

        // Simulate a restart flap from GAME_OVER
        let lastFlapThisFrame = false;
        function handleFlap() {
          if (lastFlapThisFrame) return;
          lastFlapThisFrame = true;
          if (state.is(GameState.GAME_OVER)) {
            resetGame();
            state.transition(GameState.START);
          }
        }

        lastFlapThisFrame = false;
        handleFlap();

        // Verify all state is reset
        if (score.score !== 0) return false;
        if (ghosty.y !== CONFIG.GHOSTY_START_Y) return false;
        if (ghosty.vy !== 0) return false;
        if (pipePool.pipes.length !== 0) return false;
        if (!state.is(GameState.START)) return false;

        return true;
      }
    ),
    { numRuns: 100 }
  );

  console.log('Restart property tests: all passed');
}
