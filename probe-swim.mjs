// probe-swim: conta pixels de pele dos banhistas na faixa y=183..190 (fase 1)
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.argv[2] || 8243);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
  fs.readFile(p, (err, buf) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    res.end(buf);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const browser = await chromium.launch({ executablePath: process.env.MDR_EXE });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
page.on('pageerror', (e) => errs.push(String(e)));
await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await page.keyboard.press('Enter');
if (process.argv[3] === '2') await page.keyboard.press('2');
await page.waitForTimeout(2600);

const counts = [];
for (let i = 0; i < 14; i++) {
  counts.push(await page.evaluate(() => {
    const cv = document.querySelector('canvas');
    const ctx = cv.getContext('2d');
    const k = cv.width / 480;
    const img = ctx.getImageData(0, Math.round(160 * k), cv.width, Math.round(32 * k)).data;
    let n = 0;
    let d = 0;
    for (let i = 0; i < img.length; i += 4) {
      const r = img[i], g = img[i + 1], b = img[i + 2];
      if (r > 240 && g > 190 && g < 235 && b < 110) n++;
      if (r > 100 && r < 150 && g > 120 && b > 140 && b >= g && g >= r) d++;
    }
    return [n, d];
  }));
  await page.waitForTimeout(700);
}
console.log('SKIN', counts.map((c) => c[0]).join(','));
console.log('DOLPHIN', counts.map((c) => c[1]).join(','));
console.log('ERRORS', errs.length ? errs.join(' | ') : 'none');
await browser.close();
server.close();
