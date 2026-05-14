import { CONFIG } from './config.js';

function readHighScore() {
  try {
    const stored = localStorage.getItem(CONFIG.LOCALSTORAGE_KEY);
    const parsed = parseInt(stored, 10);
    return isNaN(parsed) ? 0 : parsed;
  } catch (_) {
    return 0; // localStorage unavailable
  }
}

function writeHighScore(value) {
  try {
    localStorage.setItem(CONFIG.LOCALSTORAGE_KEY, String(value));
  } catch (_) {
    // localStorage unavailable — silently degrade
  }
}

export function createScoreTracker() {
  let score = 0;
  let highScore = readHighScore();

  return {
    get score()     { return score; },
    get highScore() { return highScore; },
    increment()  { score += 1; },
    finalise()   {
      if (score > highScore) {
        highScore = score;
        writeHighScore(score);
      }
    },
    reset() { score = 0; },
  };
}
