// Verificação FASE 1 EM 3D: modo 3D ativo na fase 1, 2D nas demais,
// 0 erros de console, FPS > 50. Screenshots em shots/.
import { chromium } from 'playwright';

const errors = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto('http://127.0.0.1:8235/index.html');
await page.waitForTimeout(600);

await page.keyboard.press('Enter');
await page.waitForTimeout(500);

const mode1 = await page.evaluate(() => window.__mdr.mode3d());
console.log('fase1 mode3d =', mode1);

// coleta moedas (row 11, tx 4-6) + bump no '?' (tx 21, ty 13) desde o spawn:
// roda os dois hooks grid.set + scene3d.setTile
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(500);
await page.keyboard.down('Space'); // segurar = pulo cheio (tap vira hop)
await page.waitForTimeout(300);
await page.keyboard.up('Space');
await page.waitForTimeout(400);
await page.keyboard.up('ArrowRight');

// bump determinístico: warp embaixo do bloco '?' (tx 21, ty 13) e pula
await page.evaluate(() => window.__mdr.warp(327, 434));
await page.waitForTimeout(100);
await page.keyboard.down('Space');
await page.waitForTimeout(300);
await page.keyboard.up('Space');
await page.waitForTimeout(500);

// coleta determinística: warp sob as moedas (tx 5-6, row 24) e pula
await page.evaluate(() => window.__mdr.warp(88, 434));
await page.waitForTimeout(100);
await page.keyboard.down('Space');
await page.waitForTimeout(350);
await page.keyboard.up('Space');
await page.waitForTimeout(400);

const tiles = await page.evaluate(() => [21, 4, 5, 6].map((tx) => window.__mdr.tileAt(tx, tx === 21 ? 26 : 24)));
console.log('tiles =', tiles.join(','), '(esperado X e ao menos uma moeda .)');

// andar + atirar + pular na fase 3D (screenshot)
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(600);
await page.keyboard.press('x');
await page.waitForTimeout(150);
await page.keyboard.down('Space');
await page.waitForTimeout(250);
await page.screenshot({ path: 'shots/v3d-fase1.png' });
await page.keyboard.up('Space');
await page.keyboard.up('ArrowRight');

// fase 2 via atalho: deve voltar ao 2D
await page.keyboard.press('2');
await page.waitForTimeout(500);
const mode2 = await page.evaluate(() => window.__mdr.mode3d());
console.log('fase2 mode3d =', mode2);
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(800);
await page.keyboard.up('ArrowRight');
await page.screenshot({ path: 'shots/v3d-fase2.png' });

// volta pra fase 1 (tecla 1): rebuild 3D após dispose
await page.keyboard.press('1');
await page.waitForTimeout(500);
const mode1b = await page.evaluate(() => window.__mdr.mode3d());
console.log('fase1-rebuild mode3d =', mode1b);
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(800);
await page.keyboard.up('ArrowRight');
await page.screenshot({ path: 'shots/v3d-fase1b.png' });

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
console.log('FPS~', fps);

await browser.close();

const ok = mode1 === true && mode2 === false && mode1b === true && fps > 50
  && tiles[0] === 'X' && tiles.slice(1).some((t) => t === '.') && errors.length === 0;
if (errors.length) console.log('CONSOLE-ERRORS:', errors.join(' | '));
if (!ok) {
  console.log('FAIL', { mode1, mode2, mode1b, fps, errors: errors.length });
  process.exit(1);
}
console.log('FASE1-3D-OK');