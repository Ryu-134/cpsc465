# Requirements Document

## Introduction

Flappy Kiro is a retro-styled, browser-based endless scroller game inspired by Flappy Bird. The player controls a ghost character (Ghosty) through an infinite series of pipe obstacles. The game runs entirely in the browser with no server-side dependencies, uses pixel-art / retro visual aesthetics, and leverages the provided sprite and audio assets. The game ends when Ghosty collides with a pipe or the ground, and the player can restart immediately.

## Glossary

- **Game**: The Flappy Kiro browser application as a whole.
- **Ghosty**: The ghost sprite character controlled by the player (`assets/ghosty.png`).
- **Pipe**: A vertical obstacle pair (top pipe + bottom pipe) with a gap that Ghosty must fly through.
- **Gap**: The vertical opening between the top and bottom sections of a Pipe pair.
- **Score**: The count of Pipe pairs successfully passed by Ghosty in the current session.
- **High Score**: The highest Score achieved across all sessions, persisted in browser local storage.
- **Game Loop**: The continuous update-and-render cycle that drives gameplay.
- **Gravity**: The constant downward acceleration applied to Ghosty during gameplay.
- **Flap**: A single upward impulse applied to Ghosty in response to player input.
- **Collision**: Contact between Ghosty's bounding box and a Pipe, the ground, or the top boundary.
- **Retro Aesthetic**: A visual style using pixel fonts, limited color palette, and scanline or CRT-style effects reminiscent of 8-bit/16-bit era games.
- **Canvas**: The HTML5 `<canvas>` element used as the rendering surface.
- **Jump Sound**: The audio clip played on each Flap (`assets/jump.wav`).
- **Game Over Sound**: The audio clip played when a Collision ends the session (`assets/game_over.wav`).

---

## Requirements

### Requirement 1: Game Initialization

**User Story:** As a player, I want the game to load and display a start screen, so that I know how to begin playing.

#### Acceptance Criteria

1. THE Game SHALL render the Canvas at a fixed resolution of 480 × 640 pixels within the browser viewport.
2. THE Game SHALL display a start screen showing the game title "Flappy Kiro", the current High Score, and a prompt instructing the player to press Space or tap the screen to begin.
3. WHEN the start screen is active, THE Game SHALL not apply Gravity or move Pipes.
4. THE Game SHALL load `assets/ghosty.png`, `assets/jump.wav`, and `assets/game_over.wav` before gameplay begins.
5. IF any asset fails to load, THEN THE Game SHALL display a descriptive error message on the Canvas and halt initialization.

---

### Requirement 2: Player Input

**User Story:** As a player, I want to control Ghosty by pressing a key or tapping the screen, so that I can navigate through the pipes.

#### Acceptance Criteria

1. WHEN the player presses the Space key, THE Game SHALL apply a single Flap impulse to Ghosty.
2. WHEN the player taps or clicks the Canvas, THE Game SHALL apply a single Flap impulse to Ghosty.
3. WHEN the start screen is displayed and the player triggers a Flap input, THE Game SHALL transition from the start screen to active gameplay.
4. WHILE Ghosty is in an active gameplay state, THE Game SHALL accept at most one Flap input per animation frame to prevent input stacking.

---

### Requirement 3: Physics Simulation

**User Story:** As a player, I want Ghosty to respond to gravity and my flap inputs realistically, so that the game feels challenging and satisfying.

#### Acceptance Criteria

1. WHILE gameplay is active, THE Game SHALL apply a constant downward Gravity acceleration to Ghosty on every Game Loop tick.
2. WHEN a Flap is triggered, THE Game SHALL set Ghosty's vertical velocity to a fixed upward value, overriding any current downward velocity.
3. THE Game SHALL rotate Ghosty's sprite to reflect the current vertical velocity: tilting upward when ascending and tilting downward when descending.
4. WHILE gameplay is active, THE Game SHALL clamp Ghosty's maximum downward velocity to a defined terminal velocity value.

---

### Requirement 4: Pipe Generation and Scrolling

**User Story:** As a player, I want a continuous stream of pipe obstacles to scroll toward me, so that the game provides an endless challenge.

#### Acceptance Criteria

1. WHILE gameplay is active, THE Game SHALL spawn a new Pipe pair at a fixed horizontal interval measured in pixels of scroll distance.
2. THE Game SHALL randomize the vertical position of each Pipe pair's Gap within defined minimum and maximum bounds to ensure the Gap is always reachable.
3. WHILE gameplay is active, THE Game SHALL scroll all Pipes leftward at a constant speed each Game Loop tick.
4. WHEN a Pipe pair has scrolled entirely off the left edge of the Canvas, THE Game SHALL remove it from the active Pipe list.
5. THE Game SHALL maintain a Gap height that is constant across all Pipe pairs within a single session.

