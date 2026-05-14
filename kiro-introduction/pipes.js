import { CONFIG } from './config.js';

// Pipe data shape: { x, gapTopY, scored }

export function createPipePool() {
  return {
    pipes: [],
    scrollAccumulator: 0,
  };
}

export function spawnPipe() {
  return {
    x: CONFIG.CANVAS_WIDTH,
    gapTopY: CONFIG.GAP_MIN_Y + Math.random() * (CONFIG.GAP_MAX_Y - CONFIG.GAP_MIN_Y),
    scored: false,
  };
}

export function updatePipes(pool, currentSpeed, spawnInterval) {
  pool.scrollAccumulator += currentSpeed;

  if (pool.scrollAccumulator >= spawnInterval) {
    pool.pipes.push(spawnPipe());
    pool.scrollAccumulator = 0;
  }

  const scored = [];
  for (let i = pool.pipes.length - 1; i >= 0; i--) {
    pool.pipes[i].x -= currentSpeed;

    // Score detection: pipe center just passed Ghosty's x
    const pipeCenter = pool.pipes[i].x + CONFIG.PIPE_WIDTH / 2;
    if (!pool.pipes[i].scored && pipeCenter < CONFIG.GHOSTY_X) {
      pool.pipes[i].scored = true;
      scored.push(pool.pipes[i]);
    }

    // Cull off-screen pipes
    if (pool.pipes[i].x + CONFIG.PIPE_WIDTH <= 0) {
      pool.pipes.splice(i, 1);
    }
  }

  return scored;
}

export function getPipeHitboxes(pipe) {
  return [
    // Top pipe segment
    { x: pipe.x, y: 0,
      width: CONFIG.PIPE_WIDTH, height: pipe.gapTopY },
    // Bottom pipe segment
    { x: pipe.x, y: pipe.gapTopY + CONFIG.GAP_HEIGHT,
      width: CONFIG.PIPE_WIDTH,
      height: CONFIG.CANVAS_HEIGHT - (pipe.gapTopY + CONFIG.GAP_HEIGHT) },
  ];
}
