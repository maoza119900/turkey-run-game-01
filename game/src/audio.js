// Gobble Dash — tiny synthesized sound effects. No audio files: every sound is a
// short WebAudio oscillator / noise burst, created on first user gesture.
export function createAudio() {
  let context = null;
  let enabled = true;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, dur, type, volume, slideTo) {
    if (!enabled) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') {
      if (ctx) ctx.resume().catch(() => {});
      if (!ctx) return;
    }
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  function gobbleNotes(notes, gap) {
    notes.forEach((freq, index) => {
      window.setTimeout(() => tone(freq, 0.09, 'square', 0.05), index * gap);
    });
  }

  return {
    unlock() {
      ensure();
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    gobble() {
      gobbleNotes([520, 660, 520, 780], 70);
    },
    click() {
      tone(700, 0.06, 'sine', 0.05, 900);
    },
    dash() {
      tone(300, 0.16, 'sine', 0.05, 900);
    },
    pickup() {
      tone(880, 0.12, 'sine', 0.08, 1320);
    },
    feather() {
      tone(660, 0.18, 'triangle', 0.07, 1320);
    },
    hit() {
      tone(180, 0.25, 'sawtooth', 0.09, 70);
    },
    throwKnife() {
      tone(1200, 0.08, 'square', 0.04, 500);
    },
    stageClear() {
      gobbleNotes([523, 659, 784, 1047], 90);
    },
    escaped() {
      gobbleNotes([523, 659, 784, 1047, 1319], 110);
    },
    caught() {
      tone(320, 0.5, 'sawtooth', 0.08, 90);
    },
  };
}
