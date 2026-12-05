/*
 * İşlem sesleri (tamamı Web Audio ile üretilir, ses dosyası yoktur).
 * Seslerin birbirine karışmaması ve mobilde yük olmaması için aynı anda en fazla
 * MAX_VOICES ses çalar ve aynı ses çok sık tekrar edilmez.
 */
(function () {
'use strict';

const MAX_VOICES = 5;
const lastPlayed = {};
let voices = 0, noiseBuffer = null, noiseOwner = null;

function context() {
  try {
    if (!audioCtx) return null; // ilk dokunuştan önce ses açılmaz
    if (noiseOwner !== audioCtx) {
      noiseOwner = audioCtx;
      noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return audioCtx;
  } catch (e) { return null; }
}
function envelope(a, node, at, vol, dur) {
  const gain = a.createGain();
  gain.gain.setValueAtTime(vol, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + dur);
  node.connect(gain);
  gain.connect(a.destination);
}
// Filtrelenmiş gürültü: çarpma, çıtırtı, hışırtı
function noise(a, delay, type, freq, vol, dur) {
  const at = a.currentTime + delay, src = a.createBufferSource(), filter = a.createBiquadFilter();
  src.buffer = noiseBuffer;
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = type === 'bandpass' ? 3 : 0.8;
  src.connect(filter);
  envelope(a, filter, at, vol, dur);
  src.start(at, Math.random() * 0.4);
  src.stop(at + dur);
}
function tone(a, delay, shape, from, to, vol, dur) {
  const at = a.currentTime + delay, osc = a.createOscillator();
  osc.type = shape;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + dur);
  envelope(a, osc, at, vol, dur);
  osc.start(at);
  osc.stop(at + dur);
}

// ad: [en az tekrar aralığı (ms), süre (sn), çalma işlevi]
const SOUNDS = {
  stone: [90, 0.12, a => { noise(a, 0, 'bandpass', 2600, 0.22, 0.07); tone(a, 0, 'square', 1150, 520, 0.05, 0.05); }],
  metal: [90, 0.22, a => { tone(a, 0, 'triangle', 1650, 1250, 0.09, 0.2); noise(a, 0, 'bandpass', 3400, 0.14, 0.05); }],
  wood: [90, 0.14, a => { noise(a, 0, 'lowpass', 750, 0.3, 0.09); tone(a, 0, 'triangle', 200, 85, 0.2, 0.13); }],
  rockBreak: [200, 0.55, a => {
    noise(a, 0, 'lowpass', 950, 0.36, 0.45);
    [0.09, 0.17, 0.27].forEach(d => noise(a, d, 'bandpass', 1500 + d * 2400, 0.16, 0.07));
  }],
  treeFall: [300, 1.35, a => {
    tone(a, 0, 'sawtooth', 170, 55, 0.07, 0.8);
    [0.05, 0.2, 0.38].forEach(d => noise(a, d, 'bandpass', 900, 0.14, 0.06));
    noise(a, 0.85, 'lowpass', 260, 0.45, 0.5);
    noise(a, 0.85, 'highpass', 2600, 0.1, 0.3);
  }],
  branch: [110, 0.22, a => [0, 0.05, 0.12].forEach(d => noise(a, d, 'highpass', 1900, 0.17, 0.035))],
  leaves: [110, 0.18, a => noise(a, 0, 'highpass', 3200, 0.09, 0.17)],
  collect: [90, 0.18, a => { tone(a, 0, 'sine', 640, 700, 0.07, 0.08); tone(a, 0.07, 'sine', 960, 1040, 0.07, 0.1); }],
  torchOn: [150, 0.5, a => {
    noise(a, 0, 'bandpass', 520, 0.26, 0.4);
    [0.06, 0.15, 0.31].forEach(d => noise(a, d, 'highpass', 2400, 0.09, 0.025));
  }],
  torchOff: [150, 0.35, a => { noise(a, 0, 'highpass', 1500, 0.13, 0.32); tone(a, 0, 'sine', 240, 90, 0.07, 0.2); }],
  blocked: [220, 0.15, a => { tone(a, 0, 'square', 120, 80, 0.07, 0.13); noise(a, 0, 'lowpass', 240, 0.12, 0.1); }],
  done: [250, 0.3, a => { tone(a, 0, 'triangle', 520, 540, 0.07, 0.1); tone(a, 0.1, 'triangle', 780, 800, 0.07, 0.18); }]
};

window.SES = {
  names: Object.keys(SOUNDS),
  active: () => voices,
  play(name) {
    const sound = SOUNDS[name];
    if (!sound || !state.soundOn || document.hidden) return false;
    const now = performance.now();
    if (now - (lastPlayed[name] || -1e9) < sound[0] || voices >= MAX_VOICES) return false;
    const a = context();
    if (!a) return false;
    lastPlayed[name] = now;
    try { sound[2](a); } catch (e) { return false; }
    voices++;
    setTimeout(() => { voices--; }, sound[1] * 1000 + 40);
    return true;
  }
};
})();
