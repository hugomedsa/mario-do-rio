// Screenshot do banner de intro (~0.8s após o start). Uso: node banner-shot.mjs [porta]
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  ({ chromium } = await import('playwright-core'));
}
const LAUNCH = process.env.MDR_EXE ? { executablePath: process.env.MDR_EXE } : {};
const PORT = Number(process.argv[2] || 8237);
const ROOT = fileURLToPath(new URL('.', import.meta.url));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  try {
    const path = join(ROOT, decodeURIComponent(req.url.split('?')[0]) === '/' ? 'index.html' : req.url.split('?')[0]);
    const body = await readFile(path);
    res.writeHead(200, { 'Content-Type': MIME[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('nope');
  }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
const errors = [];
const browser = await chromium.launch(LAUNCH);
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
await mkdir('shots', { recursive: true });
await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await page.waitForTimeout(800);
await page.keyboard.press('Enter');
await page.waitForTimeout(900);
await page.screenshot({ path: 'shots/banner.png' });
await browser.close();
server.close();
console.log('ERRORS', errors.length ? errors.join(' | ') : 'none');