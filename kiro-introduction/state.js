// state.js — finite state machine for Flappy Kiro game phases.
// Valid transitions:
//   START → PLAYING    (first flap)
//   PLAYING → GAME_OVER (collision)
//   GAME_OVER → START  (restart flap)

export const GameState = Object.freeze({
  START:     'START',
  PLAYING:   'PLAYING',
  GAME_OVER: 'GAME_OVER',
});

export function createStateMachine() {
  let current = GameState.START;
  return {
    get current() { return current; },
    transition(next) { current = next; },
    is(s) { return current === s; },
  };
}
