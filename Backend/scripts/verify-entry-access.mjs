import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
const require = createRequire(import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const origin = 'http://localhost:3101';
const dbUrl = new URL(process.env.ENTRY_QA_DATABASE_URL);
assert.match(dbUrl.pathname, /^\/gameduc_adr0011_ui_[a-f0-9]{32}$/);
assert.ok(['localhost', '127.0.0.1'].includes(dbUrl.hostname));
const db = new PrismaClient({ datasourceUrl: dbUrl.href });
const folder = path.resolve('../production/qa/evidence/entry-access');
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const suffix = randomUUID().slice(0, 8),
  password = 'Entry-QA-' + randomUUID();
const shot = (name) => page.screenshot({ path: path.join(folder, name + '.png'), fullPage: true });
const login = async (username) => {
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(username);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
  await page.locator('#cms-login button:not([type=button])').click();
};
try {
  await page.goto(origin + '/cms/#home');
  await page.getByRole('heading', { name: 'Học mà chơi. Chơi mà nhớ.' }).waitFor();
  await shot('home');
  await page.getByRole('link', { name: 'Tôi là giáo viên' }).click();
  await page.getByRole('heading', { name: 'Chào thầy cô!' }).waitFor();
  await shot('login-teacher');
  await page.getByRole('link', { name: 'Tạo tài khoản', exact: true }).click();
  await page.getByLabel('Tên hiển thị').fill('Giáo viên QA');
  await page.getByLabel('Tên đăng nhập mới').fill('entry-teacher-' + suffix);
  await page.getByLabel('Mật khẩu mới', { exact: true }).fill(password);
  await page.getByLabel('Xác nhận mật khẩu').fill('not-matching');
  await page.getByRole('button', { name: 'Tạo tài khoản', exact: true }).click();
  await page.getByRole('alert').filter({ hasText: 'chưa khớp' }).waitFor();
  await page.getByLabel('Xác nhận mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Tạo tài khoản', exact: true }).click();
  await page.waitForURL('**/#login/teacher');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('wrong-password');
  await page.locator('#cms-login button:not([type=button])').click();
  await page.getByRole('alert').filter({ hasText: 'chưa đúng' }).waitFor();
  await page.getByRole('button', { name: 'Hiện mật khẩu' }).click();
  assert.equal(await page.getByLabel('Mật khẩu', { exact: true }).getAttribute('type'), 'text');
  await login('entry-teacher-' + suffix);
  await page.getByRole('button', { name: 'Tạo bộ', exact: true }).waitFor();
  await shot('teacher-workspace');
  const teacherNav = page.getByRole('navigation', { name: 'CMS giáo viên' });
  for (const name of ['Discover', 'Favorites', 'Homework', 'Play'])
    assert.equal(await teacherNav.getByRole('button', { name, exact: true }).count(), 0);
  await teacherNav.getByRole('button', { name: 'History', exact: true }).click();
  await page.getByRole('heading', { name: 'Báo cáo Chơi tự chọn', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Bài học chính thức', exact: true }).click();
  await page.getByRole('heading', { name: 'Theo bộ câu hỏi đã tạo' }).waitFor();
  await page.getByRole('heading', { name: 'Báo cáo học tập', exact: true }).waitFor();
  await shot('teacher-history');
  await page.route('**/api/v1/account', (route) => route.abort(), { times: 1 });
  await teacherNav.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Thử tải lại hồ sơ', exact: true }).waitFor();
  assert.equal(await page.getByText('Đang tải hồ sơ…', { exact: true }).count(), 0);
  await page.getByRole('button', { name: 'Thử tải lại hồ sơ', exact: true }).click();
  await page.getByRole('heading', { name: 'Profile', exact: true }).waitFor();
  await page.getByLabel('Tên hiển thị mới', { exact: true }).fill('Giáo viên đổi tên QA');
  await page.getByRole('button', { name: 'Lưu tên', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'Đã lưu tên hiển thị.' }).waitFor();
  const profile = await page.request.get(origin + '/api/v1/account').then((r) => r.json());
  assert.equal(profile.user.displayName, 'Giáo viên đổi tên QA');
  assert.equal(profile.user.username, 'entry-teacher-' + suffix);
  const second = await browser.newContext();
  const token = (await second.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json()))
    .csrfToken;
  const secondLogin = await second.request.post(origin + '/api/v1/auth/login', {
    headers: { 'X-CSRF-Token': token },
    data: { username: 'entry-teacher-' + suffix, password },
  });
  assert.equal(secondLogin.status(), 200);
  const csrfToken = (await page.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json()))
    .csrfToken;
  assert.equal(
    (
      await page.request.post(origin + '/api/v1/account/profile', {
        data: { displayName: 'Forbidden' },
      })
    ).status(),
    403,
  );
  assert.equal(
    (
      await page.request.post(origin + '/api/v1/account/profile', {
        headers: { 'X-CSRF-Token': csrfToken },
        data: { displayName: '', role: 'ADMIN' },
      })
    ).status(),
    400,
  );
  const rotation = {
    currentPassword: password,
    newPassword: 'New-' + password,
    confirmation: 'New-' + password,
  };
  assert.equal(
    (
      await page.request.post(origin + '/api/v1/account/password', {
        headers: { 'X-CSRF-Token': csrfToken },
        data: { ...rotation, confirmation: 'mismatch' },
      })
    ).status(),
    400,
  );
  assert.equal(
    (
      await page.request.post(origin + '/api/v1/account/password', {
        headers: { 'X-CSRF-Token': csrfToken },
        data: { ...rotation, newPassword: 'á'.repeat(40), confirmation: 'á'.repeat(40) },
      })
    ).status(),
    400,
  );
  await page.getByLabel('Mật khẩu hiện tại', { exact: true }).fill('wrong-password');
  await page.getByLabel('Mật khẩu mới', { exact: true }).fill('New-' + password);
  await page.getByLabel('Xác nhận mật khẩu mới', { exact: true }).fill('New-' + password);
  await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click();
  await page.getByRole('alert').filter({ hasText: 'Mật khẩu hiện tại chưa đúng.' }).waitFor();
  await page.getByLabel('Mật khẩu hiện tại', { exact: true }).fill(password);
  await page.getByLabel('Mật khẩu mới', { exact: true }).fill('New-' + password);
  await page.getByLabel('Xác nhận mật khẩu mới', { exact: true }).fill('New-' + password);
  await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click();
  await page.locator('#cms-login').waitFor();
  assert.equal((await second.request.get(origin + '/api/v1/auth/me')).status(), 401);
  assert.equal((await page.request.get(origin + '/api/v1/auth/me')).status(), 401);
  await login('entry-teacher-' + suffix);
  await page.getByRole('alert').filter({ hasText: 'chưa đúng' }).waitFor();
  await page.getByLabel('Mật khẩu', { exact: true }).fill('New-' + password);
  await page.locator('#cms-login button:not([type=button])').click();
  await teacherNav.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('heading', { name: 'Profile', exact: true }).waitFor();
  await second.close();
  await shot('teacher-settings');
  await page.getByRole('button', { name: '＋ Create', exact: true }).click();
  await page.getByLabel('Tên bộ câu hỏi', { exact: true }).fill('Bộ QA giao diện');
  await page.getByRole('button', { name: 'Tạo bộ', exact: true }).click();
  await page.getByRole('heading', { name: 'Bộ QA giao diện', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Về các bộ', exact: true }).click();
  await page.getByRole('heading', { name: 'Bộ QA giao diện', exact: true }).waitFor();
  await page.getByLabel('Tìm bộ câu hỏi', { exact: true }).fill('không tồn tại');
  assert.equal(
    await page.getByRole('heading', { name: 'Bộ QA giao diện', exact: true }).count(),
    0,
  );
  await page.getByLabel('Tìm bộ câu hỏi', { exact: true }).fill('');
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('teacher-mobile');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.setViewportSize({ width: 1440, height: 950 });
  await teacherNav.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await page.locator('#cms-login').waitFor();
  await page.goto(origin + '/cms/#register/student');
  await page.getByLabel('Tên hiển thị').fill('Học sinh QA');
  await page.getByLabel('Tên đăng nhập mới').fill('entry-student-' + suffix);
  await page.getByLabel('Mật khẩu mới', { exact: true }).fill(password);
  await page.getByLabel('Xác nhận mật khẩu').fill(password);
  await shot('register-student');
  await page.getByRole('button', { name: 'Tạo tài khoản', exact: true }).click();
  await page.waitForURL('**/#login/student');
  await login('entry-student-' + suffix);
  await page.waitForURL('**/cms/#student/home');
  await page.getByRole('heading', { name: 'Hôm nay, bạn muốn khám phá điều gì?' }).waitFor();
  assert.equal(
    await page.getByRole('link', { name: 'Vào giáo trình →' }).getAttribute('href'),
    '/game/',
  );
  await shot('student-home');
  await page.reload();
  await page.getByRole('link', { name: 'Vào lớp của tôi →' }).click();
  await page.waitForURL('**/practice/');
  await page.getByRole('heading', { name: 'Lớp của tôi', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await page.waitForURL('**/cms/?portal=student&next=*#login/student');
  await login('entry-student-' + suffix);
  await page.waitForURL('**/cms/#student/home');
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('student-home-mobile');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.getByRole('link', { name: 'Vào lớp của tôi →' }).click();
  await page.waitForURL('**/practice/');
  await page.getByRole('link', { name: 'Trang chính học sinh', exact: true }).click();
  await page.waitForURL('**/cms/#student/home');
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await page.waitForURL('**/cms/**');
  const admin = 'entry-admin-' + suffix;
  await db.user.create({
    data: {
      username: admin,
      displayName: 'Admin QA',
      role: 'ADMIN',
      passwordHash: await bcrypt.hash(password, 12),
    },
  });
  await page.goto(origin + '/cms/#login/admin');
  assert.equal(await page.getByRole('link', { name: 'Tạo tài khoản', exact: true }).count(), 0);
  await shot('login-admin');
  await login(admin);
  await page.getByRole('heading', { name: 'Quản trị tài khoản và nội dung' }).waitFor();
  await shot('admin-workspace');
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await page.locator('#cms-login').waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + '/cms/#login/student');
  await page.getByRole('heading', { name: 'Chào bạn, nhà khám phá!' }).waitFor();
  await shot('login-mobile');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.goto(origin + '/cms/#register/teacher');
  await page.getByLabel('Tên hiển thị').waitFor();
  await shot('register-mobile');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  assert.deepEqual(errors, []);
  writeFileSync(
    path.join(folder, 'result.json'),
    JSON.stringify(
      {
        passed: true,
        teacherWorkspace: true,
        teacherHistory: true,
        teacherProfileUpdate: true,
        teacherPasswordRotation: true,
        allSessionsRevoked: true,
        oldPasswordRejected: true,
        csrfAndBounds: true,
        teacherCreateAndSearch: true,
        teacherRegistration: true,
        studentRegistration: true,
        adminLogin: true,
        invalidPassword: true,
        passwordVisibility: true,
        logout: true,
        studentHomeAfterLogin: true,
        classroomChoice: true,
        curriculumLink: true,
        homeReload: true,
        mobileNoOverflow: true,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  console.log('ENTRY_ACCESS_PASS');
} catch (error) {
  await shot('failure');
  throw error;
} finally {
  await browser.close();
  await db.$disconnect();
}
