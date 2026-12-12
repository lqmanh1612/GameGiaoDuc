import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const origin = process.env.DIRECT_ORIGIN || 'http://localhost:3100';
const folder = path.resolve('../production/qa/evidence/direct-curriculum/cms');
fs.mkdirSync(folder, { recursive: true });
const local = JSON.parse(fs.readFileSync('.runtime/config.json', 'utf8'));
const student = JSON.parse(fs.readFileSync('.runtime/mvp-acceptance.json', 'utf8'));
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
const errors = [],
  sessions = [];
async function session(username, password) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  let csrf = (await context.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json()))
    .csrfToken;
  const r = await context.request.post(origin + '/api/v1/auth/login', {
    headers: { 'X-CSRF-Token': csrf },
    data: { username, password },
  });
  assert.equal(r.status(), 200);
  csrf = (await r.json()).csrfToken;
  sessions.push({ context, csrf });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  return page;
}
try {
  const page = await session(student.DEMO_USERNAME, student.DEMO_PASSWORD);
  await page.goto(origin + '/cms/#student/settings');
  await page.getByRole('heading', { name: 'Tài khoản của bạn', exact: true }).waitFor();
  await page.getByRole('heading', { name: 'Profile', exact: true }).waitFor();
  assert.equal(
    await page.getByRole('heading', { name: 'Hôm nay, bạn muốn khám phá điều gì?' }).count(),
    0,
  );
  await page.screenshot({ path: path.join(folder, 'student-settings.png'), fullPage: true });
  await page.getByRole('link', { name: 'Lịch sử luyện tập', exact: true }).click();
  await page.getByRole('heading', { name: 'Lịch sử luyện tập', exact: true }).waitFor();
  await page.screenshot({ path: path.join(folder, 'student-history.png'), fullPage: true });
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(student.DEMO_USERNAME);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(student.DEMO_PASSWORD);
  await page.getByRole('button', { name: /Vào học thôi/ }).click();
  await page.waitForURL(origin + '/game/');
  await page.goto(origin + '/cms/#student/home');
  await page.waitForURL(origin + '/game/');
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  sessions.push({ context });
  const login = await context.newPage();
  login.on('pageerror', (e) => errors.push(e.message));
  await login.goto(origin + '/cms/#login/student');
  await login.getByLabel('Tên đăng nhập', { exact: true }).fill(student.DEMO_USERNAME);
  await login.getByLabel('Mật khẩu', { exact: true }).fill(student.DEMO_PASSWORD);
  await login.getByRole('button', { name: /Vào học thôi/ }).click();
  await login.waitForURL(origin + '/game/');
  const teacher = await session(local.TEACHER_USERNAME, local.TEACHER_PASSWORD);
  await teacher.goto(origin + '/cms/');
  await teacher.getByRole('heading', { name: 'My Sets', exact: true }).waitFor();
  assert.equal(new URL(teacher.url()).pathname, '/cms/');
  const admin = await session(local.ADMIN_USERNAME, local.ADMIN_PASSWORD);
  await admin.goto(origin + '/cms/');
  await admin.getByRole('heading', { name: 'Hành trình tri thức · CMS', exact: true }).waitFor();
  assert.equal(new URL(admin.url()).pathname, '/cms/');
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    path.join(folder, 'result.json'),
    JSON.stringify(
      {
        passed: true,
        observedAt: new Date().toISOString(),
        origin,
        studentUiLoginRedirectsToGame: true,
        accountLogoutReloginRedirectsToGame: true,
        legacyStudentHomeRedirectsToGame: true,
        settingsAndHistoryRemainDirectPages: true,
        teacherAdminCmsRetained: true,
        errors,
      },
      null,
      2,
    ),
  );
  console.log('DIRECT_CMS_ENTRY_PASS');
} finally {
  for (const { context } of sessions) {
    try {
      const token = (await context.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json()))
        .csrfToken;
      await context.request.post(origin + '/api/v1/auth/logout', {
        headers: { 'X-CSRF-Token': token },
        data: {},
      });
    } catch {}
  }
  await browser.close();
}
