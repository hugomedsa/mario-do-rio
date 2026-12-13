// Auditoria visual MVP1: title, combate fase1, fase2, boss fase3.
import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto('http://127.0.0.1:8234/index.html');
await page.waitForTimeout(500);
await page.screenshot({ path: 'shots/v5-a-title.png' });
await page.keyboard.press('Enter');
await page.waitForTimeout(300);

// fase 1: combate — andar até bola, atirar, capturar frame com inimigo+tiros+partículas
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(1400);
await page.keyboard.up('ArrowRight');
await page.keyboard.press('x');
await page.waitForTimeout(120);
await page.screenshot({ path: 'shots/v5-a-f1-combat.png' });

// fase 2
await page.keyboard.press('2');
await page.waitForTimeout(400);
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(1200);
await page.keyboard.up('ArrowRight');
await page.keyboard.press('Space');
await page.waitForTimeout(200);
await page.screenshot({ path: 'shots/v5-a-f2.png' });

// fase 3: correr até o boss (music vira 'boss')
await page.keyboard.press('3');
await page.waitForTimeout(400);
await page.keyboard.down('ShiftLeft');
await page.keyboard.down('ArrowRight');
let boss = false;
for (let i = 0; i < 40 && !boss; i++) {
  await page.waitForTimeout(500);
  boss = await page.evaluate(() => window.__mdr.state.music === 'boss');
}
await page.keyboard.up('ArrowRight');
await page.keyboard.up('ShiftLeft');
await page.waitForTimeout(300);
await page.screenshot({ path: 'shots/v5-a-f3-boss.png' });
console.log('BOSS-ON-SCREEN', boss);
await browser.close();
if (errors.length) { console.log('CONSOLE-ERRORS:', errors.join(' | ')); process.exit(1); }
console.log('AUDIT-OK');