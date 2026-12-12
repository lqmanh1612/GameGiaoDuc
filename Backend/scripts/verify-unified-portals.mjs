import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const f = JSON.parse(fs.readFileSync('.runtime/unified-student-fixture.json', 'utf8'));
assert.match(f.database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true }),
  origin = 'http://localhost:3101',
  folder = path.resolve('../production/qa/evidence/unified-student-unity'),
  checks = [];
try {
  for (const role of ['teacher', 'admin']) {
    const ctx = await browser.newContext(),
      page = await ctx.newPage();
    try {
      await page.goto(origin + '/cms/#login/' + role);
      await page.getByLabel('Tên đăng nhập', { exact: true }).fill(f[role].username);
      await page.getByLabel('Mật khẩu', { exact: true }).fill(f[role].password);
      const authenticated = page.waitForResponse(
          (r) => r.url().endsWith('/auth/login') && r.request().method() === 'POST',
        ),
        content = page.waitForResponse(
          (r) => r.url().endsWith('/cms/content') && r.status() === 200,
        );
      await page.locator('#cms-login .entry-submit').click();
      assert.equal((await authenticated).status(), 200);
      await content;
      await page.waitForTimeout(500);
      assert.ok(page.url().includes('/cms/'));
      await page.screenshot({ path: path.join(folder, 'cms-' + role + '.png'), fullPage: true });
      await page.goto(origin + '/cms/#login/' + (role === 'teacher' ? 'admin' : 'teacher'));
      await page.getByRole('alert').waitFor();
      assert.ok(page.url().includes('/cms/'));
      assert.equal(
        (await ctx.request.get(origin + '/api/v1/auth/me').then((r) => r.json())).user.role,
        role.toUpperCase(),
      );
      checks.push(role + '-CMS-real-UI-and-wrong-portal-preserves-session');
    } finally {
      await ctx.close();
    }
  }
  const r = await fetch(
    origin + '/practice/?classroomId=' + f.classroomId + '&quizSetId=' + f.quizSetId,
    { redirect: 'manual' },
  );
  assert.equal(r.status, 302);
  assert.ok(r.headers.get('location').startsWith('/game/?student=classes'));
  checks.push('legacy-practice-server-redirect');
  fs.writeFileSync(
    path.join(folder, 'staff-portals-proof.json'),
    JSON.stringify({ passed: true, checks }, null, 2),
  );
  console.log('UNIFIED_STAFF_WEB_PORTALS_PASS');
} finally {
  await browser.close();
}
