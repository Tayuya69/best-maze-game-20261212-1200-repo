// audio.js — every sound is synthesized with WebAudio: shard chimes,
// the gate fanfare, a wasp sting buzz, footsteps on stone. No files.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, startIn, length, type, volume, slideTo) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + startIn;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + length);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume || 0.12, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.05);
}

export const sounds = {
  step() { tone(190 + Math.random() * 40, 0, 0.06, "triangle", 0.025); },
  dash() { tone(420, 0, 0.22, "sawtooth", 0.045, 980); },
  shard() {
    tone(1318, 0, 0.16, "sine", 0.14);
    tone(1760, 0.07, 0.22, "sine", 0.13);
    tone(2637, 0.14, 0.3, "sine", 0.09);
  },
  seed() {
    tone(880, 0, 0.12, "triangle", 0.12);
    tone(1175, 0.08, 0.18, "triangle", 0.12);
  },
  gateOpen() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.42, "triangle", 0.14));
  },
  sting() {
    tone(220, 0, 0.3, "sawtooth", 0.11, 110);
    tone(233, 0.02, 0.3, "square", 0.05, 116);
  },
  spray() { tone(2400, 0, 0.18, "sine", 0.02, 1500); },
  win() {
    [659, 784, 988, 1319, 1568, 2093].forEach((f, i) => tone(f, i * 0.11, 0.5, "triangle", 0.15));
  },
  lose() {
    [494, 440, 370, 294].forEach((f, i) => tone(f, i * 0.16, 0.4, "triangle", 0.12));
  },
  click() { tone(740, 0, 0.07, "triangle", 0.08); },
  locked() { tone(196, 0, 0.14, "square", 0.06); tone(196, 0.16, 0.14, "square", 0.06); },
};
