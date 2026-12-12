import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const database = new URL(process.env.ENTRY_QA_DATABASE_URL).pathname.slice(1);
assert.match(database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
const capture = path.resolve('.runtime/qa-email-' + database + '.json'),
  folder = path.resolve('../production/qa/evidence/account-recovery');
fs.mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ headless: true }),
  page = await browser.newPage({ viewport: { width: 1280, height: 900 } }),
  origin = 'http://localhost:3101';
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const username = 'email-ui-' + randomUUID().slice(0, 12),
  password = 'Email-' + randomUUID(),
  newPassword = 'New-' + password,
  email = username + '@example.test';
const mailLink = () =>
  fs.readFileSync(capture, 'utf8') &&
  JSON.parse(fs.readFileSync(capture, 'utf8'))
    .at(-1)
    .text.match(/http[^\s]+/)[0];
async function login(pw = password) {
  await page.goto(origin + '/cms/#login/student');
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(username);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(pw);
  await page.locator('#cms-login button:not([type=button])').click();
  await page.getByRole('heading', { name: 'Hôm nay, bạn muốn khám phá điều gì?' }).waitFor();
}
try {
  const csrf = await page.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json());
  assert.equal(
    (
      await page.request.post(origin + '/api/v1/auth/register', {
        headers: { 'X-CSRF-Token': csrf.csrfToken },
        data: { username, password, displayName: 'Học sinh email', role: 'STUDENT' },
      })
    ).status(),
    201,
  );
  await login();
  await page.getByText('Cài đặt tài khoản', { exact: true }).click();
  await page.getByLabel('Email cần xác minh', { exact: true }).fill(email);
  await page.getByLabel('Mật khẩu hiện tại để xác minh email', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Gửi liên kết xác minh', exact: true }).click();
  await page.getByText(/Đã gửi liên kết xác minh/).waitFor();
  await page.screenshot({ path: folder + '/student-settings.png', fullPage: true });
  await page.goto(mailLink());
  await page.getByRole('button', { name: 'Xác minh email', exact: true }).waitFor();
  assert.equal(page.url().endsWith('#email/verify'), true);
  await page.getByRole('button', { name: 'Xác minh email', exact: true }).click();
  await page.getByText(/Đã xác minh email và đăng xuất/).waitFor();
  await page.screenshot({ path: folder + '/email-verified.png', fullPage: true });
  await login();
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).first().click();
  await page.getByRole('link', { name: 'Quên mật khẩu?', exact: true }).click();
  await page.getByLabel('Tên đăng nhập hoặc email', { exact: true }).fill(email);
  await page.getByRole('button', { name: 'Gửi hướng dẫn khôi phục', exact: true }).click();
  await page.getByText(/Nếu tài khoản có email đã xác minh/).waitFor();
  await page.screenshot({ path: folder + '/forgot-request.png', fullPage: true });
  await page.goto(mailLink());
  await page.getByLabel('Mật khẩu mới', { exact: true }).fill(newPassword);
  await page.getByLabel('Xác nhận mật khẩu mới', { exact: true }).fill(newPassword);
  assert.equal(page.url().endsWith('#email/reset'), true);
  await page.getByRole('button', { name: 'Đặt lại mật khẩu', exact: true }).click();
  await page.getByText(/Đã đặt lại mật khẩu và đăng xuất/).waitFor();
  await page.screenshot({ path: folder + '/password-reset.png', fullPage: true });
  await login(newPassword);
  await page.getByText('Cài đặt tài khoản', { exact: true }).click();
  await page.getByText('Email đã xác minh: ' + email, { exact: true }).waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: folder + '/student-settings-mobile.png', fullPage: true });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  assert.deepEqual(errors, []);
  await page.goto(origin + '/cms/#forgot');
  await page.getByRole('heading', { name: 'Quên mật khẩu', exact: true }).waitFor();
  await page.screenshot({ path: folder + '/forgot-mobile.png', fullPage: true });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  fs.writeFileSync(
    folder + '/browser-result.json',
    JSON.stringify(
      {
        passed: true,
        legacyStudentEmail: true,
        verifyExplicitPost: true,
        tokenRemovedFromUrl: true,
        forgotReset: true,
        newPasswordLogin: true,
        mobileNoOverflow: true,
        privateCaptureOnly: true,
        realSmtpVerified: false,
      },
      null,
      2,
    ),
  );
  console.log('EMAIL_RECOVERY_BROWSER_PASS');
} catch (error) {
  await page.screenshot({ path: folder + '/failure.png', fullPage: true });
  throw error;
} finally {
  await browser.close();
}
