import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
import { account, prepare } from './platform-fixture.mjs';
const require = createRequire(import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
assert.match(
  new URL(process.env.ENTRY_QA_DATABASE_URL).pathname,
  /^\/gameduc_adr0011_ui_[a-f0-9]{32}$/,
);
const db = new PrismaClient({ datasourceUrl: process.env.ENTRY_QA_DATABASE_URL });
const origin = 'http://localhost:3101',
  folder = path.resolve('../production/qa/evidence/student-flow');
fs.mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }),
  errors = [];
page.on('pageerror', (error) => errors.push(error.message));
const button = (name) => page.getByRole('button', { name, exact: true });
function api(request) {
  let token = '';
  return async (route, body, status = 200) => {
    if (body !== undefined && !token)
      token = (await request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
    const response =
      body === undefined
        ? await request.get(origin + '/api/v1' + route)
        : await request.post(origin + '/api/v1' + route, {
            data: body,
            headers: { 'X-CSRF-Token': token },
          });
    const data = await response.json();
    assert.equal(response.status(), status, route);
    if (data.csrfToken) token = data.csrfToken;
    return data;
  };
}
try {
  const teacher = await browser.newContext(),
    fixture = await prepare(api(teacher.request));
  const student = api(page.request);
  await account(student, 'STUDENT', 'Học sinh luồng học');
  await page.goto(origin + '/practice/');
  await page.getByLabel('Mã lớp').fill(fixture.joinCode);
  await button('Tham gia').click();
  await button('Chọn lớp').click();
  await button('Chọn bộ').click();
  await page.screenshot({ path: folder + '/choose-mode.png', fullPage: true });
  await button('Chơi Classic Quiz').click();
  await page.waitForURL('**/practice/?run=*');
  const id = new URL(page.url()).searchParams.get('run');
  assert.ok(id);
  await button('3').click();
  await page.getByText('Chưa đúng.', { exact: true }).waitFor();
  await button('Tiếp tục').click();
  await button('4').click();
  await page.getByText('Đã lưu câu trả lời.', { exact: true }).waitFor();
  await page.reload();
  await page.getByRole('heading', { name: 'Câu 3/10', exact: true }).waitFor();
  let intercepted = false;
  await page.route('**/practice/runs/' + id + '/answers', async (route) => {
    if (!intercepted) {
      intercepted = true;
      await route.fetch();
      await route.abort();
    } else await route.continue();
  });
  await button('4').click();
  await page.getByText(/Chưa xác nhận thao tác/).waitFor();
  await page.reload();
  await page.getByRole('heading', { name: 'Câu 4/10', exact: true }).waitFor();
  await page.unroute('**/practice/runs/' + id + '/answers');
  for (let i = 3; i < 10; i++) {
    await button('4').click();
    await page.getByText('Đã lưu câu trả lời.', { exact: true }).waitFor();
    await button('Tiếp tục').click();
  }
  await page.getByText('9/10 câu đúng', { exact: true }).waitFor();
  const before = await db.practiceAnswer.count({ where: { item: { runId: id } } });
  let writes = 0;
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/practice/')) writes++;
  });
  await button('Ôn lại câu sai').click();
  await page.locator('#review').getByText('Đáp án đúng · 4', { exact: true }).waitFor();
  assert.equal(writes, 0);
  assert.equal(await db.practiceAnswer.count({ where: { item: { runId: id } } }), before);
  await page.screenshot({ path: folder + '/results-and-review.png', fullPage: true });
  await page.reload();
  await page.getByText('9/10 câu đúng', { exact: true }).waitFor();
  await button('Trở về bộ câu hỏi').click();
  await button('Chơi Ghép cặp').click();
  await page.waitForURL('**/practice/?run=*');
  const matchingId = new URL(page.url()).searchParams.get('run');
  for (const [left, right] of [
    ['Một', '1'],
    ['Hai', '3'],
    ['Ba', '2'],
  ])
    await page.getByLabel(left, { exact: true }).selectOption({ label: right });
  await button('Nộp cặp').click();
  await page.getByText('Chưa đúng.', { exact: true }).waitFor();
  await page.goto(origin + '/practice/?run=' + matchingId + '&view=results');
  await button('Ôn lại câu sai').click();
  await page.locator('#review').getByText('Một ↔ 1', { exact: true }).waitFor();
  await page.goto(origin + '/cms/#student/history');
  await page.getByRole('link', { name: 'Tiếp tục trả lời', exact: true }).click();
  await page.getByRole('heading', { name: 'Bảng 2/5', exact: true }).waitFor();
  await db.practiceRun.update({ where: { id: matchingId }, data: { expiresAt: new Date(0) } });
  await page.reload();
  await page.getByText(/Đã hết hạn · 1\/5/).waitFor();
  assert.equal(await button('Tiếp tục trả lời').count(), 0);
  await page.screenshot({ path: folder + '/expired.png', fullPage: true });
  await page.goto(origin + '/practice/?run=00000000-0000-4000-8000-000000000000');
  await button('Thử tải lại lượt').waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + '/practice/');
  await button('Chọn lớp').click();
  await button('Chọn bộ').click();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.screenshot({ path: folder + '/mobile.png', fullPage: true });
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    folder + '/result.json',
    JSON.stringify(
      {
        passed: true,
        reloadResume: true,
        lostResponseResumedWithoutDuplicate: true,
        readOnlyWrongReview: true,
        partialMatchingReview: true,
        historyResume: true,
        expiredReadOnly: true,
        missingRunRecovery: true,
        mobileNoOverflow: true,
      },
      null,
      2,
    ),
  );
  console.log('STUDENT_FLOW_PASS');
} catch (error) {
  await page.screenshot({ path: folder + '/failure.png', fullPage: true });
  throw error;
} finally {
  await browser.close();
  await db.$disconnect();
}
