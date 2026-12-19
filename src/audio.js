// Áudio via WebAudio: SFX sintetizados + sequenciador de música com lookahead.
// master -> compressor -> destination; buses sfxBus/musicBus. Picos <= 0.08.
// Nada de arquivos nem rede; nós desconectados ao terminar.

let ctx = null;
let _muted = false;
let master = null, sfxBus = null, musicBus = null, revGain = null;
let noiseBuf = null;
let visHooked = false;

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function ensure() {
  if (ctx) return true;
  try {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 12;
    comp.ratio.value = 6;
    comp.connect(ctx.destination);
    master = ctx.createGain();
    master.gain.value = _muted ? 0 : 0.9;
    master.connect(comp);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.9;
    sfxBus.connect(master);
    // profundidade dos SFX: send de delay com feedback (criado 1x no ensure)
    const send = ctx.createGain();
    send.gain.value = 0.16;
    const dly = ctx.createDelay(0.5);
    dly.delayTime.value = 0.11;
    const fb = ctx.createGain();
    fb.gain.value = 0.22;
    sfxBus.connect(dly);
    dly.connect(fb);
    fb.connect(dly);
    dly.connect(send);
    send.connect(master);
    // reverb procedural (convolver com IR gerada): wet varia por tema
    revGain = ctx.createGain();
    revGain.gain.value = 0.08;
    const conv = ctx.createConvolver();
    const irLen = Math.floor(ctx.sampleRate * 1.1);
    const ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const c = ir.getChannelData(ch);
      for (let i = 0; i < irLen; i++) c[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.8);
    }
    conv.buffer = ir;
    sfxBus.connect(revGain);
    revGain.connect(conv);
    conv.connect(master);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.8;
    musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (!visHooked && globalThis.document) {
      visHooked = true;
      document.addEventListener('visibilitychange', () => {
        try {
          if (!ctx || ctx.state === 'closed') return;
          if (document.hidden) ctx.suspend();
          else if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        } catch { /* áudio nunca derruba o jogo */ }
      });
    }
    return true;
  } catch {
    ctx = null;
    return false;
  }
}

function tone(bus, when, seg, pan = 0) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t1 = when + seg.dur;
  osc.type = seg.wave;
  osc.frequency.setValueAtTime(seg.f0, when);
  if (seg.f1) osc.frequency.linearRampToValueAtTime(seg.f1, t1);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(seg.peak, when + Math.min(0.01, seg.dur * 0.3));
  gain.gain.exponentialRampToValueAtTime(0.0001, t1);
  if (pan) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    osc.connect(gain);
    gain.connect(p).connect(bus);
  } else {
    osc.connect(gain).connect(bus);
  }
  osc.start(when);
  osc.stop(t1 + 0.02);
  osc.onended = () => {
    try { osc.disconnect(); gain.disconnect(); } catch { /* já desconectado */ }
  };
}

function noise(bus, when, dur, peak, filterType, freq, pan = 0) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const flt = ctx.createBiquadFilter();
  flt.type = filterType;
  flt.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(peak, when + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  src.connect(flt).connect(gain);
  if (pan) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    gain.connect(p).connect(bus);
  } else {
    gain.connect(bus);
  }
  src.start(when);
  src.stop(when + dur + 0.02);
  src.onended = () => {
    try { src.disconnect(); flt.disconnect(); gain.disconnect(); } catch { /* já desconectado */ }
  };
}

const kick = (bus, when, peak = 0.08) =>
  tone(bus, when, { f0: 150, f1: 45, wave: 'sine', dur: 0.12, peak });
const snare = (bus, when) => noise(bus, when, 0.09, 0.05, 'bandpass', 1800);
const hat = (bus, when, peak = 0.02) => noise(bus, when, 0.04, peak, 'highpass', 6500);

