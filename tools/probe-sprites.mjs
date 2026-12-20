// Probe headless: carrega o jogo, anda/pula, coleta erros e screenshots.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] || 'http://127.0.0.1:8090';
const out = '.artifacts/qa/sprite-cutout';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: process.env.MDR_CH || undefined, args: ['--disable-gpu'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

await page.goto(base + '/index.html');
await page.waitForTimeout(1500);
const mode = await page.evaluate(() => (window.__mdr ? window.__mdr.mode3d() : 'no __mdr'));
const dom = await page.evaluate(() => {
  const c = document.getElementById('game');
  const r = c.getBoundingClientRect();
  return { cw: c.width, ch: c.height, rw: Math.round(r.width), rh: Math.round(r.height), dpr: devicePixelRatio, cssW: getComputedStyle(c).width };
});
console.log('dom:', JSON.stringify(dom));
const tr = await page.evaluate(() => {
  const c = document.getElementById('game');
  const x = c.getContext('2d');
  const t = x.getTransform ? x.getTransform() : null;
  return t ? { a: t.a, d: t.d, e: t.e, f: t.f } : 'no-getTransform';
});
console.log('ctm:', JSON.stringify(tr));
const px = await page.evaluate(() => {
  const c = document.getElementById('game');
  const x = c.getContext('2d');
  const pts = [[100,100],[600,100],[100,600],[600,600],[640,360],[300,300],[900,300],[300,650],[1200,650]];
  return pts.map(([a,b]) => { const d = x.getImageData(a,b,1,1).data; return [a,b,'#'+[d[0],d[1],d[2]].map(v=>v.toString(16).padStart(2,'0')).join('')]; });
});
console.log('bufpx:', JSON.stringify(px));
await page.evaluate(() => document.fonts.ready);
const grab = async (name) => {
  const url = await page.evaluate(() => document.getElementById('game').toDataURL('image/png'));
  const { writeFileSync } = await import('node:fs');
  writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
};
await grab('probe_title');
for (let i = 0; i < 10; i++) {
  const st = await page.evaluate(() => (window.__mdr ? window.__mdr.state.scene : 'no-hook'));
  if (st !== 'title' && st !== 'no-hook') break;
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
}
await page.waitForTimeout(1200);
await grab('probe_idle');
await page.waitForTimeout(2500);
await grab('probe_idleB');

// anda para a direita por 2s, pula
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(1200);
await page.keyboard.press('Space');
await page.waitForTimeout(600);
await grab('probe_run');
await page.keyboard.up('ArrowRight');
await page.waitForTimeout(800);
await grab('probe_after');

// warp até Cristo/Corcovado (pxWidth*0.35) para checar marco
const pxw = await page.evaluate(() => window.__mdr.pxWidth());
await page.evaluate((x) => window.__mdr.warp(x, 200), pxw * 0.35);
await page.waitForTimeout(1500);
await grab('probe_cristo');

const stFinal = await page.evaluate(() => window.__mdr.state.scene);
const pos = await page.evaluate(() => window.__mdr.playerPos());
const stats = await page.evaluate(() => window.__mdr.stats3d());
console.log(JSON.stringify({ mode, stFinal, pos, stats, errors }, null, 1));
await browser.close();
process.exit(errors.length ? 1 : 0);