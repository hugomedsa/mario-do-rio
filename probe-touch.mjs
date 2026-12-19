// probe-touch: pad de toque move/pula o jogador e não causa overflow (PLAN-9).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launch, trackErrors } from './verify/lib/probe-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const PORT = 8244;
const server = await serve(ROOT, PORT);
const browser = await launch();
const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 420, height: 800 } });
const page = await context.newPage();
const errors = trackErrors(page);
await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await page.keyboard.press('Enter');
await page.waitForTimeout(600);

const padVisible = await page.locator('#pad').isVisible();
const x0 = await page.evaluate(() => window.__mdr.state.player.x);
await page.locator('#pad button[data-a="left"]').dispatchEvent('pointerdown');
await page.waitForTimeout(400);
const x1 = await page.evaluate(() => window.__mdr.state.player.x);
await page.locator('#pad button[data-a="left"]').dispatchEvent('pointerup');
await page.waitForTimeout(200);

const y0 = await page.evaluate(() => window.__mdr.state.player.y);
await page.locator('#pad button[data-a="jump"]').dispatchEvent('pointerdown');
await page.waitForTimeout(250);
const y1 = await page.evaluate(() => window.__mdr.state.player.y);
await page.locator('#pad button[data-a="jump"]').dispatchEvent('pointerup');

const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
await page.screenshot({ path: 'shots/touch.png' });
console.log(`PAD ${padVisible} LEFT ${x0}->${x1} JUMP ${y0}->${y1} OVERFLOW ${overflow} ERRORS ${errors.length ? errors.join('|') : 'none'}`);
await context.close();
await browser.close();
server.close();