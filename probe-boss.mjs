// probe-boss: warpa até o bicheiro da fase 3 e fotografa o cartão de intro.
// Uso: node probe-boss.mjs [porta]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  ({ chromium } = await import('playwright-core'));
}

const PORT = Number(process.argv[2] || 8238);
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (err, buf) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    res.end(buf);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const LAUNCH = process.env.MDR_EXE ? { executablePath: process.env.MDR_EXE } : {};
const browser = await chromium.launch(LAUNCH);
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await page.waitForTimeout(800);
await page.keyboard.press('Enter');
await page.waitForTimeout(600);
await page.keyboard.press('3');
await page.waitForTimeout(600);
const boss = await page.evaluate(() => {
  const e = window.__mdr.state.enemies.find((e) => e.t === 'bicheiro');
  return e ? { x: e.x, y: e.y } : null;
});
if (!boss) { console.log('NO BOSS'); } else {
  await page.evaluate(({ x, y }) => window.__mdr.warp(x - 60, y - 24), boss);
  await page.waitForTimeout(2600);
  console.log('STATE', JSON.stringify(await page.evaluate(() => ({ bc: window.__mdr.state.bossCard, bs: window.__mdr.state.bossSeen, px: window.__mdr.state.player.x }))));
}
fs.mkdirSync(path.join(ROOT, 'shots'), { recursive: true });
await page.screenshot({ path: path.join(ROOT, 'shots', 'bosscard.png') });
console.log('ERRORS', errors.length ? errors.join(' | ') : 'none');
await browser.close();
server.close();