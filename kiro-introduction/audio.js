// audio.js — Sound manager for Flappy Kiro.
// Wraps HTMLAudioElement instances passed in from assets.js.
// No CONFIG constants are used here — audio behaviour has no tunable parameters.

/**
 * Creates an audio manager wrapping the provided HTMLAudioElement instances.
 * Each play method resets currentTime to 0 before calling play(), so rapid
 * re-triggers restart the clip rather than stacking overlapping instances.
 * The play() promise is silently swallowed to handle autoplay policy rejections.
 *
 * @param {HTMLAudioElement} jumpSound
 * @param {HTMLAudioElement} gameOverSound
 * @returns {{ playJump: () => void, playGameOver: () => void }}
 */
export function createAudioManager(jumpSound, gameOverSound) {
  function playSound(audio) {
    audio.currentTime = 0;
    audio.play().catch(() => {}); // silently handle autoplay policy rejections
  }

  return {
    playJump()     { playSound(jumpSound); },
    playGameOver() { playSound(gameOverSound); },
  };
}
