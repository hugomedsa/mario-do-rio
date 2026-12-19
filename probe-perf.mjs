// Probe de performance: mede fps medio via rAF em fase 1 e fase 3 (720p).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  ({ chromium } = await import('playwright-core'));
}
const LAUNCH = process.env.MDR_EXE ? { executablePath: process.env.MDR_EXE } : {};

const PORT = 8235;
const ROOT = fileURLToPath(new URL('.', import.meta.url));
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };
const server = createServer(async (req, res) => {
  try {
    const body = await readFile(join(ROOT, req.url === '/' ? 'index.html' : req.url.split('?')[0]));
    res.writeHead(200, { 'Content-Type': MIME[extname(req.url)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const browser = await chromium.launch(LAUNCH);
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await page.waitForTimeout(800);

const fps = () =>
  page.evaluate(
    () =>
      new Promise((res) => {
        const t0 = performance.now();
        let n = 0;
        const tick = () => {
          n++;
          if (performance.now() - t0 < 2000) requestAnimationFrame(tick);
          else res(Math.round((n * 1000) / (performance.now() - t0)));
        };
        requestAnimationFrame(tick);
      })
  );

await page.keyboard.press('Enter');
await page.waitForTimeout(1500);
console.log('FPS fase1', await fps());

async function clearToNext() {
  const flag = await page.evaluate(() => window.__mdr.flagPos());
  for (let i = 0; i < 20; i++) {
    const st = await page.evaluate(() => window.__mdr.state.scene);
    if (st !== 'playing') break;
    await page.evaluate(([x, y]) => window.__mdr.warp(x - 4, y - 24), [flag.x, flag.y]);
    await page.waitForTimeout(300);
  }
  await page.keyboard.press('Enter');
  await page.waitForTimeout(2000);
}
await clearToNext();
await clearToNext();
console.log('scene', await page.evaluate(() => window.__mdr.state.scene));
console.log('FPS fase3', await fps());
console.log('ERRORS', errors.length ? errors.join(' | ') : 'none');
await browser.close();
server.close();