---

### Requirement 5: Collision Detection

**User Story:** As a player, I want the game to detect when Ghosty hits a pipe or boundary, so that the game ends fairly.

#### Acceptance Criteria

1. WHEN Ghosty's bounding box overlaps with any Pipe's bounding box, THE Game SHALL trigger a Collision.
2. WHEN Ghosty's vertical position reaches or exceeds the ground level of the Canvas, THE Game SHALL trigger a Collision.
3. WHEN Ghosty's vertical position reaches or goes above the top boundary of the Canvas, THE Game SHALL trigger a Collision.
4. THE Game SHALL use axis-aligned bounding box (AABB) collision detection for all Collision checks.

---

### Requirement 6: Scoring

**User Story:** As a player, I want to earn points for passing through pipes and see my score, so that I have a goal to work toward.

#### Acceptance Criteria

1. WHEN Ghosty's horizontal position passes the center of a Pipe pair without a Collision, THE Game SHALL increment the Score by one.
2. WHILE gameplay is active, THE Game SHALL display the current Score prominently on the Canvas using the Retro Aesthetic font.
3. WHEN a Collision occurs and the current Score exceeds the stored High Score, THE Game SHALL update the High Score in browser local storage.
4. THE Game SHALL persist the High Score across browser sessions using the `localStorage` API.

---

### Requirement 7: Game Over State

**User Story:** As a player, I want to see a game over screen with my score when I lose, so that I can review my performance and try again.

#### Acceptance Criteria

1. WHEN a Collision occurs, THE Game SHALL immediately stop Ghosty's movement and Pipe scrolling.
2. WHEN a Collision occurs, THE Game SHALL play the Game Over Sound once.
3. WHEN a Collision occurs, THE Game SHALL display a game over overlay showing the final Score, the High Score, and a prompt to restart.
4. WHEN the game over screen is displayed and the player triggers a Flap input, THE Game SHALL reset all game state and transition to the start screen.

---

### Requirement 8: Audio Feedback

**User Story:** As a player, I want audio cues for my actions and game events, so that the game feels responsive and immersive.

#### Acceptance Criteria

1. WHEN a Flap is triggered during active gameplay, THE Game SHALL play the Jump Sound.
2. THE Game SHALL not play the Jump Sound while the start screen or game over screen is displayed.
3. THE Game SHALL not overlap multiple simultaneous instances of the same audio clip; each new trigger SHALL restart the clip from the beginning.

---

### Requirement 9: Retro Visual Aesthetic

**User Story:** As a player, I want the game to look and feel like a retro arcade game, so that it delivers a nostalgic experience.

#### Acceptance Criteria

1. THE Game SHALL render all text using a pixel-art style monospace font (e.g., "Press Start 2P" or equivalent).
2. THE Game SHALL use a limited color palette consistent with 8-bit era visuals for backgrounds, pipes, and UI elements.
3. THE Game SHALL render a scrolling background with at least two distinct cloud layers to reinforce the endless-scroller feel.
4. THE Game SHALL render each cloud layer with semi-transparency (alpha less than 1.0) so that background layers are visible through foreground clouds.
5. THE Game SHALL scroll each cloud layer at a different speed, with layers closer to the foreground scrolling faster than layers further in the background, to simulate depth through parallax scrolling.
6. THE Game SHALL render the ground as a scrolling strip at the bottom of the Canvas.
7. WHERE a CRT or scanline overlay effect is feasible within the browser Canvas API, THE Game SHALL apply it as a post-processing layer over the Canvas.

---

### Requirement 10: Difficulty Progression

**User Story:** As a player, I want the game to get harder as I score more points, so that skilled play is rewarded with a greater challenge.

#### Acceptance Criteria

1. WHEN the Score reaches defined milestone thresholds (every 10 points), THE Game SHALL increase the Pipe scroll speed by a fixed increment.
2. THE Game SHALL cap the maximum Pipe scroll speed at a defined upper limit to keep the game playable.
3. WHEN the Score reaches defined milestone thresholds, THE Game SHALL decrease the horizontal Pipe spawn interval by a fixed amount, down to a defined minimum interval.

---

### Requirement 11: Responsive Layout

**User Story:** As a player, I want the game to be playable on both desktop and mobile browsers, so that I can play anywhere.

#### Acceptance Criteria

1. THE Game SHALL scale the Canvas to fit within the browser viewport while preserving the 480 × 640 aspect ratio.
2. THE Game SHALL center the Canvas horizontally and vertically within the browser viewport.
3. WHEN the browser viewport is resized, THE Game SHALL recalculate and apply the Canvas scale without interrupting active gameplay.
