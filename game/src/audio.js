// Every sound is made here with the Web Audio API's oscillators and gain envelopes: no audio
// files, no library. The context is created on the first sound (a click or key the browser already
// counts as a gesture), so nothing plays before the player acts. Mute silences all of it.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (Ctor === undefined) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  /** One oscillator note at `delay` seconds after now, with a quick attack and a smooth decay. */
  function note(frequency, delay, duration, type, volume) {
    const audio = ensure();
    if (audio === null || muted) return;
    const start = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  return {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (!muted) note(880, 0, 0.08, 'sine', 0.12);
      return muted;
    },
    click() {
      note(620, 0, 0.06, 'triangle', 0.09);
    },
    pour() {
      note(420, 0, 0.07, 'sine', 0.08);
      note(560, 0.05, 0.07, 'sine', 0.06);
    },
    /** A rising four-note arpeggio: the forge worked. */
    success() {
      note(523.25, 0, 0.16, 'triangle', 0.14);
      note(659.25, 0.08, 0.16, 'triangle', 0.13);
      note(783.99, 0.16, 0.2, 'triangle', 0.12);
      note(1046.5, 0.25, 0.34, 'sine', 0.13);
    },
    /** A low two-note buzz: no such compound. */
    fail() {
      note(120, 0, 0.24, 'sawtooth', 0.1);
      note(86, 0.09, 0.28, 'sawtooth', 0.09);
    },
    hint() {
      note(880, 0, 0.1, 'sine', 0.1);
      note(1174.7, 0.09, 0.14, 'sine', 0.08);
    },
    /** The win fanfare: a short major flourish. */
    win() {
      note(523.25, 0, 0.16, 'triangle', 0.13);
      note(659.25, 0.12, 0.16, 'triangle', 0.12);
      note(783.99, 0.24, 0.18, 'triangle', 0.12);
      note(1046.5, 0.36, 0.5, 'sine', 0.14);
      note(783.99, 0.4, 0.24, 'triangle', 0.08);
    },
    lose() {
      note(392, 0, 0.25, 'sine', 0.1);
      note(311.1, 0.2, 0.3, 'sine', 0.09);
      note(233.1, 0.42, 0.5, 'sine', 0.1);
    },
  };
}
