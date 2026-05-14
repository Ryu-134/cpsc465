// Feature: flappy-kiro, Property 11: Cloud Layer Ordering Invariant
// Validates: Requirements 9.4, 9.5

import fc from 'https://cdn.jsdelivr.net/npm/fast-check/+esm';
import { CONFIG } from '../config.js';

export function runRendererTests() {
  // Feature: flappy-kiro, Property 11: Cloud Layer Ordering Invariant
  // Validates: Requirements 9.4, 9.5
  //
  // For any two cloud layers A (foreground) and B (background):
  //   A.speed > B.speed
  //   A.alpha > B.alpha
  //   0 < layer.alpha < 1.0 for all layers
  //
  // This property tests the CONFIG.CLOUD_LAYERS definition directly,
  // since the renderer reads from CONFIG and the invariant must hold there.
  fc.assert(
    fc.property(
      // Generate arbitrary pairs of indices into CLOUD_LAYERS
      fc.integer({ min: 0, max: CONFIG.CLOUD_LAYERS.length - 1 }),
      fc.integer({ min: 0, max: CONFIG.CLOUD_LAYERS.length - 1 }),
      (i, j) => {
        const layers = CONFIG.CLOUD_LAYERS;

        // All layers must have alpha strictly between 0 and 1
        for (const layer of layers) {
          if (layer.alpha <= 0 || layer.alpha >= 1.0) return false;
          if (layer.speed <= 0) return false;
        }

        // If i < j, layer i is background and layer j is foreground
        // (layers are ordered background-first in CONFIG.CLOUD_LAYERS)
        if (i === j) return true; // same layer, skip ordering check

        const bg = layers[Math.min(i, j)];
        const fg = layers[Math.max(i, j)];

        // Foreground must be faster and more opaque than background
        return fg.speed > bg.speed && fg.alpha > bg.alpha;
      }
    ),
    { numRuns: 100 }
  );

  // Additional direct check: verify the two defined layers satisfy the invariant
  const layers = CONFIG.CLOUD_LAYERS;
  if (layers.length >= 2) {
    const bg = layers[0]; // far background
    const fg = layers[1]; // near foreground

    if (!(fg.speed > bg.speed)) {
      throw new Error(`Cloud layer ordering violated: foreground speed (${fg.speed}) must be > background speed (${bg.speed})`);
    }
    if (!(fg.alpha > bg.alpha)) {
      throw new Error(`Cloud layer ordering violated: foreground alpha (${fg.alpha}) must be > background alpha (${bg.alpha})`);
    }
    for (const layer of layers) {
      if (layer.alpha <= 0 || layer.alpha >= 1.0) {
        throw new Error(`Cloud layer alpha (${layer.alpha}) must be strictly between 0 and 1`);
      }
    }
  }

  console.log('Renderer property tests: all passed');
}
