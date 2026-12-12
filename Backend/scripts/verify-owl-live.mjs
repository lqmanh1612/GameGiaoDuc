import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const folder = path.resolve('../production/qa/evidence/owl-lesson-ui'),
  proof = JSON.parse(fs.readFileSync(path.join(folder, 'player-proof.json'), 'utf8')),
  origin = 'http://localhost:3100';
const files = proof.buildHashes.filter((f) => f.file.startsWith('Builds/OwlLesson20261124/WebGL/'));
for (const file of files) {
  const suffix = file.file.slice('Builds/OwlLesson20261124/WebGL/'.length),
    response = await fetch(origin + '/game/' + suffix);
  assert.equal(response.status, 200);
  if (suffix.endsWith('.wasm'))
    assert.ok(response.headers.get('content-type').includes('application/wasm'));
  const hash = createHash('sha256');
  for await (const chunk of response.body) hash.update(chunk);
  assert.equal(hash.digest('hex'), file.sha256, suffix);
}
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (/NullReferenceException|MissingReferenceException/.test(m.text())) errors.push(m.text());
  });
  const me = page.waitForResponse((r) => r.url().endsWith('/api/v1/auth/me'), { timeout: 180000 });
  await page.goto(origin + '/game/?ui=owl-20261124');
  await page.waitForFunction(() => typeof game !== 'undefined' && game, null, { timeout: 180000 });
  assert.equal((await me).status(), 401);
  await page.waitForTimeout(800);
  assert.deepEqual(errors, []);
  await page.screenshot({ path: path.join(folder, 'live-bootstrap-720.png'), fullPage: true });
  fs.writeFileSync(
    path.join(folder, 'live-smoke.json'),
    JSON.stringify(
      {
        passed: true,
        url: origin + '/game/',
        verifiedCoreFiles: files.length,
        viewport: '1280x720',
        bootstrap: true,
        freshBrowserLoginRequired: true,
        errors,
      },
      null,
      2,
    ),
  );
  console.log('OWL_LIVE_PLAYER_HASHES_AND_BOOTSTRAP_PASS');
} finally {
  await browser.close();
}
