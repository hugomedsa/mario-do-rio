// probe-checkpoint: ativa cp0, morre por queda e confere respawn no checkpoint.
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

const PORT = Number(process.argv[2] || 8240);
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  fs.readFile(path.join(ROOT, u === '/' ? 'index.html' : u), (err, buf) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(u)] || 'application/octet-stream' });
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
await page.waitForTimeout(900);

const s0 = await page.evaluate(() => window.__mdr.state);
const dbg = await page.evaluate(async () => {
  const { Grid } = await import('./src/engine.js');
  const { LEVELS } = await import('./src/levels.js');
  const g = new Grid(LEVELS[0].map, LEVELS[0].theme);
  const out = [];
  for (const r of [0.35, 0.62, 0.85]) {
    const from = Math.floor(g.w * r);
    for (let tx = from; tx < Math.min(g.w, from + 30); tx++) {
      let placed = false;
      for (let ty = 3; ty < g.h - 1; ty++) {
        if (g.solid(tx, ty) && !g.solid(tx, ty - 1) && !g.solid(tx, ty - 2)) { out.push([tx, ty]); placed = true; break; }
      }
      if (placed) break;
    }
  }
  return { w: g.w, h: g.h, out };
});
console.log('DBG', JSON.stringify(dbg));
console.log('CPS', JSON.stringify(s0.cps), 'cp0', s0.cp, 'cw', s0.cw, 'gw', s0.gw, 'ct', s0.ct, 'cs', s0.cs, 'lives', s0.lives, 'scene', s0.scene);

// warpa logo antes do cp0 e anda até ativá-lo
await page.evaluate((x) => window.__mdr.warp(x - 26, 150), s0.cps[0]);
await page.waitForTimeout(200);
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(700);
await page.keyboard.up('ArrowRight');
const s1 = await page.evaluate(() => window.__mdr.state);
console.log('after walk cp =', s1.cp, 'cam =', s1.cam);

// screenshot do cp0 ativado (bandeira verde)
const box = await page.locator('canvas').boundingBox();
const sc = box.width / 640;
fs.mkdirSync(path.join(ROOT, 'shots'), { recursive: true });
await page.waitForTimeout(2600);
const flag = await page.evaluate(() => window.__mdr.flagPos());
const fsx = flag.x - s1.cam;
console.log('flag at screen', fsx, flag.y, 'sc', sc.toFixed(2));
if (fsx >= 0 && fsx < 600) {
  const cx = Math.max(box.x, box.x + (fsx - 30) * sc);
  const cy = Math.max(box.y, box.y + (flag.y - 40) * sc);
  await page.screenshot({ path: path.join(ROOT, 'shots', 'cp.png'), clip: { x: cx, y: cy, width: Math.max(1, Math.min(100 * sc, box.width - (cx - box.x))), height: Math.max(1, Math.min(64 * sc, box.height - (cy - box.y))) } });
}

// morte por queda
await page.evaluate((x) => window.__mdr.warp(x, 520), s0.cps[0]);
await page.waitForTimeout(2600);
const s2 = await page.evaluate(() => window.__mdr.state);
console.log('after death cp =', s2.cp, 'lives =', s2.lives, 'px =', s2.player.x, 'py =', s2.player.y, 'dead =', s2.player.dead);

console.log('ERRORS', errors.length ? errors.join(' | ') : 'none');
await browser.close();
server.close();