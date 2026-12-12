import { build } from 'esbuild';
import fs from 'node:fs';
fs.mkdirSync('dist', { recursive: true });
await build({
  entryPoints: ['src.tsx'],
  bundle: true,
  minify: true,
  sourcemap: true,
  outfile: 'dist/app.js',
  jsx: 'automatic',
  target: ['es2022'],
});
fs.writeFileSync(
  'dist/index.html',
  '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hành trình tri thức CMS</title><link rel="stylesheet" href="/cms/app.css"></head><body><div id="root"></div><script type="module" src="/cms/app.js"></script></body></html>',
);

fs.copyFileSync('entry-owl.svg', 'dist/entry-owl.svg');
