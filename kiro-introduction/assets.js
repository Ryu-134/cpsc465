// assets.js — Parallel asset loader for Flappy Kiro.
// Loads all game assets concurrently and resolves with named references.
// Rejects with a descriptive Error if any asset fails to load.

/**
 * Loads a single image asset.
 * @param {string} src - Path to the image file.
 * @returns {Promise<HTMLImageElement>}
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
 * Loads a single audio asset.
 * @param {string} src - Path to the audio file.
 * @returns {Promise<HTMLAudioElement>}
 */
function loadAudio(src) {
  return new Promise((resolve, reject) => {
    const audio = new Audio();
    audio.addEventListener('canplaythrough', () => resolve(audio), { once: true });
    audio.addEventListener('error', () => reject(new Error(`Failed to load audio: ${src}`)), { once: true });
    audio.src = src;
  });
}

/**
 * Loads all game assets in parallel.
 * Resolves with { ghostyImg, jumpSound, gameOverSound }
 * Rejects with a descriptive Error if any asset fails.
 * @returns {Promise<{ ghostyImg: HTMLImageElement, jumpSound: HTMLAudioElement, gameOverSound: HTMLAudioElement }>}
 */
export async function loadAssets() {
  const [ghostyImg, jumpSound, gameOverSound] = await Promise.all([
    loadImage('assets/ghosty.png'),
    loadAudio('assets/jump.wav'),
    loadAudio('assets/game_over.wav'),
  ]);

  return { ghostyImg, jumpSound, gameOverSound };
}
