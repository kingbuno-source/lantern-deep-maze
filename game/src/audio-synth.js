// audio-synth.js — every sound is synthesized: footsteps on stone,
// key chimes, door groans, trap snaps, sentry bells, the exit chord.
let ctx = null;
export function ensureAudio() {
  if (!ctx && typeof window !== "undefined" && window.AudioContext) {
    try { ctx = new window.AudioContext(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain, slideTo, delay) {
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain || 0.08, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
export const sfx = {
  step() { tone(120 + Math.random() * 40, 0.05, "triangle", 0.018, 70); },
  gem() { tone(1180, 0.14, "sine", 0.07); tone(1760, 0.2, "sine", 0.05, null, 0.06); },
  key() { tone(880, 0.12, "square", 0.035); tone(1320, 0.22, "square", 0.03, null, 0.09); },
  door() { tone(90, 0.55, "sawtooth", 0.06, 55); tone(523, 0.3, "sine", 0.05, null, 0.3); },
  locked() { tone(160, 0.12, "square", 0.05, 120); tone(160, 0.12, "square", 0.05, 120, 0.16); },
  trap() { tone(2400, 0.08, "square", 0.06, 300); tone(140, 0.25, "sawtooth", 0.07, 60, 0.04); },
  hurt() { tone(392, 0.3, "sawtooth", 0.07, 196); },
  bell() { tone(1568, 0.5, "sine", 0.045); tone(2093, 0.4, "sine", 0.03, null, 0.05); },
  pick() { tone(700, 0.09, "square", 0.05, 220); tone(90, 0.3, "triangle", 0.08, 50, 0.05); },
  compass() { tone(659, 0.16, "sine", 0.05); tone(988, 0.24, "sine", 0.05, null, 0.1); },
  clear() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.42, "triangle", 0.07, null, i * 0.12)); },
  gameover() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, "triangle", 0.07, null, i * 0.18)); },
};
