// Probe de audio: exercita Sfx.play de todos os ids + setAmbience por tema + transicoes,
// falhando em qualquer excecao.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  ({ chromium } = await import('playwright-core'));
}
const LAUNCH = process.env.MDR_EXE ? { executablePath: process.env.MDR_EXE } : {};
const PORT = 8236;
const ROOT = fileURLToPath(new URL('.', import.meta.url));
const server = createServer(async (req, res) => {
  try {
    const body = await readFile(join(ROOT, req.url === '/' ? 'index.html' : req.url.split('?')[0]));
    res.writeHead(200, { 'Content-Type': req.url.endsWith('.js') ? 'text/javascript' : 'text/html' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
const browser = await chromium.launch(LAUNCH);
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await page.waitForTimeout(600);
const out = await page.evaluate(async () => {
  const { Sfx, Music } = window.__mdr;
  const ids = ['jump', 'coin', 'stomp', 'shoot', 'hit', 'land', 'hurt', 'power', 'boss', 'explode', 'busa', 'clear', 'gameover', 'win', 'start'];
  const res = { missing: [], amb: [], music: [] };
  Sfx.init();
  for (const id of ids) {
    try {
      Sfx.play(id);
    } catch (e) {
      res.missing.push(id + ':' + e.message);
    }
  }
  for (const th of ['copacabana', 'morro', 'sambodromo', null]) {
    try {
      Sfx.setAmbience(th);
      res.amb.push(th + ':ok');
    } catch (e) {
      res.amb.push(th + ':FAIL ' + e.message);
    }
    await new Promise((r) => setTimeout(r, 120));
  }
  for (const m of ['title', 'fase1', 'fase2', 'fase3', 'boss']) {
    try {
      Music.play(m);
      res.music.push(m + ':' + Music.current);
    } catch (e) {
      res.music.push(m + ':FAIL ' + e.message);
    }
  }
  return res;
});
console.log(JSON.stringify(out));
console.log('ERRORS', errors.length ? errors.join(' | ') : 'none');
await browser.close();
server.close();