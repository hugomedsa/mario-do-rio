// probe-stuck: screenshot do ponto onde o jogador emperra (diag PLAN-10 F2)
import { serve, launch, trackErrors } from './verify/lib/probe-lib.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const PORT = 8246;
const server = await serve(ROOT, PORT);
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = trackErrors(page);
await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await page.waitForFunction(() => !!window.__mdr);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
await page.evaluate(() => window.__mdr.warp(300, 300));
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(1500);
await page.keyboard.up('ArrowRight');
const s = await page.evaluate(() => window.__mdr.state);
console.log('STATE', JSON.stringify({ px: s.player.x, py: s.player.y, lv: s.lives }));
fs.mkdirSync(path.join(ROOT, 'shots'), { recursive: true });
await page.screenshot({ path: path.join(ROOT, 'shots', 'stuck.png') });
console.log('ERRORS', errors.length ? errors.join(' | ') : 'none');
await browser.close();
server.close();