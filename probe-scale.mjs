// probe-scale: integer-scaling + letterbox em 3 viewports (porta 8242)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launch } from './verify/lib/probe-lib.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.argv[2] || 8242);

const server = await serve(ROOT, PORT);
const browser = await launch();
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
  const intOk = r.w % 640 === 0 && r.h % 480 === 0;
  const cssOk = Math.abs(r.sw - r.w) < 0.5 && Math.abs(r.sh - r.h) < 0.5;
  console.log(`VIEW ${vw}x${vh} backing=${r.w}x${r.h} css=${r.sw}x${r.sh} int=${intOk} cssMatch=${cssOk} overflow=${r.overflow}`);
  await page.close();
}
console.log('ERRORS', errors.length ? errors.join(' | ') : 'none');
await browser.close();
server.close();
process.exit(0);