// SFX: blips curtos sintetizados, sem arquivos, sem rede.
// Cadeias pentatônicas: eventos repetidos em <1.1s sobem a escala.
const CHAINS = {
  coin:  [0, 2, 4, 7, 9],
  stomp: [0, 3, 5, 7, 10],
  power: [0, 4, 7, 12, 16],
  shoot: [0, 3, 7, 10, 14],
};
const chainIdx = {};
const chainLast = {};
const SOUNDS = {
  jump:     [{ f0: 300, f1: 720, wave: 'square',   dur: 0.12, peak: 0.07, t: 0 }],
  coin:     [{ f0: 988, wave: 'square', dur: 0.07, peak: 0.07, t: 0 },
             { f0: 1319, wave: 'square', dur: 0.12, peak: 0.07, t: 0.07 },
             { f0: 1568, wave: 'square', dur: 0.16, peak: 0.05, t: 0.14 }],
  stomp:    [{ f0: 420, f1: 110, wave: 'square',   dur: 0.10, peak: 0.08, t: 0 }],
  shoot:    [{ f0: 920, f1: 240, wave: 'square',   dur: 0.07, peak: 0.06, t: 0 },
             { n: { dur: 0.05, peak: 0.04, type: 'highpass', f0: 2500 }, t: 0 }],
  hit:      [{ f0: 240, f1: 90,  wave: 'square',   dur: 0.06, peak: 0.06, t: 0 }],
  land:     [{ f0: 140, f1: 60,  wave: 'triangle', dur: 0.05, peak: 0.05, t: 0 }],
  hurt:     [{ f0: 260, f1: 60,  wave: 'sawtooth', dur: 0.25, peak: 0.07, t: 0 },
             { n: { dur: 0.12, peak: 0.03, type: 'lowpass', f0: 800 }, t: 0 }],
  power:    [{ f0: 523, wave: 'triangle', dur: 0.06, peak: 0.07, t: 0 },
             { f0: 659, wave: 'triangle', dur: 0.06, peak: 0.07, t: 0.06 },
             { f0: 784, wave: 'triangle', dur: 0.06, peak: 0.07, t: 0.12 },
             { f0: 1047, wave: 'triangle', dur: 0.14, peak: 0.07, t: 0.18 }],
  boss:     [{ f0: 110, f1: 55, wave: 'square',    dur: 0.25, peak: 0.08, t: 0 },
             { f0: 55,  f1: 40, wave: 'sine',      dur: 0.5,  peak: 0.07, t: 0 },
             { n: { dur: 0.3, peak: 0.04, type: 'bandpass', f0: 300 }, t: 0 }],
  explode:  [{ f0: 160, f1: 30, wave: 'sine',      dur: 0.5,  peak: 0.08, t: 0 },
             { n: { dur: 0.4, peak: 0.07, type: 'lowpass', f0: 1400 }, t: 0 },
             { f0: 70,  f1: 28, wave: 'sine',      dur: 0.6,  peak: 0.06, t: 0.06 }],
  busa:     [{ f0: 392, wave: 'square', dur: 0.18, peak: 0.08, t: 0 },
             { f0: 494, wave: 'square', dur: 0.22, peak: 0.08, t: 0.18 }],
  screech:  [{ n: { dur: 0.12, peak: 0.05, type: 'bandpass', f0: 1200 } },
             { n: { dur: 0.14, peak: 0.04, type: 'bandpass', f0: 700, t: 0.1 } }],
  clear:    [{ f0: 659, wave: 'square', dur: 0.08, peak: 0.06, t: 0 },
             { f0: 784, wave: 'square', dur: 0.08, peak: 0.06, t: 0.08 },
             { f0: 988, wave: 'square', dur: 0.08, peak: 0.06, t: 0.16 },
             { f0: 1319, wave: 'square', dur: 0.2, peak: 0.06, t: 0.24 },
             { n: { dur: 0.9, peak: 0.03, type: 'bandpass', f0: 1200 }, t: 0.1 },
             { f0: 1760, f1: 2640, wave: 'triangle', dur: 0.5, peak: 0.03, t: 0.3 },
             { f0: 2093, f1: 3136, wave: 'triangle', dur: 0.45, peak: 0.025, t: 0.55 }],
  gameover: [{ f0: 392, wave: 'triangle', dur: 0.14, peak: 0.07, t: 0 },
             { f0: 330, wave: 'triangle', dur: 0.14, peak: 0.07, t: 0.14 },
             { f0: 262, f1: 196, wave: 'triangle', dur: 0.3, peak: 0.07, t: 0.28 },
             { f0: 98, f1: 62, wave: 'sine', dur: 0.9, peak: 0.045, t: 0.28 }],
  win:      [{ f0: 523, wave: 'square', dur: 0.09, peak: 0.06, t: 0 },
             { f0: 659, wave: 'square', dur: 0.09, peak: 0.06, t: 0.09 },
             { f0: 784, wave: 'square', dur: 0.09, peak: 0.06, t: 0.18 },
             { f0: 1047, wave: 'square', dur: 0.25, peak: 0.06, t: 0.27 }],
  start:    [{ f0: 440, f1: 880, wave: 'square',   dur: 0.15, peak: 0.07, t: 0 }],
};

