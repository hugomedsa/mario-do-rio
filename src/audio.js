// Áudio via WebAudio: SFX sintetizados + sequenciador de música com lookahead.
// master -> compressor -> destination; buses sfxBus/musicBus. Picos <= 0.08.
// Nada de arquivos nem rede; nós desconectados ao terminar.

let ctx = null;
let _muted = false;
let master = null, sfxBus = null, musicBus = null;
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

function tone(bus, when, seg) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t1 = when + seg.dur;
  osc.type = seg.wave;
  osc.frequency.setValueAtTime(seg.f0, when);
  if (seg.f1) osc.frequency.linearRampToValueAtTime(seg.f1, t1);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(seg.peak, when + Math.min(0.01, seg.dur * 0.3));
  gain.gain.exponentialRampToValueAtTime(0.0001, t1);
  osc.connect(gain).connect(bus);
  osc.start(when);
  osc.stop(t1 + 0.02);
  osc.onended = () => {
    try { osc.disconnect(); gain.disconnect(); } catch { /* já desconectado */ }
  };
}

function noise(bus, when, dur, peak, filterType, freq) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const flt = ctx.createBiquadFilter();
  flt.type = filterType;
  flt.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(peak, when + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  src.connect(flt).connect(gain).connect(bus);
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
const SOUNDS = {
  jump:     [{ f0: 300, f1: 720, wave: 'square',   dur: 0.12, peak: 0.07, t: 0 }],
  coin:     [{ f0: 988, wave: 'square', dur: 0.07, peak: 0.07, t: 0 },
             { f0: 1319, wave: 'square', dur: 0.12, peak: 0.07, t: 0.07 }],
  stomp:    [{ f0: 420, f1: 110, wave: 'square',   dur: 0.10, peak: 0.08, t: 0 }],
  shoot:    [{ f0: 920, f1: 240, wave: 'square',   dur: 0.07, peak: 0.06, t: 0 }],
  hit:      [{ f0: 240, f1: 90,  wave: 'square',   dur: 0.06, peak: 0.06, t: 0 }],
  land:     [{ f0: 140, f1: 60,  wave: 'triangle', dur: 0.05, peak: 0.05, t: 0 }],
  hurt:     [{ f0: 320, f1: 70,  wave: 'sawtooth', dur: 0.22, peak: 0.07, t: 0 }],
  power:    [{ f0: 523, wave: 'triangle', dur: 0.06, peak: 0.07, t: 0 },
             { f0: 659, wave: 'triangle', dur: 0.06, peak: 0.07, t: 0.06 },
             { f0: 784, wave: 'triangle', dur: 0.06, peak: 0.07, t: 0.12 },
             { f0: 1047, wave: 'triangle', dur: 0.14, peak: 0.07, t: 0.18 }],
  boss:     [{ f0: 110, f1: 55, wave: 'square',    dur: 0.25, peak: 0.08, t: 0 }],
  explode:  [{ f0: 180, f1: 40, wave: 'sawtooth',  dur: 0.32, peak: 0.08, t: 0 },
             { f0: 90,  f1: 30, wave: 'square',    dur: 0.34, peak: 0.08, t: 0.05 }],
  busa:     [{ f0: 392, wave: 'square', dur: 0.18, peak: 0.08, t: 0 },
             { f0: 494, wave: 'square', dur: 0.22, peak: 0.08, t: 0.18 }],
  clear:    [{ f0: 659, wave: 'square', dur: 0.08, peak: 0.06, t: 0 },
             { f0: 784, wave: 'square', dur: 0.08, peak: 0.06, t: 0.08 },
             { f0: 988, wave: 'square', dur: 0.08, peak: 0.06, t: 0.16 },
             { f0: 1319, wave: 'square', dur: 0.2, peak: 0.06, t: 0.24 }],
  gameover: [{ f0: 392, wave: 'triangle', dur: 0.14, peak: 0.07, t: 0 },
             { f0: 330, wave: 'triangle', dur: 0.14, peak: 0.07, t: 0.14 },
             { f0: 262, f1: 196, wave: 'triangle', dur: 0.3, peak: 0.07, t: 0.28 }],
  win:      [{ f0: 523, wave: 'square', dur: 0.09, peak: 0.06, t: 0 },
             { f0: 659, wave: 'square', dur: 0.09, peak: 0.06, t: 0.09 },
             { f0: 784, wave: 'square', dur: 0.09, peak: 0.06, t: 0.18 },
             { f0: 1047, wave: 'square', dur: 0.25, peak: 0.06, t: 0.27 }],
  start:    [{ f0: 440, f1: 880, wave: 'square',   dur: 0.15, peak: 0.07, t: 0 }],
};

export const Sfx = {
  init() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  },
  play(name) {
    try {
      if (_muted || !ctx || ctx.state === 'closed') return;
      const segs = SOUNDS[name];
      if (!segs) return;
      let when = ctx.currentTime + 0.01;
      for (const seg of segs) tone(sfxBus, when + (seg.t || 0), seg);
    } catch { /* áudio nunca derruba o jogo */ }
  },
  setMuted(bool) {
    _muted = !!bool;
    try { if (master) master.gain.value = _muted ? 0 : 0.9; } catch { /* ok */ }
  },
  get muted() { return _muted; },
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
    ],
  },
  // Boss: bicheiro — quatro forte, baixo cromático, lead menor tenso.
  boss: {
    bpm: 150,
    bars: [
      { k: S(QU), s: S([4, 12]), h: S(Array.from({ length: 16 }, (_, i) => i)), b: P(EIG.map((i) => [i, 33])), l: P([[0, 69], [3, 69], [6, 72], [8, 71], [11, 69]]), c: CH_M },
      { k: S(QU), s: S([4, 12]), h: S(Array.from({ length: 16 }, (_, i) => i)), b: P(EIG.map((i) => [i, 32])), l: P([[0, 68], [3, 68], [6, 71], [8, 69], [11, 68]]), c: CH_M },
      { k: S(QU), s: S([4, 12]), h: S(Array.from({ length: 16 }, (_, i) => i)), b: P(EIG.map((i) => [i, 33])), l: P([[0, 72], [4, 75], [8, 72], [12, 68]]), c: CH_M },
      { k: S([0, 4, 8, 12, 14]), s: S([4, 12, 15]), h: S(Array.from({ length: 16 }, (_, i) => i)), b: P(EIG.map((i) => [i, 31])), l: P([[0, 69], [8, 67], [12, 64]]), c: CH_M },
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
    const bm = bar.b[s];
    if (bm) tone(musicBus, when, { f0: mtof(bm), wave: 'triangle', dur: stepDur * 1.8, peak: 0.07 });
    const lm = bar.l[s];
    if (lm) tone(musicBus, when, { f0: mtof(lm), wave: 'square', dur: stepDur * 1.5, peak: 0.045 });
    if (bar.c && s === 0) {
      for (const m of bar.c[Math.floor(step / 16) % bar.c.length]) {
        tone(musicBus, when, { f0: mtof(m), wave: 'triangle', dur: stepDur * 6, peak: 0.03 });
      }
    }
  },
};
