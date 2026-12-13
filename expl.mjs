// Evidência visual das explosões + hitstop: anda atira; captura no frame da explosão.
import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto('http://127.0.0.1:8234/index.html');
await page.waitForTimeout(500);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);

console.log('ENEMIES-INICIO', JSON.stringify(await page.evaluate(() => window.__mdr.state.enemies)));

await page.keyboard.down('ArrowRight');
await page.waitForTimeout(2600);
await page.keyboard.up('ArrowRight');

let captured = false;
for (let i = 0; i < 14 && !captured; i++) {
  await page.keyboard.press('x');
  for (let j = 0; j < 6; j++) {
    await page.waitForTimeout(60);
    const s = await page.evaluate(() => window.__mdr.state);
    if (s.explosions > 0) {
      await page.screenshot({ path: 'shots/v4-expl-hit.png' });
      console.log('EXPLOSAO-FRAME', JSON.stringify(s));
      captured = true;
      break;
    }
    if (j === 5) console.log('tick', i, JSON.stringify({ px: s.player && s.player.x, en: s.enemies, bl: s.bullets, hs: s.hitstop }));
  }
}
await browser.close();
if (errors.length) { console.log('CONSOLE-ERRORS:', errors.join(' | ')); process.exit(1); }
console.log(captured ? 'BROWSER-OK' : 'SEM-EXPLOSAO');