// input.js — Input normalisation for Flappy Kiro.
// Attaches keyboard and pointer event listeners and normalises them
// into a single onFlap callback. Returns a cleanup function.

/**
 * Attaches keydown (Space) and pointerdown (canvas) listeners.
 * Calls onFlap() on each qualifying input event.
 * The per-frame deduplication guard (lastFlapThisFrame) is managed
 * by the caller in main.js — this module fires onFlap synchronously.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {() => void} onFlap
 * @returns {() => void} cleanup function that removes all attached listeners
 */
export function attachInputListeners(canvas, onFlap) {
  function onKey(e) {
    if (e.code === 'Space') {
      e.preventDefault(); // prevent page scroll
      onFlap();
    }
  }

  function onPointer() {
    onFlap();
  }

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', onPointer);

  return function cleanup() {
    window.removeEventListener('keydown', onKey);
    canvas.removeEventListener('pointerdown', onPointer);
  };
}
