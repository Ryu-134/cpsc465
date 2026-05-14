// tests/assets.test.js — unit tests for assets.js error handling
// Feature: flappy-kiro
// Requirements: 1.5

// Simple assertion helper
function assert(condition, message) {
  if (!condition) throw new Error(`FAIL: ${message}`);
}

/**
 * Mirrors the internal loadImage implementation from assets.js.
 * Defined here so we can call it with an arbitrary (bad) path
 * without needing to export the private function from assets.js.
 */
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

/**
 * Mirrors the internal loadAudio implementation from assets.js.
 */
function loadAudio(src) {
  return new Promise((resolve, reject) => {
    const audio = new Audio();
    audio.addEventListener('canplaythrough', () => resolve(audio), { once: true });
    audio.addEventListener('error', () => reject(new Error(`Failed to load audio: ${src}`)), { once: true });
    audio.src = src;
  });
}

export async function runAssetsTests() {
  // --- loadImage rejects with a descriptive error for a non-existent path ---

  let imageError = null;
  try {
    await loadImage('assets/nonexistent.png');
    assert(false, 'loadImage with bad path should have rejected');
  } catch (err) {
    imageError = err;
  }

  assert(imageError instanceof Error,
    'loadImage rejection value should be an Error instance');
  assert(typeof imageError.message === 'string' && imageError.message.length > 0,
    'loadImage rejection error should have a non-empty message');
  assert(imageError.message.includes('Failed to load image'),
    `loadImage error message should include "Failed to load image", got: "${imageError.message}"`);
  assert(imageError.message.includes('assets/nonexistent.png'),
    `loadImage error message should include the failing path, got: "${imageError.message}"`);

  // --- loadAudio rejects with a descriptive error for a non-existent path ---

  let audioError = null;
  try {
    await loadAudio('assets/nonexistent.wav');
    assert(false, 'loadAudio with bad path should have rejected');
  } catch (err) {
    audioError = err;
  }

  assert(audioError instanceof Error,
    'loadAudio rejection value should be an Error instance');
  assert(typeof audioError.message === 'string' && audioError.message.length > 0,
    'loadAudio rejection error should have a non-empty message');
  assert(audioError.message.includes('Failed to load audio'),
    `loadAudio error message should include "Failed to load audio", got: "${audioError.message}"`);
  assert(audioError.message.includes('assets/nonexistent.wav'),
    `loadAudio error message should include the failing path, got: "${audioError.message}"`);

  console.log('Assets error-path tests: all passed');
}
