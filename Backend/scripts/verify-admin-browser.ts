import '../src/config.js';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
  'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const folder = path.resolve('../production/qa/evidence/dashboard-admin');
fs.mkdirSync(folder, { recursive: true });
const local = JSON.parse(fs.readFileSync('.runtime/config.json', 'utf8')),
  db = new PrismaClient(),
  browser = await chromium.launch({ headless: true, executablePath: chromium.executablePath() });
const contexts = await Promise.all([
  browser.newContext({ viewport: { width: 1440, height: 1000 } }),
  browser.newContext({ viewport: { width: 1440, height: 1000 } }),
  browser.newContext({ viewport: { width: 1440, height: 1000 } }),
]);
const [admin, teacher, target] = await Promise.all(contexts.map((c) => c.newPage()));
const errors: string[] = [];
for (const p of [admin, teacher, target]) {
  p.setDefaultTimeout(20000);
  p.on('pageerror', (e: Error) => errors.push(e.message));
}
const username = 'uiqa-' + Date.now(),
  password = randomUUID();
let createdId = '',
  topicId = '';
async function login(p: any, name: string, pass: string) {
  await p.goto('http://localhost:3100/cms/');
  await p.getByLabel('Tên đăng nhập', { exact: true }).fill(name);
  await p.getByLabel('Mật khẩu', { exact: true }).fill(pass);
  await p.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await p.getByRole('button', { name: 'Đăng xuất', exact: true }).waitFor();
}
async function shot(p: any, name: string) {
  await p.screenshot({ path: path.join(folder, name + '.png'), fullPage: true });
}
async function userRow() {
  return admin
    .locator('tr')
    .filter({ has: admin.getByRole('rowheader', { name: new RegExp('^' + username) }) });
}
async function saveUser() {
  const response = admin.waitForResponse(
    (r: any) => r.url().endsWith('/admin/users/' + createdId) && r.request().method() === 'POST',
  );
  await (
    await userRow()
  )
    .getByRole('button', { name: 'Lưu tài khoản ' + username, exact: true })
    .click();
  assert.equal((await response).status(), 200);
  await admin
    .getByText('Đã lưu tài khoản và thu hồi phiên nếu quyền/trạng thái thay đổi.', { exact: true })
    .waitFor();
}
try {
  await login(teacher, local.TEACHER_USERNAME, local.TEACHER_PASSWORD);
  assert.equal(await teacher.getByRole('button', { name: 'Quản trị', exact: true }).count(), 0);
  let fail = true;
  await teacher.route('**/api/v1/reports', async (route: any) => {
    if (fail) {
      fail = false;
      await new Promise((r) => setTimeout(r, 700));
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: '{"error":{"code":"QA_REPORT_UNAVAILABLE"}}',
      });
    } else await route.continue();
  });
  await teacher.getByRole('button', { name: 'Báo cáo', exact: true }).click();
  await teacher.getByText('Đang tải báo cáo…', { exact: true }).waitFor();
  await shot(teacher, '01-report-loading');
  await teacher.getByRole('alert').waitFor();
  await shot(teacher, '02-report-error');
  await teacher.getByRole('button', { name: 'Tải lại báo cáo', exact: true }).click();
  await teacher.getByText('Theo minigame', { exact: true }).waitFor();
  await shot(teacher, '03-teacher-reports');
  assert.ok((await teacher.locator('main').innerText()).includes('Chỉ nội dung do bạn sở hữu'));
  await teacher.getByRole('button', { name: 'Chủ đề và bài học', exact: true }).click();
  const topicTitle = 'Admin moderation QA ' + Date.now();
  await teacher.getByLabel('Tên chủ đề', { exact: true }).fill(topicTitle);
  await teacher.getByLabel('Thứ tự chủ đề', { exact: true }).fill('9989');
  const topicResponse = teacher.waitForResponse(
    (r: any) => r.url().endsWith('/cms/topics') && r.request().method() === 'POST',
  );
  await teacher.getByRole('button', { name: 'Tạo chủ đề nháp', exact: true }).click();
  topicId = (await (await topicResponse).json()).id;
  await login(admin, local.ADMIN_USERNAME, local.ADMIN_PASSWORD);
  await admin.getByRole('button', { name: 'Báo cáo', exact: true }).click();
  await admin.getByText('Tổng quan hệ thống', { exact: true }).waitFor();
  await shot(admin, '04-system-dashboard');
  await admin.getByRole('button', { name: 'Quản trị', exact: true }).click();
  await admin.getByLabel('Tên đăng nhập mới', { exact: true }).fill(username);
  await admin.getByLabel('Tên hiển thị mới', { exact: true }).fill('Tài khoản kiểm thử giao diện');
  await admin.getByLabel('Mật khẩu ban đầu', { exact: true }).fill(password);
  const created = admin.waitForResponse(
    (r: any) => r.url().endsWith('/admin/users') && r.request().method() === 'POST',
  );
  await admin.getByRole('button', { name: 'Cấp tài khoản mới', exact: true }).click();
  const createdResult = await (await created).json();
  createdId = createdResult.user.id;
  assert.ok(createdId);
  await admin
    .getByText('Đã cấp tài khoản. Chuyển mật khẩu cho đúng người qua kênh riêng.', { exact: true })
    .waitFor();
  assert.equal(await admin.getByLabel('Mật khẩu ban đầu', { exact: true }).inputValue(), '');
  await login(target, username, password);
  await target.getByText('Bạn đang dùng tài khoản học sinh', { exact: true }).waitFor();
  await admin.getByLabel('Quyền ' + username, { exact: true }).selectOption('TEACHER');
  await saveUser();
  await target.reload();
  await target.getByLabel('Tên đăng nhập', { exact: true }).waitFor();
  await login(target, username, password);
  await target.getByRole('button', { name: 'Báo cáo', exact: true }).click();
  await target.getByText('Chưa đủ mẫu để xếp câu hỏi.', { exact: true }).waitFor();
  await shot(target, '05-empty-owned-reports');
  await admin.getByLabel('Hoạt động ' + username, { exact: true }).uncheck();
  await saveUser();
  await target.getByRole('button', { name: 'Tải lại báo cáo', exact: true }).click();
  await target.getByLabel('Tên đăng nhập', { exact: true }).waitFor();
  await shot(target, '06-revoked-session');
  await admin.getByLabel('Hoạt động ' + username, { exact: true }).check();
  await saveUser();
  await login(target, username, password);
  await target.getByRole('button', { name: 'Báo cáo', exact: true }).waitFor();
  await admin.getByLabel('Loại nội dung quản trị', { exact: true }).selectOption('Topic');
  await admin.getByLabel('Nội dung cần ẩn', { exact: true }).selectOption(topicId);
  await admin.getByRole('button', { name: 'Ẩn nội dung đã chọn', exact: true }).click();
  await admin
    .getByText('Đã ẩn nội dung; lịch sử và phiên đang chơi được giữ.', { exact: true })
    .waitFor();
  assert.equal((await db.topic.findUniqueOrThrow({ where: { id: topicId } })).status, 'ARCHIVED');
  await shot(admin, '07-admin-users-moderation');
  assert.equal(
    await admin.getByLabel('Quyền ' + local.ADMIN_USERNAME, { exact: true }).isDisabled(),
    true,
  );
  assert.equal(errors.length, 0);
  const teacherUser = await db.user.findUniqueOrThrow({
    where: { username: local.TEACHER_USERNAME },
  });
  const sessions = await db.gameSession.findMany({
    where: { status: 'COMPLETED', level: { topic: { ownerUserId: teacherUser.id } } },
  });
  fs.writeFileSync(
    path.join(folder, 'browser-result.json'),
    JSON.stringify(
      {
        passed: true,
        observedAt: new Date().toISOString(),
        teacherCompletedAttemptsInDatabase: sessions.length,
        loading: true,
        error500Retry: true,
        teacherOwnScope: true,
        adminGlobalDashboard: true,
        createAccount: true,
        roleChangeRevokesBrowserCookie: true,
        deactivateRevokesBrowserCookie: true,
        reactivateRequiresLogin: true,
        selfChangeDisabled: true,
        archiveOwnQaTopic: true,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  console.log('ADMIN_REPORTS_BROWSER_PASS');
} catch (e) {
  await shot(admin, 'browser-failure').catch(() => {});
  fs.writeFileSync(
    path.join(folder, 'browser-failure.json'),
    JSON.stringify({ error: String(e), pageErrors: errors }, null, 2),
  );
  throw e;
} finally {
  await browser.close();
  if (topicId) {
    const q = await db.topic.findUnique({ where: { id: topicId } });
    if (q?.title.startsWith('Admin moderation QA '))
      await db.topic.delete({ where: { id: topicId } });
  }
  if (createdId) {
    const u = await db.user.findUnique({ where: { id: createdId } });
    if (u?.username === username) {
      await db.authSession.deleteMany({ where: { sess: { path: ['userId'], equals: createdId } } });
      await db.user.delete({ where: { id: createdId } });
    }
  }
  await db.$disconnect();
}
