// Synthesised sound: WebAudio oscillators and noise, no audio files.
// Everything is created lazily on the first user gesture.

let ctx = null;
let master = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}
export function isMuted() { return muted; }

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone({ freq, end, type = 'sine', dur = 0.18, gain = 0.22, delay = 0 }) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.16, gain = 0.16, delay = 0, low = 400, high = 2400 }) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(high, t0);
  filter.frequency.exponentialRampToValueAtTime(low, t0 + dur);
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  click: () => tone({ freq: 660, end: 520, type: 'triangle', dur: 0.07, gain: 0.12 }),
  draw: () => noise({ dur: 0.14, gain: 0.1, low: 900, high: 3200 }),
  play: () => { noise({ dur: 0.12, gain: 0.14 }); tone({ freq: 220, end: 140, type: 'triangle', dur: 0.16, gain: 0.2 }); },
  summon: () => { tone({ freq: 196, type: 'triangle', dur: 0.3, gain: 0.2 }); tone({ freq: 392, type: 'sine', dur: 0.34, gain: 0.14, delay: 0.05 }); },
  attack: () => noise({ dur: 0.18, gain: 0.2, low: 300, high: 4200 }),
  hit: () => { tone({ freq: 130, end: 55, type: 'square', dur: 0.16, gain: 0.16 }); noise({ dur: 0.1, gain: 0.12 }); },
  heroHit: () => { tone({ freq: 98, end: 44, type: 'sawtooth', dur: 0.3, gain: 0.2 }); noise({ dur: 0.22, gain: 0.16, low: 200 }); },
  death: () => tone({ freq: 320, end: 60, type: 'triangle', dur: 0.4, gain: 0.18 }),
  ward: () => tone({ freq: 1180, end: 1560, type: 'sine', dur: 0.22, gain: 0.14 }),
  heal: () => [523, 659, 784].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.3, gain: 0.13, delay: i * 0.07 })),
  buff: () => [392, 587].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.24, gain: 0.14, delay: i * 0.06 })),
  resonance: (suit) => {
    const base = { ember: 440, tide: 349, thorn: 392, gale: 523 }[suit] || 440;
    [1, 1.25, 1.5, 2].forEach((m, i) => tone({ freq: base * m, type: 'triangle', dur: 0.36, gain: 0.16, delay: i * 0.06 }));
    noise({ dur: 0.4, gain: 0.05, low: 1200, high: 5200 });
  },
  turn: () => tone({ freq: 494, end: 659, type: 'triangle', dur: 0.18, gain: 0.13 }),
  error: () => tone({ freq: 160, end: 120, type: 'square', dur: 0.14, gain: 0.1 }),
  victory: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.5, gain: 0.18, delay: i * 0.11 })),
  defeat: () => [330, 294, 262, 196].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.55, gain: 0.16, delay: i * 0.16 })),
};
