// audio.js — one job: every sound in the game, synthesised with WebAudio (no files, no network).
// A cast whooshes, the bobber plops, a bite dings twice, the reel clicks under tension, a catch
// lands with a little three-note lift, and a snapped line cracks. M mutes.
let ctx = null;
let muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(dur, gain = 0.08, freq = 900, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const buf = c.createBuffer(1, Math.max(1, c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}
export const sfx = {
  cast() { noise(0.35, 0.10, 1400); },
  plop() { tone(320, 0.18, 'sine', 0.14, 90); noise(0.12, 0.05, 700); },
  nibble() { tone(660, 0.07, 'triangle', 0.05); },
  bite() { tone(880, 0.12, 'triangle', 0.16); tone(1174, 0.16, 'triangle', 0.16, null, 0.11); noise(0.2, 0.08, 900); },
  hook() { tone(440, 0.15, 'square', 0.07, 880); },
  reelClick() { noise(0.03, 0.035, 2400); },
  splash() { noise(0.3, 0.11, 800); },
  caught(rare) {
    tone(523, 0.16, 'triangle', 0.14); tone(659, 0.16, 'triangle', 0.14, null, 0.13);
    tone(784, 0.28, 'triangle', 0.16, null, 0.26);
    if (rare) { tone(1046, 0.4, 'triangle', 0.16, null, 0.42); tone(1318, 0.5, 'sine', 0.12, null, 0.58); }
    noise(0.35, 0.09, 750);
  },
  snap() { noise(0.08, 0.2, 3200); tone(180, 0.3, 'sawtooth', 0.08, 60, 0.03); },
  coin() { tone(988, 0.09, 'square', 0.06); tone(1318, 0.18, 'square', 0.06, null, 0.08); },
  buy() { tone(659, 0.1, 'triangle', 0.12); tone(988, 0.2, 'triangle', 0.12, null, 0.09); },
  denied() { tone(196, 0.18, 'square', 0.07); },
};
