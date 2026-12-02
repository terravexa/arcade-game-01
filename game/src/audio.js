// Every sound in EMBERWISP is synthesized with WebAudio: no audio files, no
// network. A tiny scheduler plays a quiet pentatonic loop under the game, and
// each game event gets one short voice. All of it is guarded so a browser
// without audio, or a screenshot run with no user gesture, simply stays silent.
const PENTA = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
const A3 = 220;

function noteFreq(semitones) {
  return A3 * Math.pow(2, semitones / 12);
}

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;
  let nextNoteTime = 0;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
      startMusic();
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  /** A single oscillator blip with an exponential decay. */
  function blip(freq, dur, type, vol, slideTo) {
    if (!ctx || !master) return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // A voice that fails to start is silence, never a crash.
    }
  }

  /** Filtered noise, for whooshes and thuds. */
  function noise(dur, vol, fromFreq, toFreq) {
    if (!ctx || !master) return;
    try {
      const t = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(fromFreq, t);
      if (toFreq) filter.frequency.exponentialRampToValueAtTime(Math.max(40, toFreq), t + dur);
      filter.Q.value = 0.9;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(t);
      src.stop(t + dur + 0.02);
    } catch {
      // Silence on failure, as above.
    }
  }

  function startMusic() {
    if (musicTimer !== null) return;
    nextNoteTime = ctx.currentTime + 0.1;
    musicTimer = window.setInterval(() => {
      if (!ctx || muted) return;
      while (nextNoteTime < ctx.currentTime + 0.35) {
        const step = musicStep;
        musicStep += 1;
        // A slow bass note every four steps, a plucked pentatonic note on the rest.
        const semitone = PENTA[step % PENTA.length];
        const freq = noteFreq(semitone - 12);
        const t = nextNoteTime;
        try {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = step % 4 === 0 ? 'triangle' : 'sine';
          osc.frequency.value = step % 4 === 0 ? freq / 2 : freq;
          gain.gain.setValueAtTime(step % 4 === 0 ? 0.5 : 0.28, t);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
          osc.connect(gain);
          gain.connect(musicGain);
          osc.start(t);
          osc.stop(t + 0.55);
        } catch {
          // A missed note is silence, never a crash.
        }
        nextNoteTime += 0.32;
      }
    }, 110);
  }

  return {
    /** Call from a user gesture; creates the context the first time. */
    unlock() {
      ensure();
    },
    setMuted(value) {
      muted = value;
      if (master && ctx) master.gain.setTargetAtTime(value ? 0 : 0.5, ctx.currentTime, 0.05);
    },
    isMuted() {
      return muted;
    },
    pickup(combo) {
      const step = Math.min(combo, 8);
      blip(noteFreq(PENTA[step] + 12), 0.16, 'sine', 0.5);
      blip(noteFreq(PENTA[step] + 19), 0.1, 'triangle', 0.18);
    },
    flare() {
      blip(880, 0.14, 'sine', 0.5, 1760);
      blip(1320, 0.2, 'sine', 0.3, 880);
    },
    dash() {
      noise(0.18, 0.35, 400, 2400);
    },
    nearMiss() {
      blip(1560, 0.08, 'square', 0.12);
    },
    hit() {
      blip(110, 0.35, 'sawtooth', 0.55, 55);
      noise(0.25, 0.4, 900, 120);
    },
    shieldBreak() {
      blip(660, 0.12, 'triangle', 0.4, 220);
      noise(0.15, 0.3, 1800, 500);
    },
    heart() {
      blip(523, 0.12, 'sine', 0.4);
      blip(784, 0.2, 'sine', 0.4);
    },
    waveClear(wave) {
      const base = [0, 4, 7, 12];
      base.forEach((semi, i) => {
        window.setTimeout(() => blip(noteFreq(semi + 12 + wave), 0.22, 'triangle', 0.4), i * 90);
      });
    },
    gameOver() {
      [12, 7, 3, 0, -5].forEach((semi, i) => {
        window.setTimeout(() => blip(noteFreq(semi), 0.4, 'triangle', 0.4), i * 160);
      });
    },
    click() {
      blip(700, 0.06, 'square', 0.15);
    },
  };
}
