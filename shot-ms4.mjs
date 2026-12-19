import { chromium } from '@playwright/test';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('http://127.0.0.1:8234/index.html');
await page.waitForTimeout(600);
await page.screenshot({ path: 'shots/ms4-title.png' });
await page.keyboard.press('Enter');
await page.waitForTimeout(1200);
await page.screenshot({ path: 'shots/ms4-level0.png' });
// joga um pouco
for (let i = 0; i < 4; i++) {
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('x');
  await page.waitForTimeout(400);
  await page.keyboard.up('x');
  await page.keyboard.press('Space');
  await page.waitForTimeout(400);
  await page.keyboard.up('ArrowRight');
}
await page.screenshot({ path: 'shots/ms4-level0-play.png' });
const info = await page.evaluate(() => {
  const c = document.querySelector('canvas');
  return { w: c?.width, h: c?.height };
});
console.log('canvas:', JSON.stringify(info), 'errors:', errors.length, JSON.stringify(errors.slice(0, 3)));
await browser.close();