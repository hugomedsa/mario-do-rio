// screenshot por fase: node probe-shot.mjs <fase 1..3> <nome>
import { serve, launch, trackErrors } from './verify/lib/probe-lib.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const fase = Number(process.argv[2] || 1);
const nome = process.argv[3] || `fase${fase}`;
const PORT = 8247;

const server = await serve(ROOT, PORT);
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
const errors = trackErrors(page);
await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await page.waitForFunction(() => !!window.__mdr);
await page.keyboard.press('Enter');
await page.waitForTimeout(400);
await page.keyboard.press(`Digit${fase}`);
await page.waitForTimeout(3200); // banner some
await page.screenshot({ path: `shots/${nome}.png` });
console.log('SHOT', nome, 'scene', (await page.evaluate(() => window.__mdr.state.scene)));
console.log('ERRORS', errors.length ? errors.join(' | ') : 'none');
await browser.close();
server.close();