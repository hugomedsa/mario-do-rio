// Verificação visual/ runtime: serve o repo, joga as 3 fases via hooks __mdr,
// tira screenshot por fase + title e falha se houver console error / pageerror.
// Uso: node verify-visual.mjs [porta]
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { serve, launch, trackErrors } from './verify/lib/probe-lib.mjs';

const PORT = Number(process.argv[2] || 8234);
const ROOT = fileURLToPath(new URL('.', import.meta.url));

const server = await serve(ROOT, PORT);
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = trackErrors(page);

await mkdir('shots', { recursive: true });
await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await page.waitForTimeout(1200);
await page.screenshot({ path: 'shots/title.png' });

// start
await page.keyboard.press('Enter');
await page.waitForTimeout(2500);
await page.screenshot({ path: 'shots/fase1.png' });

async function clearLevel(name) {
  const flag = await page.evaluate(() => window.__mdr.flagPos());
  if (!flag) { errors.push('flagPos null'); return; }
  // warp em cima da bandeira: dispara o clear sem andar por cima de inimigos
  for (let i = 0; i < 20; i++) {
    const st = await page.evaluate(() => window.__mdr.state.scene);
    if (st !== 'playing') break;
    await page.evaluate(([x, y]) => window.__mdr.warp(x - 4, y - 24), [flag.x, flag.y]);
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(600);
  await page.screenshot({ path: `shots/${name}-clear.png` });
  // avança transição (clear -> proxima fase)
  await page.keyboard.press('Enter');
  await page.waitForTimeout(2500);
}

await clearLevel('fase1');
await page.screenshot({ path: 'shots/fase2.png' });
await clearLevel('fase2');
await page.screenshot({ path: 'shots/fase3.png' });
await clearLevel('fase3');
await page.screenshot({ path: 'shots/fim.png' });

const st = await page.evaluate(() => window.__mdr.state);
console.log('STATE', JSON.stringify(st));
console.log('ERRORS', errors.length ? errors.join(' | ') : 'none');
await browser.close();
server.close();
process.exit(errors.length ? 1 : 0);