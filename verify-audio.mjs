// FASE 5: valida áudio — trilha por estado (ctx real) e sinal renderizado
// (OfflineAudioContext): RMS > 0 e pico <= 1.0.
import { chromium } from 'playwright';

const browser = await chromium.launch();

// --- Página 1: AudioContext real; música segue o estado do jogo. ---
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('http://127.0.0.1:8234/index.html');
await page.waitForTimeout(400);
const musicTitle = await page.evaluate(() => window.__mdr.state.music);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
const musicF1 = await page.evaluate(() => window.__mdr.state.music);
await page.keyboard.press('2');
await page.waitForTimeout(300);
const musicF2 = await page.evaluate(() => window.__mdr.state.music);
await page.keyboard.press('3');
await page.waitForTimeout(300);
const musicF3 = await page.evaluate(() => window.__mdr.state.music);
// play('boss') síncrono: o scheduler liga antes do próximo frame re-avaliar.
const bossPlay = await page.evaluate(() => {
  window.__mdr.Music.play('boss');
  return window.__mdr.Music.current;
});
const muted = await page.evaluate(() => {
  window.__mdr.Sfx.setMuted(true);
  const m1 = window.__mdr.Sfx.muted;
  window.__mdr.Sfx.setMuted(false);
  return m1 && !window.__mdr.Sfx.muted;
});
await page.close();

// --- Página 2: AudioContext trocado por OfflineAudioContext; render e mede. ---
const page2 = await browser.newPage();
page2.on('pageerror', (e) => errors.push(String(e)));
await page2.addInitScript(() => {
  const OAC = window.OfflineAudioContext;
  window.AudioContext = class extends OAC {
    constructor() {
      super(2, 44100 * 3, 44100);
      this.resume = () => Promise.resolve();
      this.suspend = () => Promise.resolve();
      window.__off = this;
    }
  };
});
await page2.goto('http://127.0.0.1:8234/index.html');
await page2.waitForTimeout(300);
await page2.keyboard.press('Enter');
await page2.waitForTimeout(400);
const signal = await page2.evaluate(async () => {
  const off = window.__off;
  if (!off) return { err: 'sem contexto' };
  const buf = await off.startRendering();
  const d = buf.getChannelData(0);
  let peak = 0;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    const v = Math.abs(d[i]);
    if (v > peak) peak = v;
    sum += d[i] * d[i];
  }
  return { peak, rms: Math.sqrt(sum / d.length), secs: buf.duration };
});
await page2.close();
await browser.close();

console.log('MUSIC', JSON.stringify({ title: musicTitle, f1: musicF1, f2: musicF2, f3: musicF3, bossPlay, muted }));
console.log('SIGNAL', JSON.stringify(signal));
const musicOk = musicTitle === 'title' && musicF1 === 'fase1' && musicF2 === 'fase2'
  && musicF3 === 'fase3' && bossPlay === 'boss' && muted === true;
const signalOk = !signal.err && signal.rms > 0 && signal.peak > 0 && signal.peak <= 1.0;
if (errors.length) { console.log('CONSOLE-ERRORS:', errors.join(' | ')); process.exit(1); }
if (!musicOk || !signalOk) { console.log('AUDIO-FAIL'); process.exit(1); }
console.log('AUDIO-OK');