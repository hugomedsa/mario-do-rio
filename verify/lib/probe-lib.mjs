// probe-lib: boilerplate compartilhado dos probes (servidor estático, launch, tracking de erros)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

export function serve(ROOT, PORT) {
  const server = http.createServer((req, res) => {
    const p = path.join(ROOT, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
    fs.readFile(p, (err, data) => {
      if (err) { res.writeHead(404); res.end(); return; }
      const ext = path.extname(p);
      res.writeHead(200, { 'Content-Type': ext === '.html' ? 'text/html' : ext === '.js' ? 'text/javascript' : 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise((r) => server.listen(PORT, '127.0.0.1', () => r(server)));
}

export async function launch() {
  return chromium.launch({
    executablePath: process.env.MDR_EXE,
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
  });
}

export function trackErrors(page) {
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}
