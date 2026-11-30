// Sound, made, not played back: a low two-note pad and one soft chime per
// settled petal, all through the Web Audio API, no audio files. The pad's
// volume follows the dimming, so the night gets quieter as it gets darker.
// Audio only starts after the player's first gesture, as browsers require.

export function createAudio() {
  let context = null;
  let padGain = null;
  let started = false;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      padGain = context.createGain();
      padGain.gain.value = 0;
      padGain.connect(context.destination);
      for (const [frequency, gain] of [[110, 0.05], [164.81, 0.035], [220, 0.02]]) {
        const oscillator = context.createOscillator();
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        const voiceGain = context.createGain();
        voiceGain.gain.value = gain;
        oscillator.connect(voiceGain);
        voiceGain.connect(padGain);
        oscillator.start();
      }
      return true;
    } catch {
      return false;
    }
  }

  return {
    /** Start the pad after a gesture; safe to call before any gesture. */
    begin() {
      if (started) return;
      if (!ensure()) return;
      started = true;
      context.resume().catch(() => {});
      padGain.gain.linearRampToValueAtTime(0.9, context.currentTime + 3);
    },
    /** The pad quiets as the scene dims: dimness 0 is full, 1 is barely there. */
    setDimness(dimness) {
      if (!context || !padGain) return;
      const target = 0.9 * (1 - dimness * 0.75);
      padGain.gain.linearRampToValueAtTime(Math.max(0.05, target), context.currentTime + 1.5);
    },
    /** One soft chime when a petal settles: a high sine that fades slowly away. */
    chime(dimness) {
      if (!ensure() || !context) return;
      context.resume().catch(() => {});
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(523.25, now);
      oscillator.frequency.exponentialRampToValueAtTime(783.99, now + 0.4);
      const gain = context.createGain();
      const volume = 0.16 * (1 - dimness * 0.5);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + 2.4);
    },
    /** A low breath tone that swells as the breathing circle grows. */
    breathTone(growing) {
      if (!ensure() || !context) return;
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = growing ? 196 : 164.81;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.05, now + 1.5);
      gain.gain.linearRampToValueAtTime(0, now + 3.5);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + 3.6);
    },
  };
}
