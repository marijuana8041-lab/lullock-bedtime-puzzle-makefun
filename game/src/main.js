// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, the
// breathing cue, and the closing "Sleep well" screen.
//
// ?seed=N fixes the night sky. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BREATHE, EVENT_DONE, EVENT_SETTLE } from './world.js';
import { ACTION_CONFIRM, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_BREATHE, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startNight() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.begin();
    announce('The night begins. Turn the ring slowly.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      audio.begin();
      if (screen === SCREEN_TITLE || screen === SCREEN_DONE) startNight();
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const events = world.step(STEP, input.direction());
    if (events & EVENT_SETTLE) {
      audio.chime(world.state.dimness);
      audio.setDimness(world.state.dimness);
      announce(`A petal settles. ${world.state.settled} of 8 rest under the star.`);
    }
    if (events & EVENT_BREATHE) {
      screen = SCREEN_BREATHE;
      audio.setDimness(1);
      audio.breathTone(true);
      announce('All eight petals are settled. Now breathe, slow and easy.');
    }
    if (events & EVENT_DONE) {
      screen = SCREEN_DONE;
      announce('Sleep well.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY || screen === SCREEN_BREATHE) {
      while (accumulator >= STEP && (screen === SCREEN_PLAY || screen === SCREEN_BREATHE)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      accumulator = 0;
    }
  });

  announce('Lullock. Press Space or click to begin the night.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
