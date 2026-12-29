// All sound is synthesized with WebAudio: stone rumble, granite clack,
// sweeping swish and a small end-of-end chime. No audio files, no network.
let ctx = null;
let master = null;
let rumbleGain = null;
export let soundOn = true;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.55;
  master.connect(ctx.destination);
  // Looping filtered noise = the stone rumbling over pebbled ice.
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { // brownish noise
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  rumbleGain = ctx.createGain(); rumbleGain.gain.value = 0;
  src.connect(filter).connect(rumbleGain).connect(master);
  src.start();
}
export function setRumble(level) { // 0..1 from the fastest stone
  if (!ctx || !rumbleGain) return;
  const target = soundOn ? Math.min(0.5, level * 0.5) : 0;
  rumbleGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
}
function noiseBurst({ freq, q = 1, dur = 0.12, gain = 0.4, type = 'bandpass' }) {
  if (!ctx || !soundOn) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start();
}
export function clack(power) { // granite on granite
  noiseBurst({ freq: 2100, q: 6, dur: 0.09, gain: Math.min(0.7, 0.15 + power / 420) });
  noiseBurst({ freq: 640, q: 2, dur: 0.14, gain: Math.min(0.4, power / 700) });
}
export function swish() { noiseBurst({ freq: 3200, q: 0.7, dur: 0.16, gain: 0.10, type: 'highpass' }); }
export function release() { noiseBurst({ freq: 900, q: 1, dur: 0.2, gain: 0.12 }); }
export function chime(good) {
  if (!ctx || !soundOn) return;
  const notes = good ? [523.25, 659.25, 783.99] : [392, 329.63];
  notes.forEach((f, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = f;
    const t = ctx.currentTime + i * 0.14;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    osc.connect(g).connect(master);
    osc.start(t); osc.stop(t + 0.75);
  });
}
export function toggleSound() {
  soundOn = !soundOn;
  if (!soundOn) setRumble(0);
  return soundOn;
}
