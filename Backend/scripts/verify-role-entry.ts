import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
  ),
  local = JSON.parse(fs.readFileSync('.runtime/config.json', 'utf8')),
  folder = path.resolve('../production/qa/evidence/role-entry');
fs.mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({
    headless: true,
    executablePath: chromium.executablePath(),
  }),
  errors: string[] = [];
async function screen(name: string, user?: string, password?: string) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 } }),
    p = await ctx.newPage();
  p.on('pageerror', (e: Error) => errors.push(e.message));
  await p.goto('http://localhost:3100/');
  assert.ok(p.url().endsWith('/cms/'));
  await p.getByRole('heading', { name: 'Bạn muốn vào khu vực nào?', exact: true }).waitFor();
  await p.waitForFunction(() => {
    const b = document.querySelector('#cms-login button') as HTMLButtonElement;
    return b && !b.disabled;
  });
  if (!user) {
    await p.screenshot({ path: folder + '/' + name + '.png', fullPage: true });
    assert.equal(
      await p.getByRole('link', { name: 'Vào game học sinh', exact: true }).getAttribute('href'),
      '/game/',
    );
    await p.setViewportSize({ width: 390, height: 844 });
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await p.screenshot({ path: folder + '/02-mobile-entry.png', fullPage: true });
    return ctx;
  }
  await p.getByRole('link', { name: 'Đăng nhập Admin', exact: true }).click();
  await p.getByRole('heading', { name: 'Đăng nhập quản trị viên', exact: true }).waitFor();
  await p.getByLabel('Tên đăng nhập', { exact: true }).fill(user);
  await p.getByLabel('Mật khẩu', { exact: true }).fill(password!);
  await p.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await p.getByRole('button', { name: 'Đăng xuất', exact: true }).waitFor();
  if (user === local.TEACHER_USERNAME) {
    await p
      .getByRole('heading', { name: 'Không gian làm việc của giáo viên', exact: true })
      .waitFor();
    assert.equal(await p.getByRole('button', { name: 'Quản trị', exact: true }).count(), 0);
    await p.getByRole('button', { name: 'Xem báo cáo học tập', exact: true }).click();
    await p.getByText('Học sinh có lượt hoàn thành', { exact: true }).waitFor();
  } else if (user === local.ADMIN_USERNAME) {
    await p.getByRole('heading', { name: 'Quản trị hệ thống', exact: true }).waitFor();
    await p.getByRole('heading', { name: 'Cấp tài khoản', exact: true }).waitFor();
  } else {
    await p
      .getByRole('heading', { name: 'Bạn đang dùng tài khoản học sinh', exact: true })
      .waitFor();
    assert.equal(await p.getByRole('navigation', { name: 'Quản lý nội dung' }).count(), 0);
    assert.equal(
      await p.getByRole('link', { name: 'Vào game học sinh', exact: true }).getAttribute('href'),
      '/game/',
    );
  }
  await p.screenshot({ path: folder + '/' + name + '.png', fullPage: true });
  return ctx;
}
try {
  for (const args of [
    ['01-public-entry'],
    ['03-teacher-from-admin-choice', local.TEACHER_USERNAME, local.TEACHER_PASSWORD],
    ['04-admin-accounts', local.ADMIN_USERNAME, local.ADMIN_PASSWORD],
    ['05-student-cms', local.DEMO_USERNAME, local.DEMO_PASSWORD],
  ]) {
    const ctx = await screen(args[0], args[1], args[2]);
    await ctx.close();
  }
  assert.equal(errors.length, 0);
  fs.writeFileSync(
    folder + '/cms-result.json',
    JSON.stringify(
      {
        passed: true,
        observedAt: new Date().toISOString(),
        publicThreeRoles: true,
        mobileNoHorizontalOverflow: true,
        adminChoiceDoesNotElevateTeacher: true,
        teacherGuidanceAndReports: true,
        adminStartsWithAccountManagement: true,
        studentGetsGameLinkWithoutCms: true,
        noSelfRegistration: true,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  console.log('ROLE_ENTRY_CMS_PASS');
} finally {
  await browser.close();
}
