// probe-scale: integer-scaling + letterbox em 3 viewports (porta 8242)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.argv[2] || 8242);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.css': 'text/css' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const browser = await chromium.launch({ executablePath: process.env.MDR_EXE });
const errors = [];
const VIEWS = [[360, 640], [1024, 768], [1920, 1080]];
for (const [vw, vh] of VIEWS) {
  const page = await browser.newPage({ viewport: { width: vw, height: vh } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${vw}x${vh}: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`${vw}x${vh}: ${e.message}`));
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await page.waitForTimeout(600);
  const r = await page.evaluate(() => {
    const c = document.getElementById('game');
    return {
      w: c.width, h: c.height,
      sw: parseFloat(c.style.width), sh: parseFloat(c.style.height),
      overflow: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
  const intOk = r.w % 480 === 0 && r.h % 272 === 0;
  const cssOk = Math.abs(r.sw - r.w) < 0.5 && Math.abs(r.sh - r.h) < 0.5;
  console.log(`VIEW ${vw}x${vh} backing=${r.w}x${r.h} css=${r.sw}x${r.sh} int=${intOk} cssMatch=${cssOk} overflow=${r.overflow}`);
  await page.close();
}
console.log('ERRORS', errors.length ? errors.join(' | ') : 'none');
await browser.close();
server.close();
process.exit(0);
