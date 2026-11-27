// Synthesised sound effects with plain WebAudio — no audio files, no network.
// Every sound is a tiny oscillator envelope so the game stays fully offline.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function gobble() {
    // two quick descending "gob-gob" blips
    tone(520, 0.09, 'square', 0.07, 300);
    setTimeout(() => tone(460, 0.1, 'square', 0.07, 260), 90);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    jump() {
      tone(420, 0.14, 'sine', 0.1, 760);
    },
    flap() {
      tone(600, 0.1, 'triangle', 0.09, 900);
    },
    dash() {
      tone(220, 0.22, 'sawtooth', 0.08, 880);
    },
    corn() {
      tone(880, 0.08, 'sine', 0.11);
      setTimeout(() => tone(1320, 0.12, 'sine', 0.11), 70);
    },
    hit() {
      tone(180, 0.25, 'sawtooth', 0.14, 60);
    },
    alarm() {
      tone(660, 0.12, 'square', 0.06, 660);
      setTimeout(() => tone(660, 0.12, 'square', 0.06, 660), 160);
    },
    hide() {
      tone(300, 0.3, 'sine', 0.08, 180);
    },
    stage() {
      [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.1), i * 110));
    },
    win() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.11), i * 120));
      setTimeout(gobble, 500);
    },
    lose() {
      [400, 350, 300, 200].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'sawtooth', 0.09), i * 140));
    },
  };
}
