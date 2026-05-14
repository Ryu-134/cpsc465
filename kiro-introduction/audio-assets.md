# Audio Assets Specifications

## Overview

Flappy Kiro uses three sound effects to provide responsive audio feedback. All sounds are short, punchy, and tuned to the retro aesthetic — no music, no ambient loops. Sounds are loaded via `HTMLAudioElement` and managed by `audio.js`, which restarts clips from `t=0` on each trigger to prevent overlap.

---

## Sound Effects

### 1. Flap Sound — `assets/jump.wav`

| Property    | Value                        |
|-------------|------------------------------|
| File        | `assets/jump.wav`            |
| Duration    | ~0.1s (100ms)                |
| Trigger     | Every flap during PLAYING state |
| Frequency   | Up to once per animation frame (60fps max) |

**Character**: Short, airy whoosh. Suggests upward movement without being harsh or distracting. Think a quick breath of wind or a soft "fwip".

**Design notes**:
- Keep it very short — the player may flap rapidly and the sound must not stack or feel muddy
- Slight pitch-up envelope (low → high over 100ms) reinforces the upward impulse
- No reverb or tail — dry signal only
- Suggested synthesis: sine wave sweep 200Hz → 600Hz, 100ms, -12dB peak, fast attack (5ms), fast decay (95ms)

**Playback rules**:
- Only plays in `PLAYING` state
- Resets `currentTime = 0` on each trigger (no overlap)
- Silent failure if browser autoplay policy blocks it

---

### 2. Score Sound — *(not yet in assets)*

| Property    | Value                        |
|-------------|------------------------------|
| File        | `assets/score.wav` (to be created) |
| Duration    | ~0.2s (200ms)                |
| Trigger     | When Ghosty's center passes a pipe pair center (score increment) |
| Frequency   | Once per pipe passed         |

**Character**: Pleasant, bright chime. Rewarding without being intrusive. Think a short xylophone or bell hit.

**Design notes**:
- Slightly longer than the flap sound to feel more "rewarding"
- Pitch: single note, suggested C5 (523Hz) or E5 (659Hz) — major key for positive reinforcement
- Short decay tail (50ms) is acceptable — adds warmth
- Suggested synthesis: triangle or sine wave at 523Hz, 200ms, -8dB peak, fast attack (2ms), medium decay (198ms)
- Optional: at difficulty milestones (every 10 points), play a two-note ascending chime instead

**Playback rules**:
- Only plays in `PLAYING` state
- Does not overlap with flap sound (different clip, independent channel)
- If file is absent, `audio.js` degrades silently (no score sound)

---

### 3. Collision Sound — `assets/game_over.wav`

| Property    | Value                        |
|-------------|------------------------------|
| File        | `assets/game_over.wav`       |
| Duration    | ~0.3s (300ms)                |
| Trigger     | Once on collision (pipe, ground, or ceiling) |
| Frequency   | Once per game session        |

**Character**: Soft, low thud. Communicates failure without being punishing or startling. Think a muffled impact or a low "bonk".

**Design notes**:
- Lower frequency than the flap sound to contrast and signal a negative event
- Soft attack, medium decay — not a sharp crack
- Slight pitch-down envelope (high → low) reinforces the "falling" feeling
- Suggested synthesis: low-pass filtered noise burst + sine at 120Hz, 300ms, -6dB peak, fast attack (10ms), slow decay (290ms)
- No reverb — keep it dry and punchy

**Playback rules**:
- Plays exactly once per collision
- Triggered by `audio.playGameOver()` in `main.js` on state transition to `GAME_OVER`
- Resets `currentTime = 0` before play (handles edge case of rapid restart)

---

## Implementation Reference (`audio.js`)

```js
export function createAudioManager(jumpSound, gameOverSound) {
  function play(clip) {
    clip.currentTime = 0;
    clip.play().catch(() => {}); // silent autoplay failure
  }
  return {
    playJump:     () => play(jumpSound),
    playGameOver: () => play(gameOverSound),
    // playScore: () => play(scoreSound),  // add when score.wav is available
  };
}
```

---

## Asset Status

| Sound     | File                    | Status         |
|-----------|-------------------------|----------------|
| Flap      | `assets/jump.wav`       | ✅ Present      |
| Collision | `assets/game_over.wav`  | ✅ Present      |
| Score     | `assets/score.wav`      | ❌ Not yet created |

---

## General Guidelines

- **Format**: WAV (uncompressed) for lowest latency; MP3 fallback acceptable for mobile
- **Sample rate**: 44100 Hz
- **Bit depth**: 16-bit
- **Channels**: Mono (no stereo needed for these effects)
- **Normalisation**: Peak at -6dBFS to leave headroom
- **No looping**: All clips are one-shot
