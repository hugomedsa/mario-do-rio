// probe-zoom: faixa horizontal do mundo (mar + areia) em zoom, para ler detalhes de fundo
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.argv[2] || 8241);
const Y0 = Number(process.argv[3] || 150); // topo da faixa em coordenadas de mundo
const Y1 = Number(process.argv[4] || 216); // base da faixa
const FASE = process.argv[5] || '1';
const SHOTS = Number(process.argv[6] || 1);
const GAP = Number(process.argv[7] || 1100);
const FLASH = process.argv[8] === '1';
const DOLPHIN = process.argv[8] === '2';

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    const ext = path.extname(p);
    res.writeHead(200, { 'Content-Type': ext === '.html' ? 'text/html' : ext === '.js' ? 'text/javascript' : 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const browser = await chromium.launch({
  executablePath: process.env.MDR_EXE,
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await page.waitForTimeout(600);
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
await page.keyboard.press(FASE);
await page.waitForTimeout(2600); // banner de intro fora do ar

const box = await page.locator('canvas').boundingBox();
const sc = box.width / 480;
fs.mkdirSync(path.join(ROOT, 'shots'), { recursive: true });
if (FLASH) {
  // espera o quadro do relâmpago (luminância do céu salta) e fotografa na hora
  const lum = await page.evaluate(() => new Promise((res) => {
    const c = document.querySelector('canvas');
    const x = c.getContext('2d');
    const t0 = Date.now();
    const tick = () => {
      try {
        const d = x.getImageData(Math.floor(c.width * 0.42), Math.floor(c.height * 0.15), Math.floor(c.width * 0.16), Math.floor(c.height * 0.15)).data;
        let s = 0;
        for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2];
        const l = s / (d.length / 4);
        if (l > 300 || Date.now() - t0 > 30000) { res(Math.round(l)); return; }
      } catch { res(-1); return; }
      requestAnimationFrame(tick);
    };
    tick();
  }));
  console.log('FLASHLUM', lum);
  await page.screenshot({ path: path.join(ROOT, 'shots', 'zoom.png'), clip: { x: box.x, y: box.y + Y0 * sc, width: box.width, height: (Y1 - Y0) * sc } });
  console.log('ERRORS', errors.length ? errors.join(' | ') : 'none');
  await browser.close();
  server.close();
  process.exit(0);
}
if (DOLPHIN) {
  // espera o quadro em que o golfinho (#7a8ca0 exato) aparece na faixa e fotografa
  const hit = await page.evaluate(() => new Promise((res) => {
    const c = document.querySelector('canvas');
    const x = c.getContext('2d');
    const k = c.width / 480;
    const t0 = Date.now();
    const tick = () => {
      try {
        const d = x.getImageData(0, Math.round(160 * k), c.width, Math.round(32 * k)).data;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (Math.abs(d[i] - 122) <= 4 && Math.abs(d[i + 1] - 140) <= 4 && Math.abs(d[i + 2] - 160) <= 4) n++;
        }
        if (n > 20 || Date.now() - t0 > 20000) { res(n); return; }
      } catch { res(-1); return; }
      requestAnimationFrame(tick);
    };
    tick();
  }));
  console.log('DOLPHINPX', hit);
  await page.screenshot({ path: path.join(ROOT, 'shots', 'zoom.png'), clip: { x: box.x, y: box.y + Y0 * sc, width: box.width, height: (Y1 - Y0) * sc } });
  console.log('ERRORS', errors.length ? errors.join(' | ') : 'none');
  await browser.close();
  server.close();
  process.exit(0);
}
for (let k = 0; k < SHOTS; k++) {
  const lum = await page.evaluate(() => {
    try {
      const c = document.querySelector('canvas');
      const x = c.getContext('2d');
      const d = x.getImageData(Math.floor(c.width * 0.42), Math.floor(c.height * 0.15), Math.floor(c.width * 0.16), Math.floor(c.height * 0.15)).data;
      let s = 0;
      for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2];
      return Math.round(s / (d.length / 4));
    } catch { return -1; }
  });
  console.log('LUM', k + 1, lum);
  await page.screenshot({
    path: path.join(ROOT, 'shots', SHOTS > 1 ? `zoom${k + 1}.png` : 'zoom.png'),
    clip: { x: box.x, y: box.y + Y0 * sc, width: box.width, height: (Y1 - Y0) * sc },
  });
  if (k + 1 < SHOTS) await page.waitForTimeout(GAP);
}
console.log('ERRORS', errors.length ? errors.join(' | ') : 'none');
await browser.close();
server.close();