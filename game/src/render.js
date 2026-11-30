// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin
// filled with the backdrop colour. A dusk sky, a soft moon, a ring of eight
// petals that turn slowly around it, and a veil that deepens as petals
// settle — bright at the start, nearly night by the breathing cue.
import { BREATH, FIELD, FONT, PALETTE, PETALS, RING } from './config.js';
import { NOTCH_ANGLE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHE = 'breathe';
export const SCREEN_DONE = 'done';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixColour(a, b, t) {
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  return `rgb(${Math.round(lerp(pa[0], pb[0], t))}, ${Math.round(lerp(pa[1], pb[1], t))}, ${Math.round(lerp(pa[2], pb[2], t))})`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawSky(state) {
    const dim = state.dimness;
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, mixColour(PALETTE.skyTop, PALETTE.dim, dim * 0.85));
    gradient.addColorStop(1, mixColour(PALETTE.skyBottom, PALETTE.dim, dim * 0.85));
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Stars grow clearer as the night deepens, and twinkle slowly.
    for (const star of state.stars) {
      const twinkle = 0.45 + 0.35 * Math.sin(state.elapsed * 0.5 + star.phase);
      context.globalAlpha = (0.25 + dim * 0.6) * twinkle;
      context.fillStyle = PALETTE.text;
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    // Low hills at the foot of the night, darker as the scene dims.
    context.fillStyle = mixColour('#232c4a', PALETTE.dim, dim * 0.7);
    context.beginPath();
    context.moveTo(0, 660);
    context.quadraticCurveTo(320, 600, 640, 648);
    context.quadraticCurveTo(960, 690, 1280, 636);
    context.lineTo(1280, 720);
    context.lineTo(0, 720);
    context.closePath();
    context.fill();
  }

  function drawStar(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    for (let point = 0; point < 8; point += 1) {
      const angle = (point * Math.PI) / 4;
      const r = point % 2 === 0 ? radius : radius * 0.38;
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      if (point === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fill();
  }

  function drawPetal(x, y, angle, length, width, hue, settled, glow) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.fillStyle = settled ? PALETTE.petalSettled : `hsl(${hue} 38% ${settled ? 68 : 62}%)`;
    if (glow > 0) {
      context.shadowColor = PALETTE.petalSettled;
      context.shadowBlur = 26 * glow;
    }
    context.beginPath();
    context.moveTo(0, 0);
    context.bezierCurveTo(length * 0.4, -width / 2, length * 0.95, -width * 0.28, length, 0);
    context.bezierCurveTo(length * 0.95, width * 0.28, length * 0.4, width / 2, 0, 0);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawRing(state, screen) {
    const cx = FIELD.centreX;
    const cy = FIELD.centreY;
    const dim = state.dimness;
    // The moon, glowing softly, its light fading a little as the night deepens.
    const moonRadius = 118;
    const glow = context.createRadialGradient(cx, cy, moonRadius * 0.4, cx, cy, moonRadius * 2.1);
    glow.addColorStop(0, `rgba(232, 217, 168, ${0.34 * (1 - dim * 0.55)})`);
    glow.addColorStop(1, 'rgba(232, 217, 168, 0)');
    context.fillStyle = glow;
    context.fillRect(cx - moonRadius * 2.2, cy - moonRadius * 2.2, moonRadius * 4.4, moonRadius * 4.4);
    context.fillStyle = mixColour(PALETTE.moon, '#8f8a76', dim * 0.45);
    context.beginPath();
    context.arc(cx, cy, moonRadius, 0, Math.PI * 2);
    context.fill();
    // Faint craters, so the moon is a moon and not a flat disc.
    context.fillStyle = `rgba(120, 110, 88, ${0.22 * (1 - dim * 0.4)})`;
    for (const [craterX, craterY, craterR] of [[-38, -22, 18], [30, 34, 13], [44, -40, 9]]) {
      context.beginPath();
      context.arc(cx + craterX, cy + craterY, craterR, 0, Math.PI * 2);
      context.fill();
    }
    // The ring and its eight petals.
    context.strokeStyle = `rgba(240, 234, 216, ${0.28 - dim * 0.1})`;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(cx, cy, RING.radius, 0, Math.PI * 2);
    context.stroke();
    const nearest = state.settled;
    for (let index = 0; index < PETALS; index += 1) {
      const angle = state.angle + (index * Math.PI * 2) / PETALS;
      const settled = index < nearest;
      const nearNotch = Math.abs(((angle - NOTCH_ANGLE + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.12;
      const glow = settled ? 0.8 : nearNotch ? 0.35 + 0.2 * Math.sin(state.elapsed * 1.2) : 0;
      drawPetal(
        cx + Math.cos(angle) * RING.radius,
        cy + Math.sin(angle) * RING.radius,
        angle,
        RING.petalLength,
        RING.petalWidth,
        state.hues[index],
        settled,
        glow,
      );
    }
    // The star notch at the top: bring a petal here and let it rest.
    const notchX = cx + Math.cos(NOTCH_ANGLE) * RING.radius;
    const notchY = cy + Math.sin(NOTCH_ANGLE) * RING.radius;
    drawStar(notchX, notchY, 26, PALETTE.star);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      context.fillStyle = PALETTE.text;
      context.font = `600 15px ${FONT}`;
      context.textAlign = 'center';
      context.fillText('bring a petal to the star', cx, cy + RING.radius + 92);
    }
  }

  function drawDots(state) {
    // Eight small dots for the eight petals: gold once settled, faint before.
    const total = PETALS * 26;
    const startX = FIELD.centreX - total / 2;
    for (let index = 0; index < PETALS; index += 1) {
      context.fillStyle = index < state.settled ? PALETTE.petalSettled : 'rgba(240, 234, 216, 0.25)';
      context.beginPath();
      context.arc(startX + index * 26 + 7, 52, 6, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const height = 150 + lines.length * 34;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(16, 20, 38, 0.72)';
    context.fillRect(x, y, width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 122 + index * 34, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 23, PALETTE.petalSettled, 'center');
  }

  function drawBreath(state) {
    const inBreath = state.breathGrowing;
    const span = inBreath ? BREATH.inSeconds : BREATH.outSeconds;
    const progress = Math.min(1, state.breathTime / span);
    // The circle grows on the in-breath and shrinks on the out-breath.
    const radius = inBreath ? 70 + progress * 90 : 160 - progress * 90;
    const cx = FIELD.centreX;
    const cy = FIELD.centreY - 20;
    context.strokeStyle = 'rgba(242, 201, 76, 0.85)';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = 'rgba(240, 234, 216, 0.25)';
    context.beginPath();
    context.arc(cx, cy, 168, 0, Math.PI * 2);
    context.stroke();
    text(inBreath ? 'Breathe in…' : 'Breathe out…', cx, cy + 8, 34, '#1a2036', 'center');
    text(`Breath ${Math.min(state.breath + 1, BREATH.breaths)} of ${BREATH.breaths} — slow and easy`, cx, cy + 272, 20, PALETTE.muted, 'center');
  }

  /** The title screen: no panel over the moon — the name above the ring, the
   *  invitation below it, so the whole night is visible behind the words. */
  function drawTitle() {
    text('Lullock', FIELD.centreX, 66, 48, PALETTE.text, 'center');
    text('the bedtime puzzle that dims you to sleep', FIELD.centreX, 96, 20, PALETTE.muted, 'center');
    text('One slow ring of petals under a quiet moon. Turn it gently — ← → or A D, or drag —', FIELD.centreX, 652, 20, PALETTE.text, 'center');
    text('and let each petal rest under the star. No score, no timer, no fail state.', FIELD.centreX, 680, 20, PALETTE.muted, 'center');
    text('Press Space or click to begin the night', FIELD.centreX, 710, 22, PALETTE.petalSettled, 'center');
  }

  /** Paint one frame: the sky, the ring, then the panel for the screen the game is on. */
  function draw(state, screen) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawRing(state, screen);
    if (screen === SCREEN_TITLE) {
      drawTitle();
      return;
    }
    drawDots(state);
    if (screen === SCREEN_BREATHE) {
      drawBreath(state);
      text('The petals are settled. Now just breathe.', FIELD.centreX, 660, 20, PALETTE.muted, 'center');
    } else if (screen === SCREEN_DONE) {
      drawPanel(
        'Sleep well.',
        ['Three slow breaths, and the night is done.', 'The moon will keep your petals till tomorrow.'],
        'Press Space or click for another quiet night',
      );
    } else {
      const settled = state.settled;
      const hint = settled === 0
        ? 'Turn the ring slowly — a petal settles when it rests under the star'
        : settled < PETALS
          ? 'Softly does it — the night dims a little with every petal'
          : '';
      if (hint) text(hint, FIELD.centreX, 660, 20, PALETTE.muted, 'center');
    }
    // The veil: the whole scene dims as the petals settle, never in a jump.
    if (state.dimness > 0) {
      context.fillStyle = `rgba(6, 8, 20, ${state.dimness * 0.34})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
