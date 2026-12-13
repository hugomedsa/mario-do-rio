// Validação Fase 2: jogo carrega, joga 6s com atiros, zero erros de console.
import { chromium } from '@playwright/test';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto('http://127.0.0.1:8234/index.html');
await page.waitForTimeout(500);

// inicia o jogo
await page.keyboard.press('Enter');
await page.waitForTimeout(300);

// joga: anda, pula, atira
for (let i = 0; i < 6; i++) {
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('x');
  await page.waitForTimeout(500);
  await page.keyboard.up('x');
  await page.keyboard.press('Space');
  await page.waitForTimeout(500);
  await page.keyboard.up('ArrowRight');
}

const info = await page.evaluate(() => {
  const c = document.querySelector('canvas');
  return { canvas: !!c, w: c?.width, h: c?.height };
});
console.log('canvas:', JSON.stringify(info));
console.log('console errors:', errors.length, errors.slice(0, 5));
await page.screenshot({ path: 'fase2-verify.png' });
await browser.close();
if (errors.length > 0 || !info.canvas) process.exit(1);
console.log('BROWSER-OK');
