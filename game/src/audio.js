// Procedural sound: soft wind, a delivery chime, the Bellspire bell,
// footsteps on grass and planks, and the airship's puttering propeller.
// Everything is synthesised; the game ships no audio files.

let ctx = null;
let master = null;
let windGain = null;
let propOsc = null;
let propGain = null;
export let muted = false;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startWind();
  startPropeller();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function startWind() {
  const length = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.97 + white * 0.03;   // brown-ish, gentle
    data[i] = last * 3.2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  windGain = ctx.createGain();
  windGain.gain.value = 0.05;
  source.connect(filter).connect(windGain).connect(master);
  source.start();
  // Slow gusts.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(windGain.gain);
  lfo.start();
}

function startPropeller() {
  propOsc = ctx.createOscillator();
  propOsc.type = 'sawtooth';
  propOsc.frequency.value = 42;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 240;
  propGain = ctx.createGain();
  propGain.gain.value = 0;
  propOsc.connect(filter).connect(propGain).connect(master);
  propOsc.start();
}

// Called each frame: wind rises with altitude and speed, propeller with thrust.
export function updateAudio(altitude01, speed01, flying) {
  if (!ctx) return;
  const t = ctx.currentTime;
  if (windGain) windGain.gain.setTargetAtTime(0.04 + altitude01 * 0.05 + speed01 * 0.05, t, 0.4);
  if (propGain) propGain.gain.setTargetAtTime(flying ? 0.035 + speed01 * 0.05 : 0, t, 0.25);
  if (propOsc) propOsc.frequency.setTargetAtTime(40 + speed01 * 38, t, 0.2);
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function sfxStep(onBridge) {
  tone(onBridge ? 180 : 120, 0.07, 'triangle', 0.05, 0, onBridge ? 120 : 80);
}

export function sfxJump() {
  tone(320, 0.16, 'sine', 0.06, 0, 520);
}

export function sfxTalk() {
  tone(660, 0.09, 'sine', 0.05);
  tone(880, 0.12, 'sine', 0.04, 0.07);
}

export function sfxAccept() {
  tone(523, 0.14, 'triangle', 0.08);
  tone(659, 0.14, 'triangle', 0.08, 0.09);
  tone(784, 0.22, 'triangle', 0.08, 0.18);
}

export function sfxDeliver() {
  // A little post-office chime: three notes and a coin sparkle.
  tone(784, 0.3, 'sine', 0.1);
  tone(988, 0.3, 'sine', 0.1, 0.1);
  tone(1175, 0.45, 'sine', 0.1, 0.2);
  tone(1568, 0.25, 'triangle', 0.05, 0.32);
  tone(2093, 0.3, 'triangle', 0.04, 0.4);
}

export function sfxBell() {
  tone(392, 2.4, 'sine', 0.12);
  tone(587, 1.8, 'sine', 0.05);
  tone(784, 1.2, 'sine', 0.03);
}

export function sfxBoard() {
  tone(220, 0.12, 'triangle', 0.07, 0, 330);
}

export function sfxFall() {
  tone(600, 0.5, 'sine', 0.05, 0, 180);
}
