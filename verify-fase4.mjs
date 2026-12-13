// Verificação FASE 4 (imagem): erros de console + screenshots por estado.
import { chromium } from 'playwright';

const errors = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto('http://127.0.0.1:8234/index.html');
await page.waitForTimeout(600);
await page.screenshot({ path: 'shots/v4-title.png' });

await page.keyboard.press('Enter');
await page.waitForTimeout(400);

// andar (ciclo de walk)
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(900);
await page.screenshot({ path: 'shots/v4-walk.png' });

// tiro para frente + muzzle flash
await page.keyboard.press('x');
await page.waitForTimeout(120);
await page.screenshot({ path: 'shots/v4-shoot.png' });

// pulo + pose de queda
await page.keyboard.press('Space');
await page.waitForTimeout(150);
await page.screenshot({ path: 'shots/v4-jump.png' });
await page.keyboard.up('ArrowRight');

// mira pra cima
await page.keyboard.down('ArrowUp');
await page.keyboard.press('x');
await page.waitForTimeout(100);
await page.screenshot({ path: 'shots/v4-aimup.png' });
await page.keyboard.up('ArrowUp');

// fase 2 (morro) via atalho
await page.keyboard.press('2');
await page.waitForTimeout(500);
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(800);
await page.keyboard.up('ArrowRight');
await page.screenshot({ path: 'shots/v4-fase2.png' });

// fase 3 (sambódromo + boss) via atalho
await page.keyboard.press('3');
await page.waitForTimeout(500);
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(2500);
await page.keyboard.up('ArrowRight');
await page.screenshot({ path: 'shots/v4-fase3.png' });

// FPS: conta rAF em 2s
const fps = await page.evaluate(() => new Promise((res) => {
  let n = 0;
  const t0 = performance.now();
  const loop = () => {
    n++;
    if (performance.now() - t0 < 2000) requestAnimationFrame(loop);
    else res(Math.round(n / 2));
  };
  requestAnimationFrame(loop);
}));

await browser.close();
console.log('FPS~', fps);
if (errors.length) {
  console.log('CONSOLE-ERRORS:', errors.join(' | '));
  process.exit(1);
}
console.log('BROWSER-OK');