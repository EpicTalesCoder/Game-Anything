// Web Audio synthesizer for courtroom SFX (zero external audio files, unlocked on user gesture).
let ctx = null;
let master = null;
let muted = false;

export function unlock() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.42;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export function setMuted(m) {
  muted = Boolean(m);
  if (master && ctx) master.gain.setValueAtTime(muted ? 0 : 0.42, ctx.currentTime);
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, { type = 'sine', vol = 0.22, at = 0, slide = 0 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, { vol = 0.28, at = 0, freq = 800 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t);
}

const witnessVoices = {
  pharmacist: { freq: 215, gap: 0.14, type: 'triangle', notes: [1, 0.94, 1.05] },
  courier: { freq: 310, gap: 0.09, type: 'sine', notes: [1.08, 0.92, 1.15, 0.96] },
  auditor: { freq: 265, gap: 0.11, type: 'sine', notes: [0.95, 1.12, 1.02] },
  foreman: { freq: 155, gap: 0.17, type: 'triangle', notes: [1, 0.88, 1.04] },
  signaler: { freq: 340, gap: 0.085, type: 'triangle', notes: [1.14, 0.9, 1.18, 0.86] },
  archivist: { freq: 185, gap: 0.16, type: 'sine', notes: [1, 1.04, 0.85] },
  analyst: { freq: 290, gap: 0.10, type: 'sine', notes: [0.92, 1.2, 1.06, 0.98] },
};

export const sfx = {
  tick() {
    tone(1320 + Math.random() * 260, 0.028, { type: 'square', vol: 0.022 });
  },
  gavel() {
    noise(0.16, { vol: 0.65, freq: 520 });
    tone(118, 0.19, { type: 'triangle', vol: 0.36, slide: 0.65 });
  },
  objection() {
    [523.25, 659.25, 783.99].forEach((f, i) => {
      tone(f, 0.32, { type: 'sawtooth', vol: 0.09, at: i * 0.022 });
    });
    noise(0.1, { vol: 0.22, freq: 2800 });
  },
  sustained() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone(f, 0.22, { type: 'triangle', vol: 0.16, at: i * 0.065 });
    });
  },
  overruled() {
    tone(220, 0.42, { type: 'sawtooth', vol: 0.13, slide: 0.52 });
    tone(233, 0.42, { type: 'sawtooth', vol: 0.09, slide: 0.52 });
  },
  missed() {
    tone(310, 0.24, { type: 'triangle', vol: 0.14, slide: 0.7 });
  },
  pass() {
    tone(660, 0.08, { type: 'sine', vol: 0.12 });
    tone(880, 0.1, { type: 'sine', vol: 0.1, at: 0.055 });
  },
  tension() {
    tone(104, 0.12, { type: 'square', vol: 0.05 });
  },
  witness(id, length) {
    const voice = witnessVoices[id];
    if (!voice) return;
    const beats = Math.min(7, Math.max(3, Math.ceil(length / 14)));
    for (let i = 0; i < beats; i++) {
      tone(voice.freq * voice.notes[i % voice.notes.length], voice.gap * 0.78, {
        type: voice.type,
        vol: 0.08,
        at: i * voice.gap,
        slide: 0.91,
      });
    }
  },
  exhibit(full) {
    noise(0.28, { vol: 0.18, freq: 740 });
    tone(full ? 587.33 : 233.08, 0.34, { type: 'triangle', vol: 0.11, at: 0.1 });
  },
  verdict(win) {
    const notes = win ? [392, 493.88, 587.33, 783.99] : [392, 369.99, 349.23, 261.63];
    notes.forEach((f, i) => {
      tone(f, 0.45, { type: 'triangle', vol: 0.17, at: i * 0.17 });
    });
  },
};
