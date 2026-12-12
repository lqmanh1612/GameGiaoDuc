import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../design/prototypes/entry-login/', import.meta.url));
const files = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/style.css': 'style.css',
  '/app.js': 'app.js',
};
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};
http
  .createServer((req, res) => {
    const file = files[new URL(req.url, 'http://localhost:3120').pathname];
    if (req.method !== 'GET' || !file) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': mime[path.extname(file)],
      'Cache-Control': 'no-store',
      'Content-Security-Policy':
        "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self'; connect-src 'none'; form-action 'none'; frame-ancestors 'none'",
    });
    fs.createReadStream(path.join(root, file)).pipe(res);
  })
  .listen(3120, '127.0.0.1', () =>
    console.log('UI prototype http://localhost:3120/ (local only; no API)'),
  );
