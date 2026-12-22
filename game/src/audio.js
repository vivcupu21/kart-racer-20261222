// Tiny WebAudio synth: engine hum, pickup chime, boost whoosh, spin wobble.
// Everything is generated — the game ships no audio files and asks for no network.
let ctx = null, engine = null, engineGain = null, muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 60;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 520;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
  } catch { ctx = null; }
}

export function setEngine(speedFrac, racing) {
  if (!ctx || !engine) return;
  const t = ctx.currentTime;
  engine.frequency.setTargetAtTime(55 + speedFrac * 165, t, 0.06);
  engineGain.gain.setTargetAtTime(muted || !racing ? 0 : 0.028 + speedFrac * 0.03, t, 0.09);
}

function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur);
}

export const sfx = {
  count: () => tone(440, 0.16, 'square', 0.08),
  go: () => { tone(880, 0.4, 'square', 0.1); tone(1320, 0.4, 'sine', 0.08); },
  pickup: () => { tone(990, 0.09, 'sine', 0.1); setTimeout(() => tone(1480, 0.12, 'sine', 0.1), 70); },
  boost: () => tone(320, 0.45, 'sawtooth', 0.07, 720),
  throwIt: () => tone(700, 0.2, 'sine', 0.08, -420),
  hit: () => tone(180, 0.35, 'triangle', 0.14, -110),
  blocked: () => tone(620, 0.18, 'triangle', 0.1, 240),
  lap: () => { tone(784, 0.12, 'sine', 0.1); setTimeout(() => tone(1046, 0.2, 'sine', 0.1), 110); },
  finish: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'triangle', 0.12), i * 150)),
};
export function toggleMute() { muted = !muted; return muted; }
