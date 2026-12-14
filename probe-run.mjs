// probe-run: segura direção e fotografa o afterimage da corrida.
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

const PORT = Number(process.argv[2] || 8239);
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
await page.waitForTimeout(600);
await page.keyboard.down('Shift');
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(1200);
fs.mkdirSync(path.join(ROOT, 'shots'), { recursive: true });
const st = await page.evaluate(() => window.__mdr.state);
const box = await page.locator('canvas').boundingBox();
const sc = box.width / 480;
// camera segue o jogador: clip em coords de tela (px - cam), nao mundo
const px = Math.min(Math.max(box.x + (st.player.x - st.cam) * sc - 130, box.x), box.x + box.width - 300);
const py = Math.min(Math.max(box.y + st.player.y * sc - 90, box.y), box.y + box.height - 180);
await page.screenshot({ path: path.join(ROOT, 'shots', 'run.png'), clip: { x: px, y: py, width: 300, height: 180 } });
await page.keyboard.up('ArrowRight');
await page.keyboard.up('Shift');
console.log('ERRORS', errors.length ? errors.join(' | ') : 'none');
await browser.close();
server.close();