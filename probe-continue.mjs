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
// PLAN-10 F2: queda fora do mundo é a morte determinística (andar trava em blocos à altura da cabeça)
let scene = 'playing';
let sawContinue = false;
let contSeen = -1;
for (let i = 0; i < 3; i++) {
  await page.evaluate(() => window.__mdr.warp(984, 520));
  await page.waitForTimeout(1600);
}
for (let i = 0; i < 12; i++) {
  scene = await page.evaluate(() => window.__mdr.state.scene);
  if (scene === 'continue' || scene === 'gameover') break;
  await page.waitForTimeout(500);
}
if (scene === 'continue') {
  sawContinue = true;
  contSeen = await page.evaluate(() => window.__mdr.state.cont);
  await page.screenshot({ path: path.join(ROOT, 'shots', 'continue.png') });
}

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