// Ambiência: uma camada ativa por vez; fade-out e desconexão ao parar.
let amb = null;
let ambLifeTimer = null;

// swell de ruído com ataque longo (galera do sambódromo)
function swell(bus, when, dur, peak, freq) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const flt = ctx.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.value = freq;
  flt.Q.value = 1.1;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(peak, when + dur * 0.45);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  src.connect(flt).connect(gain).connect(bus);
  src.start(when);
  src.stop(when + dur + 0.02);
  src.onended = () => {
    try { src.disconnect(); flt.disconnect(); gain.disconnect(); } catch { /* ok */ }
  };
}

function clearAmbLife() {
  if (ambLifeTimer) { clearTimeout(ambLifeTimer); ambLifeTimer = null; }
}

// vida agendada da ambiência: gaivota / rádio / galera, picos <= 0.028
function armAmbLife(name) {
  clearAmbLife();
  if (!name) return;
  const wait = ({ copacabana: 6, morro: 10, sambodromo: 8 }[name] || 8) * 1000 +
    Math.random() * 4000;
  ambLifeTimer = setTimeout(() => {
    ambLifeTimer = null;
    try {
      if (ctx && ctx.state !== 'closed' && amb) {
        const w = ctx.currentTime + 0.02;
        if (name === 'copacabana') {
          tone(master, w, { f0: 1250, f1: 950, wave: 'sine', dur: 0.13, peak: 0.02 });
          tone(master, w + 0.19, { f0: 1150, f1: 850, wave: 'sine', dur: 0.11, peak: 0.016 });
          // quebra da onda na areia: ruído filtrado longo, pico <= 0.028
          swell(master, w + 0.7, 2.4, 0.024, 620);
        } else if (name === 'sambodromo') {
          swell(master, w, 1.3, 0.028, 750);
          // apito da arquibancada: sweep agudo curto
          tone(master, w + 0.9, { f0: 1900, f1: 2500, wave: 'sine', dur: 0.22, peak: 0.016 });
          // pulso de surdo: 4 batidas graves espaçadas (bateria de samba)
          for (let k = 0; k < 4; k++) {
            tone(master, w + 0.4 + k * 0.35, { f0: 75, f1: 45, wave: 'sine', dur: 0.16, peak: 0.026 });
          }
        } else {
          // trovão distante: rumble grave casando com o relâmpago da cena
          swell(master, w + 0.4, 2.2, 0.026, 110);
          tone(master, w, { f0: 660, wave: 'square', dur: 0.06, peak: 0.013 });
          tone(master, w + 0.09, { f0: 880, wave: 'square', dur: 0.06, peak: 0.013 });
          tone(master, w + 0.18, { f0: 520, wave: 'square', dur: 0.1, peak: 0.011 });
        }
      }
    } catch { /* áudio nunca derruba o jogo */ }
    armAmbLife(name);
  }, wait);
}

