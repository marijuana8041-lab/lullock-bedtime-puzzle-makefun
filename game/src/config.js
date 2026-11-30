// Every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. Everything here is slow on purpose: this is a wind-down,
// not a race.

export const FIELD = { width: 1280, height: 720, centreX: 640, centreY: 348 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Eight petals on one slow ring: one for each settling, one for each step of the dimming. */
export const PETALS = 8;

/** Ring geometry: the petals sit on this circle around the moon. */
export const RING = { radius: 168, petalLength: 78, petalWidth: 54 };

/** How fast the ring may turn, in radians a second — a slow, unhurried drift. */
export const TURN = { maxSpeed: 0.42, accel: 1.1, settleWindow: 0.07, dwellSeconds: 0.9 };

/** The breathing cue that closes the session: three slow breaths. */
export const BREATH = { breaths: 3, inSeconds: 4, outSeconds: 5, holdSeconds: 1 };

export const PALETTE = {
  backdrop: '#141a2e',
  skyTop: '#2b3560',
  skyBottom: '#171d33',
  moon: '#f4e9c8',
  moonGlow: '#e8d9a8',
  petal: '#b9a8e8',
  petalSettled: '#f2c94c',
  star: '#ffe9a8',
  text: '#f0ead8',
  muted: '#aab0c8',
  dim: '#060814',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
