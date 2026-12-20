// probe-touch: pad de toque move/pula o jogador, pausa e sem overflow (standalone).
// Uso: node probe-touch.mjs http://127.0.0.1:8090
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://127.0.0.1:8090/index.html';
const browser = await chromium.launch({
  channel: process.env.MDR_CH || undefined,
  args: ['--disable-gpu'],
});
const context = await browser.newContext({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 420, height: 800 },
});
const page = await context.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url);
await page.waitForTimeout(2500);

const padVisible0 = await page.locator('#pad').isVisible();
const tap = async (a) => {
  await page.locator(`#pad button[data-a="${a}"]`).dispatchEvent('pointerdown');
  await page.waitForTimeout(80);
  await page.locator(`#pad button[data-a="${a}"]`).dispatchEvent('pointerup');
};

// sair do title com o botao OK do pad
await tap('start');
await page.waitForTimeout(600);
const sceneAfterStart = await page.evaluate(() => window.__mdr.state.scene);

const x0 = await page.evaluate(() => window.__mdr.state.player.x);
await page.locator('#pad button[data-a="right"]').dispatchEvent('pointerdown');
await page.waitForTimeout(500);
const x1 = await page.evaluate(() => window.__mdr.state.player.x);
await page.locator('#pad button[data-a="right"]').dispatchEvent('pointerup');
await page.waitForTimeout(200);

const y0 = await page.evaluate(() => window.__mdr.state.player.y);
await page.locator('#pad button[data-a="jump"]').dispatchEvent('pointerdown');
await page.waitForTimeout(250);
const y1 = await page.evaluate(() => window.__mdr.state.player.y);
await page.locator('#pad button[data-a="jump"]').dispatchEvent('pointerup');

const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
await tap('pause');
await page.waitForTimeout(200);
const scenePaused = await page.evaluate(() => window.__mdr.state.scene);
await tap('pause');
await page.waitForTimeout(200);
const sceneResumed = await page.evaluate(() => window.__mdr.state.scene);

console.log(`PAD ${padVisible0} START ${sceneAfterStart} PAUSE ${scenePaused} RESUME ${sceneResumed} RIGHT ${x0}->${x1} JUMP ${y0}->${y1} OVERFLOW ${overflow} ERRORS ${errors.length ? errors.join('|') : 'none'}`);
await context.close();
await browser.close();