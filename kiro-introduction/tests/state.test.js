// tests/state.test.js — unit tests for state.js finite state machine
// Feature: flappy-kiro
// Requirements: 1.3, 7.4

import { GameState, createStateMachine } from '../state.js';

// Simple assertion helper
function assert(condition, message) {
  if (!condition) throw new Error(`FAIL: ${message}`);
}

export function runStateTests() {
  // --- GameState enum ---

  // Verify the three expected states exist
  assert(GameState.START     === 'START',     'GameState.START should equal "START"');
  assert(GameState.PLAYING   === 'PLAYING',   'GameState.PLAYING should equal "PLAYING"');
  assert(GameState.GAME_OVER === 'GAME_OVER', 'GameState.GAME_OVER should equal "GAME_OVER"');

  // Verify GameState is frozen (immutable)
  const before = GameState.START;
  try { GameState.START = 'MUTATED'; } catch (_) { /* strict mode throws */ }
  assert(GameState.START === before, 'GameState should be frozen / immutable');

  // --- Initial state ---

  const sm = createStateMachine();
  assert(sm.current === GameState.START, 'Initial state should be START');

  // --- is() returns correct boolean for each state ---

  assert(sm.is(GameState.START)     === true,  'is(START) should be true in START state');
  assert(sm.is(GameState.PLAYING)   === false, 'is(PLAYING) should be false in START state');
  assert(sm.is(GameState.GAME_OVER) === false, 'is(GAME_OVER) should be false in START state');

  // --- START → PLAYING transition ---

  sm.transition(GameState.PLAYING);
  assert(sm.current === GameState.PLAYING, 'After START→PLAYING, current should be PLAYING');
  assert(sm.is(GameState.PLAYING)   === true,  'is(PLAYING) should be true after transition');
  assert(sm.is(GameState.START)     === false, 'is(START) should be false after START→PLAYING');
  assert(sm.is(GameState.GAME_OVER) === false, 'is(GAME_OVER) should be false after START→PLAYING');

  // --- PLAYING → GAME_OVER transition ---

  sm.transition(GameState.GAME_OVER);
  assert(sm.current === GameState.GAME_OVER, 'After PLAYING→GAME_OVER, current should be GAME_OVER');
  assert(sm.is(GameState.GAME_OVER) === true,  'is(GAME_OVER) should be true after transition');
  assert(sm.is(GameState.PLAYING)   === false, 'is(PLAYING) should be false after PLAYING→GAME_OVER');
  assert(sm.is(GameState.START)     === false, 'is(START) should be false after PLAYING→GAME_OVER');

  // --- GAME_OVER → START transition ---

  sm.transition(GameState.START);
  assert(sm.current === GameState.START, 'After GAME_OVER→START, current should be START');
  assert(sm.is(GameState.START)     === true,  'is(START) should be true after GAME_OVER→START');
  assert(sm.is(GameState.PLAYING)   === false, 'is(PLAYING) should be false after GAME_OVER→START');
  assert(sm.is(GameState.GAME_OVER) === false, 'is(GAME_OVER) should be false after GAME_OVER→START');

  // --- Full round-trip: START → PLAYING → GAME_OVER → START ---

  const sm2 = createStateMachine();
  sm2.transition(GameState.PLAYING);
  sm2.transition(GameState.GAME_OVER);
  sm2.transition(GameState.START);
  assert(sm2.current === GameState.START, 'Full round-trip should end back at START');
  assert(sm2.is(GameState.START) === true, 'is(START) should be true after full round-trip');

  // --- Each factory call produces an independent instance ---

  const smA = createStateMachine();
  const smB = createStateMachine();
  smA.transition(GameState.PLAYING);
  assert(smA.current === GameState.PLAYING, 'smA should be PLAYING');
  assert(smB.current === GameState.START,   'smB should still be START (independent instance)');

  console.log('State machine tests: all passed');
}
