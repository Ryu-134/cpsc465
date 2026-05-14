// Feature: flappy-kiro, Property 8: Score Increments Exactly Once Per Pipe Passed
// Feature: flappy-kiro, Property 9: High Score Persistence Round-Trip

import fc from 'https://cdn.jsdelivr.net/npm/fast-check/+esm';
import { CONFIG } from '../config.js';
import { createScoreTracker } from '../scoring.js';

export function runScoringTests() {
  // Feature: flappy-kiro, Property 8: Score Increments Exactly Once Per Pipe Passed
  // Validates: Requirements 6.1
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 100 }),
      (n) => {
        const tracker = createScoreTracker();
        for (let i = 0; i < n; i++) {
          tracker.increment();
        }
        return tracker.score === n;
      }
    ),
    { numRuns: 100 }
  );

  // Feature: flappy-kiro, Property 9: High Score Persistence Round-Trip
  // Validates: Requirements 6.3, 6.4
  // For s > storedHighScore: finalise() writes s, new tracker reads it back
  // For s <= storedHighScore: localStorage unchanged
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 50 }),  // initial stored high score
      fc.integer({ min: 0, max: 100 }), // session score
      (storedHighScore, sessionScore) => {
        // Set up initial stored high score
        try {
          localStorage.setItem(CONFIG.LOCALSTORAGE_KEY, String(storedHighScore));
        } catch (_) {
          return true; // localStorage unavailable, skip
        }

        const tracker = createScoreTracker();
        // Increment to reach sessionScore
        for (let i = 0; i < sessionScore; i++) {
          tracker.increment();
        }
        tracker.finalise();

        // Create a new tracker to read back the persisted value
        const tracker2 = createScoreTracker();

        if (sessionScore > storedHighScore) {
          // Should have written sessionScore
          return tracker2.highScore === sessionScore;
        } else {
          // Should not have changed the stored value
          return tracker2.highScore === storedHighScore;
        }
      }
    ),
    { numRuns: 100 }
  );

  // Clean up localStorage after tests to avoid polluting other tests
  try { localStorage.removeItem(CONFIG.LOCALSTORAGE_KEY); } catch (_) {}

  console.log('Scoring property tests: all passed');
}
