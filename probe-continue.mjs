// Probe: tela CONTINUE com contador (retoma do último checkpoint).
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.argv[2] || 8245);
const EXE = process.env.MDR_EXE;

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

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await page.waitForFunction(() => !!window.__mdr);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
await page.evaluate(() => window.__mdr.warp(240, 200));

let scene = 'playing';
let sawContinue = false;
let contSeen = -1;
await page.keyboard.down('ArrowRight');
for (let i = 0; i < 40; i++) {
  await page.waitForTimeout(500);
  scene = await page.evaluate(() => window.__mdr.state.scene);
  if (scene === 'continue') {
    sawContinue = true;
    contSeen = await page.evaluate(() => window.__mdr.state.cont);
    await page.screenshot({ path: path.join(ROOT, 'shots', 'continue.png') });
    break;
  }
  if (scene === 'gameover') break;
}
await page.keyboard.up('ArrowRight');

if (sawContinue) {
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => window.__mdr.state);
  console.log(`CONTINUE ${contSeen}->${after.cont} scene=${after.scene} lives=${after.lives} px=${Math.round(after.player.x)}`);
  console.log(after.scene === 'playing' ? 'RESUME ok' : 'RESUME FAIL');
} else {
  console.log(`NO_CONTINUE scene=${scene} (mortes insuficientes)`);
}
console.log(`ERRORS ${errors.length ? errors.join(' | ') : 'none'}`);
await browser.close();
server.close();
