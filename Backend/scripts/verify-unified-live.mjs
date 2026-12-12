// Read-only smoke on the promoted local service; no real account/content writes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const folder = path.resolve('../production/qa/evidence/unified-student-unity'),
  origin = 'http://localhost:3100';
const proof = JSON.parse(fs.readFileSync(path.join(folder, 'final-player-proof.json'), 'utf8'));
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
let files = 0;
for (const file of proof.buildHashes) {
  const prefix = 'Builds/UnifiedStudent20261126/',
    local = file.file.replace(prefix, '../Builds/Release');
  assert.equal(sha(fs.readFileSync(local)), file.sha256, 'Promoted file ' + local);
  files++;
  if (file.file.startsWith(prefix + 'WebGL/')) {
    const suffix = file.file.slice((prefix + 'WebGL/').length),
      response = await fetch(origin + '/game/' + suffix);
    assert.equal(response.status, 200, suffix);
    assert.equal(
      sha(Buffer.from(await response.arrayBuffer())),
      file.sha256,
      'Served WebGL ' + suffix,
    );
  }
}
for (const route of [
  '/',
  '/practice/',
  '/practice/knowledge-defense/',
  '/practice/monster-brawl/',
]) {
  const response = await fetch(origin + route, { redirect: 'manual' });
  assert.equal(response.status, 302, route);
  assert.ok(response.headers.get('location').startsWith('/game/'));
}
assert.equal((await fetch(origin + '/api/v1/auth/me')).status, 401);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
  'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } }),
    page = await context.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const ready = page.waitForResponse(
    (r) => r.url() === origin + '/api/v1/auth/me' && r.status() === 401,
    { timeout: 240000 },
  );
  await page.goto(origin + '/cms/#home');
  await page.waitForURL('**/game/?student=entry');
  await page.waitForFunction(() => typeof game !== 'undefined' && game, null, { timeout: 240000 });
  await ready;
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(folder, 'live-entry.png'), fullPage: true });
  const staff = await context.newPage();
  await staff.goto(origin + '/cms/#login/teacher');
  await staff.waitForTimeout(600);
  assert.ok(staff.url().includes('/cms/'));
  await staff.screenshot({ path: path.join(folder, 'live-teacher-portal.png'), fullPage: true });
  assert.deepEqual(errors, []);
  await context.close();
  fs.writeFileSync(
    path.join(folder, 'live-proof.json'),
    JSON.stringify(
      {
        passed: true,
        observedAt: new Date().toISOString(),
        files,
        servedWebGLHashesMatch: true,
        readOnly: true,
        legacyRedirects: true,
        teacherStaysWeb: true,
        errors,
      },
      null,
      2,
    ),
  );
  console.log('UNIFIED_LOCAL_LIVE_SMOKE_PASS verifiedFiles=' + files);
} finally {
  await browser.close();
}
