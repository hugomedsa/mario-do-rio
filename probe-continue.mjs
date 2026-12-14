// Probe: tela CONTINUE com contador (retoma do último checkpoint).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launch, trackErrors } from './verify/lib/probe-lib.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.argv[2] || 8245);

const server = await serve(ROOT, PORT);
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
const errors = trackErrors(page);

await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await page.waitForFunction(() => !!window.__mdr);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
await page.evaluate(() => window.__mdr.warp(240, 200));

let scene = 'playing';
let sawContinue = false;
let contSeen = -1;
await page.keyboard.down('ArrowRight');
for (let i = 0; i < 40; i++) {
  await page.waitForTimeout(500);
  scene = await page.evaluate(() => window.__mdr.state.scene);
  if (scene === 'continue') {
    sawContinue = true;
    contSeen = await page.evaluate(() => window.__mdr.state.cont);
    await page.screenshot({ path: path.join(ROOT, 'shots', 'continue.png') });
    break;
  }
  if (scene === 'gameover') break;
}
await page.keyboard.up('ArrowRight');

if (sawContinue) {
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => window.__mdr.state);
  console.log(`CONTINUE ${contSeen}->${after.cont} scene=${after.scene} lives=${after.lives} px=${Math.round(after.player.x)}`);
  console.log(after.scene === 'playing' ? 'RESUME ok' : 'RESUME FAIL');
} else {
  console.log(`NO_CONTINUE scene=${scene} (mortes insuficientes)`);
}
console.log(`ERRORS ${errors.length ? errors.join(' | ') : 'none'}`);
await browser.close();
server.close();
