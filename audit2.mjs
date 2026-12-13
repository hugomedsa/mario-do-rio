// MVP1 completo: prova clear das 3 fases + win; screenshot do boss e do clear.
import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto('http://127.0.0.1:8234/index.html');
await page.waitForTimeout(500);
await page.keyboard.press('Enter');
await page.waitForTimeout(300);

async function clearFase(tag, shot) {
  const flag = await page.evaluate(() => window.__mdr.flagPos());
  if (!flag) { console.log(tag, 'SEM-BANDEIRA'); process.exit(1); }
  await page.evaluate((f) => window.__mdr.warp(f.x - 56, f.y - 40), flag);
  await page.waitForTimeout(200);
  await page.keyboard.down('ArrowRight');
  let st = '';
  for (let i = 0; i < 20 && st !== 'clear'; i++) {
    await page.waitForTimeout(150);
    st = await page.evaluate(() => window.__mdr.state.scene);
  }
  await page.keyboard.up('ArrowRight');
  if (shot) await page.screenshot({ path: `shots/v5-a-${shot}.png` });
  console.log(tag, st, JSON.stringify(flag));
  if (st !== 'clear') process.exit(1);
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
}

await clearFase('FASE1', 'clear1');
await clearFase('FASE2', 'clear2');

// fase 3: boss primeiro (warp perto do bicheiro), depois bandeira
const boss = await page.evaluate(() => window.__mdr.state.scene);
await page.evaluate(() => window.__mdr.warp(2260, 200));
await page.waitForTimeout(700);
const musicBoss = await page.evaluate(() => window.__mdr.state.music);
await page.screenshot({ path: 'shots/v5-a-f3-boss.png' });
console.log('FASE3-scene', boss, 'MUSIC-BOSS', musicBoss);
await clearFase('FASE3', 'clear3');

const fin = await page.evaluate(() => window.__mdr.state);
await page.screenshot({ path: 'shots/v5-a-win.png' });
console.log('FINAL', JSON.stringify({ scene: fin.scene, score: fin.score, lives: fin.lives }));
await browser.close();
if (errors.length) { console.log('CONSOLE-ERRORS:', errors.join(' | ')); process.exit(1); }
if (fin.scene !== 'win') { console.log('PLAYTHROUGH-FAIL'); process.exit(1); }
console.log('PLAYTHROUGH-OK');