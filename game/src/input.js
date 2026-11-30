// Keyboard and pointer input. Held keys turn the ring; dragging sideways
// turns it too, at the same gentle pace; one-shot presses (start, begin the
// breathing cue, play again) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let left = false;
  let right = false;
  let actions = 0;
  let drag = null;
  let dragTurn = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    drag = null;
    dragTurn = 0;
  });
  target.addEventListener('pointerdown', (event) => {
    drag = event.clientX;
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointermove', (event) => {
    if (drag === null) return;
    const moved = event.clientX - drag;
    drag = event.clientX;
    // A drag turns the ring in the direction of the hand, never faster than the keys.
    dragTurn = Math.max(-1, Math.min(1, moved / 14));
  });
  target.addEventListener('pointerup', () => {
    drag = null;
    dragTurn = 0;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both; a drag counts as a turn. */
    direction() {
      if (drag !== null && dragTurn !== 0) return dragTurn;
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