function stopAmbience() {
  clearAmbLife();
  if (!amb) return;
  const a = amb;
  amb = null;
  try {
    if (!ctx || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    a.gain.gain.cancelScheduledValues(now);
    a.gain.gain.setValueAtTime(a.gain.gain.value, now);
    a.gain.gain.linearRampToValueAtTime(0.0001, now + 0.4);
    a.src.stop(now + 0.5);
    a.lfo.stop(now + 0.5);
    if (a.pLfo) a.pLfo.stop(now + 0.5);
    a.src.onended = () => {
      try {
        a.src.disconnect(); a.flt.disconnect(); a.gain.disconnect();
        a.lfo.disconnect(); a.lfoGain.disconnect();
        if (a.pan) a.pan.disconnect();
        if (a.pLfo) { a.pLfo.disconnect(); a.pLfoGain.disconnect(); }
      } catch { /* já desconectado */ }
    };
  } catch { /* já desconectado */ }
}

export const Sfx = {
  init() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  },
  play(name, pan = 0) {
    try {
      if (_muted || !ctx || ctx.state === 'closed') return;
      let segs = SOUNDS[name];
      if (!segs) return;
      const step = CHAINS[name];
      if (step) {
        // cadeia de repetições sobe a escala, zera após 1.1s
        const now = ctx.currentTime;
        chainIdx[name] = now - (chainLast[name] ?? -9) < 1.1 ? Math.min((chainIdx[name] ?? 0) + 1, 4) : 0;
        chainLast[name] = now;
        const r = Math.pow(2, step[chainIdx[name]] / 12);
        segs = segs.map((s) => (s.f1 ? { ...s, f0: s.f0 * r, f1: s.f1 * r } : { ...s, f0: s.f0 * r }));
      }
      // sons grandes abrem espaço: ambiência faz duck e volta a subir
      if (amb && (name === 'explode' || name === 'boss' || name === 'clear' || name === 'hurt' || name === 'power')) {
        const a = amb;
        const nowD = ctx.currentTime;
        a.gain.gain.setTargetAtTime(a.baseG * 0.35, nowD, 0.05);
        a.gain.gain.setTargetAtTime(a.baseG, nowD + 0.7, 0.35);
      }
      let when = ctx.currentTime + 0.01;
      for (const seg of segs) {
        const w = when + (seg.t || 0);
        if (seg.n) noise(sfxBus, w, seg.n.dur, seg.n.peak, seg.n.type || 'lowpass', seg.n.f0 || 1000, pan);
        else tone(sfxBus, w, seg, pan);
      }
    } catch { /* áudio nunca derruba o jogo */ }
  },
  setMuted(bool) {
    _muted = !!bool;
    try { if (master) master.gain.value = _muted ? 0 : 0.9; } catch { /* ok */ }
  },
  get muted() { return _muted; },
  // Ambiência por fase: ruído filtrado em loop (ondas/vento/murmúrio).
  // Pico <= 0.03 (base + LFO). Nós desconectados no stop.
  setAmbience(name) {
    try {
      stopAmbience();
      if (!name) {
        if (revGain && ctx) revGain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
        return;
      }
      if (!ensure()) return;
      const cfg = {
        copacabana: { type: 'lowpass', f: 420, q: 0.7, g: 0.022, lfoF: 0.13, lfoD: 0.008, panF: 0.06, panD: 0.6 },
        morro: { type: 'bandpass', f: 620, q: 0.7, g: 0.018, lfoF: 0.07, lfoD: 0.006, panF: 0.04, panD: 0.45 },
        sambodromo: { type: 'bandpass', f: 900, q: 0.9, g: 0.02, lfoF: 0.5, lfoD: 0.008, panF: 0.05, panD: 0.55 },
      }[name];
      if (!cfg) return;
      if (revGain && ctx) {
        const wet = { copacabana: 0.05, morro: 0.08, sambodromo: 0.22 }[name] || 0.08;
        revGain.gain.setTargetAtTime(wet, ctx.currentTime, 0.2);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const flt = ctx.createBiquadFilter();
      flt.type = cfg.type;
      flt.frequency.value = cfg.f;
      flt.Q.value = cfg.q;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(cfg.g, ctx.currentTime + 1.2);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = cfg.lfoF;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = cfg.lfoD;
      lfo.connect(lfoGain).connect(gain.gain);
      // deriva estéreo lenta: a ambiência desliza entre os ouvidos
      const pan = ctx.createStereoPanner();
      const pLfo = ctx.createOscillator();
      pLfo.frequency.value = cfg.panF;
      const pLfoGain = ctx.createGain();
      pLfoGain.gain.value = cfg.panD;
      pLfo.connect(pLfoGain).connect(pan.pan);
      src.connect(flt).connect(gain).connect(pan).connect(master);
      src.start();
      lfo.start();
      pLfo.start();
      amb = { src, flt, gain, lfo, lfoGain, pan, pLfo, pLfoGain, baseG: cfg.g };
      armAmbLife(name);
    } catch { /* áudio nunca derruba o jogo */ }
  },
};
// ---------------------------------------------------------------------------
// Música: sequenciador por steps (16 por compasso) com lookahead 25ms/0.12s.
// Vozes: kick/snare/hat/bass/lead/chord; pico por voz <= 0.08.
// ---------------------------------------------------------------------------

const S = (arr) => arr;
const P = (pairs) => {
  const o = new Array(16).fill(0);
  for (const [i, m] of pairs) o[i] = m;
  return o;
};
const ALT = [1, 3, 5, 7, 9, 11, 13, 15];
const PAN = [2, 6, 10, 14]; // pandeiro: contratempo
const ALL = Array.from({ length: 16 }, (_, i) => i);
const QU = [0, 4, 8, 12];
const EIG = [0, 2, 4, 6, 8, 10, 12, 14];

// Acordes: C G Am F (maior) e vozes menores para boss.
const CH_C = [[60, 64, 67], [59, 62, 67], [57, 60, 64], [53, 57, 60]];
const CH_M = [[57, 60, 64], [56, 59, 64], [57, 60, 64], [55, 59, 62]];

const TRACKS = {
  // Title: marcha leve de apresentão.
  title: {
    bpm: 120,
    bars: [
      { k: S([0, 8]), s: S([8]), h: S(ALT), b: P([[0, 36], [8, 36]]), l: P([[0, 72], [4, 76], [8, 79], [12, 76]]), c: CH_C },
      { k: S([0, 8]), s: S([8]), h: S(ALT), b: P([[0, 31], [8, 31]]), l: P([[0, 71], [4, 74], [8, 79], [12, 74]]), c: CH_C },
      { k: S([0, 8]), s: S([8]), h: S(ALT), b: P([[0, 45], [8, 45]]), l: P([[0, 72], [6, 76], [12, 81]]), c: CH_C },
      { k: S([0, 8, 14]), s: S([8]), h: S(ALT), b: P([[0, 41], [8, 41]]), l: P([[0, 77], [4, 76], [8, 72], [12, 69]]), c: CH_C },
      // variação B
      { k: S([0, 8]), s: S([8]), h: S(ALT), p: S(PAN), b: P([[0, 36], [6, 43], [8, 36]]), l: P([[0, 76], [4, 79], [8, 81], [12, 79]]), c: CH_C },
      { k: S([0, 8]), s: S([8]), h: S(ALT), p: S(PAN), b: P([[0, 31], [6, 38], [8, 31]]), l: P([[0, 74], [4, 77], [8, 83], [12, 77]]), c: CH_C },
      { k: S([0, 8]), s: S([8, 14]), h: S(ALT), p: S(PAN), b: P([[0, 45], [6, 52], [8, 45]]), l: P([[0, 81], [4, 79], [8, 76], [12, 72]]), c: CH_C },
      { k: S([0, 8, 10, 12, 14]), s: S([8]), h: S(ALT), p: S(PAN), b: P([[0, 41], [8, 41]]), l: P([[0, 77], [8, 72], [12, 74]]), c: CH_C },
    ],
  },
  // Fase 1: pagode de praia — tantz em 0/10, contratempo no baixo.
  fase1: {
    bpm: 102,
    bars: [
      { k: S([0, 10]), s: S([4, 12]), h: S(ALT), b: P([[0, 36], [3, 36], [6, 43], [8, 36], [11, 43], [14, 48]]), l: P([]), c: CH_C },
      { k: S([0, 10]), s: S([4, 12]), h: S(ALT), b: P([[0, 31], [3, 31], [6, 38], [8, 31], [11, 38], [14, 43]]), l: P([]), c: CH_C },
      { k: S([0, 10]), s: S([4, 12]), h: S(ALT), b: P([[0, 45], [3, 45], [6, 52], [8, 45], [11, 52], [14, 57]]), l: P([[0, 72], [2, 74], [4, 76], [8, 79], [12, 76]]), c: CH_C },
      { k: S([0, 10]), s: S([4, 12]), h: S(ALT), b: P([[0, 41], [3, 41], [6, 48], [8, 41], [11, 48], [14, 53]]), l: P([[4, 77], [8, 76], [12, 72]]), c: CH_C },
      // variação B
      { k: S([0, 10]), s: S([4, 12]), h: S(ALT), p: S(PAN), b: P([[0, 36], [3, 36], [6, 43], [8, 41], [11, 43], [14, 45]]), l: P([[0, 76], [6, 79], [10, 76]]), c: CH_C },
      { k: S([0, 10]), s: S([4, 12, 15]), h: S(ALT), p: S(PAN), b: P([[0, 31], [3, 31], [6, 38], [8, 36], [11, 38], [14, 40]]), l: P([[2, 74], [6, 77], [12, 74]]), c: CH_C },
      { k: S([0, 10]), s: S([4, 12]), h: S(ALT), p: S(PAN), b: P([[0, 45], [3, 45], [6, 52], [8, 50], [11, 52], [14, 55]]), l: P([[0, 79], [4, 81], [8, 84], [12, 79]]), c: CH_C },
      { k: S([0, 6, 10]), s: S([4, 12]), h: S(ALT), p: S(PAN), b: P([[0, 41], [3, 41], [6, 48], [8, 46], [11, 48], [14, 50]]), l: P([[4, 81], [8, 79], [12, 76]]), c: CH_C },
    ],
  },
  // Fase 2: bandinha de morro — caixa marchando, baixo em colcheias.
  fase2: {
    bpm: 132,
    bars: [
      { k: S(QU), s: S([4, 12]), h: S([2, 6, 10, 14]), b: P(EIG.map((i) => [i, 36])), l: P([]), c: CH_C },
      { k: S(QU), s: S([4, 12]), h: S([2, 6, 10, 14]), b: P(EIG.map((i) => [i, 31])), l: P([]), c: CH_C },
      { k: S(QU), s: S([4, 12]), h: S([2, 6, 10, 14]), b: P(EIG.map((i) => [i, 33])), l: P([[0, 76], [4, 77], [8, 76], [12, 72]]), c: CH_C },
      { k: S([0, 4, 8, 12, 15]), s: S([4, 12]), h: S([2, 6, 10, 14]), b: P(EIG.map((i) => [i, 31])), l: P([[0, 72], [8, 74]]), c: CH_C },
      // variação B
      { k: S(QU), s: S([4, 12]), h: S([2, 6, 10, 14]), p: S(PAN), b: P(EIG.map((i) => [i, 36])), l: P([[0, 72], [4, 76], [8, 79], [12, 84]]), c: CH_C },
      { k: S(QU), s: S([4, 12]), h: S([2, 6, 10, 14]), p: S(PAN), b: P(EIG.map((i) => [i, 31])), l: P([[0, 71], [4, 74], [8, 79], [12, 83]]), c: CH_C },
      { k: S(QU), s: S([4, 12, 14]), h: S([2, 6, 10, 14]), p: S(PAN), b: P(EIG.map((i) => [i, 33])), l: P([[0, 76], [4, 80], [8, 84], [12, 80]]), c: CH_C },
      { k: S([0, 4, 8, 10, 12, 14]), s: S([4, 12]), h: S([2, 6, 10, 14]), p: S(PAN), b: P(EIG.map((i) => [i, 31])), l: P([[0, 74], [8, 79], [12, 81]]), c: CH_C },
    ],
  },
  // Fase 3: samba-enredo — surdo em semínimas pontilhadas, cuíca no hat.
  fase3: {
    bpm: 96,
    bars: [
      { k: S([0, 3, 8, 11]), s: S([4, 12]), h: S(EIG), b: P([[0, 36], [4, 36], [8, 43], [12, 36]]), l: P([]), c: CH_C },
      { k: S([0, 3, 8, 11]), s: S([4, 12]), h: S(EIG), b: P([[0, 31], [4, 31], [8, 38], [12, 31]]), l: P([]), c: CH_C },
      { k: S([0, 3, 8, 11]), s: S([4, 12]), h: S(EIG), b: P([[0, 45], [4, 45], [8, 52], [12, 45]]), l: P([[0, 72], [8, 76], [12, 79]]), c: CH_C },
      { k: S([0, 3, 8, 11, 14]), s: S([4, 12]), h: S(EIG), b: P([[0, 41], [4, 41], [8, 48], [12, 41]]), l: P([[4, 77], [12, 76]]), c: CH_C },
      // variação B
      { k: S([0, 3, 8, 11]), s: S([4, 12]), h: S(EIG), p: S(PAN), b: P([[0, 36], [4, 36], [6, 43], [8, 43], [12, 36]]), l: P([[0, 72], [4, 76], [8, 79], [12, 84]]), c: CH_C },
      { k: S([0, 3, 8, 11]), s: S([4, 12]), h: S(EIG), p: S(PAN), b: P([[0, 31], [4, 31], [6, 38], [8, 38], [12, 31]]), l: P([[0, 71], [4, 74], [8, 79], [12, 83]]), c: CH_C },
      { k: S([0, 3, 8, 11]), s: S([4, 12]), h: S(EIG), p: S(PAN), b: P([[0, 45], [4, 45], [6, 52], [8, 52], [12, 45]]), l: P([[0, 79], [4, 84], [8, 88], [12, 84]]), c: CH_C },
      { k: S([0, 3, 8, 11, 13, 15]), s: S([4, 12]), h: S(EIG), p: S(PAN), b: P([[0, 41], [4, 41], [6, 48], [8, 48], [12, 43]]), l: P([[4, 81], [8, 79], [12, 76]]), c: CH_C },
    ],
  },
  // Boss: bicheiro — quatro forte, baixo cromático, lead menor tenso.
  boss: {
    bpm: 150,
    bars: [
      { k: S(QU), s: S([4, 12]), h: S(Array.from({ length: 16 }, (_, i) => i)), b: P(EIG.map((i) => [i, 33])), l: P([[0, 69], [3, 69], [6, 72], [8, 71], [11, 69]]), c: CH_M },
      { k: S(QU), s: S([4, 12]), h: S(Array.from({ length: 16 }, (_, i) => i)), b: P(EIG.map((i) => [i, 32])), l: P([[0, 68], [3, 68], [6, 71], [8, 69], [11, 68]]), c: CH_M },
      { k: S(QU), s: S([4, 12]), h: S(Array.from({ length: 16 }, (_, i) => i)), b: P(EIG.map((i) => [i, 33])), l: P([[0, 72], [4, 75], [8, 72], [12, 68]]), c: CH_M },
      { k: S([0, 4, 8, 12, 14]), s: S([4, 12, 15]), h: S(ALL), b: P(EIG.map((i) => [i, 31])), l: P([[0, 69], [8, 67], [12, 64]]), c: CH_M },
      // variação B
      { k: S(QU), s: S([4, 12]), h: S(ALL), b: P(EIG.map((i) => [i, 33])), l: P([[0, 72], [3, 72], [6, 75], [8, 74], [11, 72]]), c: CH_M },
      { k: S(QU), s: S([4, 12]), h: S(ALL), b: P(EIG.map((i) => [i, 32])), l: P([[0, 71], [3, 71], [6, 74], [8, 72], [11, 71]]), c: CH_M },
      { k: S(QU), s: S([4, 12, 15]), h: S(ALL), b: P(EIG.map((i) => [i, 35])), l: P([[0, 77], [4, 80], [8, 77], [12, 74]]), c: CH_M },
      { k: S([0, 4, 8, 10, 12, 14]), s: S([4, 12, 15]), h: S(ALL), b: P(EIG.map((i) => [i, 31])), l: P([[0, 72], [6, 71], [10, 69], [12, 67]]), c: CH_M },
    ],
  },
};

export const Music = {
  _id: null,
  _timer: null,
  _step: 0,
  _next: 0,
  get current() { return this._id; },
  play(id) {
    if (!TRACKS[id]) return;
    if (!ensure()) return;
    try {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (this._id === id && this._timer) return;
      this.stop();
      this._id = id;
      this._step = 0;
      this._next = ctx.currentTime + 0.06;
      this._timer = setInterval(() => this._tick(), 25);
      this._tick();
    } catch { /* áudio nunca derruba o jogo */ }
  },
  stop() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    this._id = null;
  },
  _tick() {
    try {
      if (!ctx || ctx.state === 'closed') { this.stop(); return; }
      const tr = TRACKS[this._id];
      if (!tr) return;
      // ctx suspenso (sem gesto ainda): não acumula notas velhas, só reposiciona.
      if (ctx.state !== 'running') {
        this._next = ctx.currentTime + 0.06;
        return;
      }
      const stepDur = 60 / tr.bpm / 4;
      while (this._next < ctx.currentTime + 0.12) {
        this._schedule(tr, this._step, this._next, stepDur);
        this._next += stepDur;
        this._step += 1;
      }
    } catch { /* áudio nunca derruba o jogo */ }
  },
  _schedule(tr, step, when, stepDur) {
    const bar = tr.bars[Math.floor(step / 16) % tr.bars.length];
    const s = step % 16;
    if (bar.k.includes(s)) kick(musicBus, when);
    if (bar.s.includes(s)) snare(musicBus, when);
    if (bar.h.includes(s)) hat(musicBus, when, s % 4 === 2 ? 0.035 : 0.02);
    if (bar.p && bar.p.includes(s)) noise(musicBus, when, 0.05, 0.02, 'highpass', 5200); // pandeiro
    const bm = bar.b[s];
    if (bm) tone(musicBus, when, { f0: mtof(bm), wave: 'triangle', dur: stepDur * 1.8, peak: 0.07 });
    const lm = bar.l[s];
    if (lm) {
      tone(musicBus, when, { f0: mtof(lm), wave: 'square', dur: stepDur * 1.5, peak: 0.045 });
      // delay de 2 taps: eco sutil que dá profundidade ao lead
      tone(musicBus, when + stepDur * 2, { f0: mtof(lm), wave: 'square', dur: stepDur, peak: 0.016 });
      tone(musicBus, when + stepDur * 4, { f0: mtof(lm), wave: 'square', dur: stepDur, peak: 0.007 });
    }
    if (bar.c && (s === 0 || s === 8)) {
      for (const m of bar.c[Math.floor(step / 16) % bar.c.length]) {
        tone(musicBus, when, { f0: mtof(m), wave: 'triangle', dur: stepDur * 3.5, peak: 0.022 });
      }
    }
  },
};
