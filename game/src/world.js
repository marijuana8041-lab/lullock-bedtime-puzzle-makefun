// The puzzle's rules and state, with no drawing and no browser in it: one ring
// of eight petals turning slowly around a moon, a star notch at the top, and a
// closing breathing cue. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react without the world knowing
// about screens or sound. There is no score, no timer and no fail state:
// settling a petal only dims the night a little further, and the last petal
// opens the breathing cue.
import { BREATH, FIELD, PETALS, RING, TURN } from './config.js';

export const EVENT_SETTLE = 1;
export const EVENT_BREATHE = 2;
export const EVENT_DONE = 4;

/** The notch sits at the top of the ring; angles are measured from it. */
export const NOTCH_ANGLE = -Math.PI / 2;

function angleDistance(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function createWorld(random) {
  // The night sky's stars, fixed by the seed so every visit looks the same.
  const stars = [];
  for (let index = 0; index < 90; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height * 0.72,
      radius: 0.8 + random() * 1.7,
      phase: random() * Math.PI * 2,
    });
  }
  // Petal hues drift gently around lavender, one per petal, fixed by the seed.
  const hues = [];
  for (let index = 0; index < PETALS; index += 1) hues.push(258 + Math.floor(random() * 36) - 18);

  const state = {
    stars,
    hues,
    angle: 0,
    speed: 0,
    settled: 0,
    dwell: 0,
    dimness: 0,
    phase: 'play',
    breath: 0,
    breathTime: 0,
    breathGrowing: true,
    elapsed: 0,
  };

  function reset() {
    state.angle = (random() * Math.PI * 2) / PETALS;
    state.speed = 0;
    state.settled = 0;
    state.dwell = 0;
    state.dimness = 0;
    state.phase = 'play';
    state.breath = 0;
    state.breathTime = 0;
    state.breathGrowing = true;
    state.elapsed = 0;
  }

  /** The angle of the petal nearest the notch, and how far off it is. */
  function nearestPetal() {
    const slot = Math.round((NOTCH_ANGLE - state.angle) / ((Math.PI * 2) / PETALS));
    const petalAngle = state.angle + (slot * Math.PI * 2) / PETALS;
    return { slot: ((slot % PETALS) + PETALS) % PETALS, distance: angleDistance(petalAngle, NOTCH_ANGLE) };
  }

  /** A petal is settled once, in ring order: the next unsettled petal is the one to bring round. */
  function settle() {
    state.settled += 1;
    state.dimness = state.settled / PETALS;
    state.dwell = 0;
    if (state.settled >= PETALS) {
      state.phase = 'breathe';
      state.breath = 0;
      state.breathTime = 0;
      state.breathGrowing = true;
      return EVENT_BREATHE;
    }
    return 0;
  }

  /**
   * One fixed step. `turn` is -1, 0 or 1 (left, still, right). The ring eases
   * up to its gentle top speed and eases back down; a petal that rests under
   * the star for a short dwell settles on its own — nothing to press, nothing
   * to rush.
   */
  function step(dt, turn) {
    let events = 0;
    state.elapsed += dt;
    if (state.phase === 'breathe') {
      state.breathTime += dt;
      const inBreath = state.breathGrowing;
      const span = inBreath ? BREATH.inSeconds : BREATH.outSeconds;
      if (state.breathTime >= span) {
        state.breathTime = 0;
        if (inBreath) {
          state.breathGrowing = false;
        } else {
          state.breathGrowing = true;
          state.breath += 1;
          if (state.breath >= BREATH.breaths) {
            state.phase = 'done';
            events |= EVENT_DONE;
          }
        }
      }
      return events;
    }
    if (state.phase !== 'play') return events;
    const target = turn * TURN.maxSpeed;
    const change = TURN.accel * dt;
    if (state.speed < target) state.speed = Math.min(target, state.speed + change);
    else if (state.speed > target) state.speed = Math.max(target, state.speed - change);
    state.angle += state.speed * dt;
    const { distance } = nearestPetal();
    if (Math.abs(distance) <= TURN.settleWindow && Math.abs(state.speed) < 0.12) {
      state.dwell += dt;
      if (state.dwell >= TURN.dwellSeconds) events |= settle();
    } else {
      state.dwell = 0;
    }
    return events;
  }

  /** Put the world into a named scene for a screenshot, without playing it. */
  function stage(name) {
    reset();
    if (name === 'play') {
      state.settled = 4;
      state.dimness = 0.5;
      state.angle = NOTCH_ANGLE - (2 * Math.PI) / PETALS;
    } else if (name === 'end') {
      state.settled = PETALS;
      state.dimness = 1;
      state.phase = 'breathe';
      state.breath = 1;
      state.breathTime = BREATH.inSeconds * 0.6;
      state.breathGrowing = true;
    }
  }

  reset();
  return { state, reset, step, stage, nearestPetal };
}
