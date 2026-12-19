// probe-edge (porta 8249): zoom 6x do player para ler a borda de 1px (PLAN-10 F6b)
import { serve, launch, trackErrors } from './verify/lib/probe-lib.mjs';

const PORT = 8249;
const server = await serve(process.cwd(), PORT);
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
const errors = trackErrors(page);
await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await page.waitForTimeout(600);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
await page.keyboard.press('Digit1');
await page.waitForTimeout(1200);
const box = await page.evaluate(() => {
  const r = document.querySelector('#game').getBoundingClientRect();
  const s = window.__mdr.state;
  return { x: r.x, y: r.y, w: r.width, h: r.height, px: s.player.x, py: s.player.y };
});
const k = box.w / 640;
const cx = box.x + (box.px - 24) * k;
const cy = box.y + (box.py - 24) * k;
const cw = Math.max(1, Math.min(72 * k, box.x + box.w - cx));
const chh = Math.max(1, Math.min(72 * k, box.y + box.h - cy));
await page.screenshot({ path: 'shots/edge.png', clip: { x: cx, y: cy, width: cw, height: chh } });
console.log('BOX', JSON.stringify(box));
console.log('ERRORS', errors.length ? JSON.stringify(errors.slice(0, 3)) : 'none');
await browser.close();
server.close();