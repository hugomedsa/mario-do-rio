// Probe: confere se o JS servido é o novo e que pixels o canvas mostra.
import { chromium } from 'playwright';
const served = await (await fetch('http://127.0.0.1:8234/src/sprites.js')).text();
console.log('SERVED-MARKER-240s', served.includes('240 - s'));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto('http://127.0.0.1:8234/index.html');
await page.waitForTimeout(500);
await page.keyboard.press('Enter');
await page.waitForTimeout(600);
// game (x,y) -> canvas px: scale = canvas.width / 480
const probe = await page.evaluate(() => {
  const c = document.querySelector('canvas');
  const g = c.getContext('2d');
  const s = c.width / 480;
  const pick = (gx, gy) => {
    const d = g.getImageData(Math.round(gx * s), Math.round(gy * s), 1, 1).data;
    return [d[0], d[1], d[2]].join(',');
  };
  return {
    size: [c.width, c.height],
    sand: pick(150, 220),      // faixa de areia do feat (novo) vs céu (velho)
    sea: pick(300, 170),       // mar
    dome: pick(140, 120),      // corpo do morro 1
  };
});
console.log('PROBE', JSON.stringify(probe));
await browser.close();