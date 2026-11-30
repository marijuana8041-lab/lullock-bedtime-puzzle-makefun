// The screenshot scenes behind ?shot=start|play|end. Each one stages the real
// world at a point in a real night — the bright opening, the half-dimmed
// middle, the breathing cue — so the frame is what the game really looks
// like, and the same seed always gives the same frame.
import { SCREEN_BREATHE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Set `world` to the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  if (name === 'play') {
    world.stage('play');
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    world.stage('end');
    return { screen: SCREEN_BREATHE };
  }
  world.stage('start');
  return { screen: SCREEN_TITLE };
}
