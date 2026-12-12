// Only the disposable database created by verify-completion may be used here.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
assert.match(
  new URL(process.env.ENTRY_QA_DATABASE_URL).pathname,
  /^\/gameduc_adr0011_ui_[a-f0-9]{32}$/,
);
const db = new PrismaClient({ datasourceUrl: process.env.ENTRY_QA_DATABASE_URL });
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true });
const folder = path.resolve(
  process.env.CURRICULUM_EVIDENCE_DIR || '../production/qa/evidence/simple-curriculum',
);
mkdirSync(folder, { recursive: true });
const origin = 'http://localhost:3101',
  errors = [];
function client(request) {
  let csrf;
  return async (route, data, expected = 200) => {
    if (!csrf)
      csrf = (await request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
    const r =
      data === undefined
        ? await request.get(origin + '/api/v1' + route)
        : await request.post(origin + '/api/v1' + route, {
            headers: { 'X-CSRF-Token': csrf },
            data,
          });
    const body = await r.json();
    if (Array.isArray(expected)) {
      assert.ok(expected.includes(r.status()));
      return { status: r.status(), body };
    }
    assert.equal(r.status(), expected, route + ' ' + JSON.stringify(body.error ?? ''));
    if (body.csrfToken) csrf = body.csrfToken;
    return body;
  };
}
async function actor(role) {
  const ctx = await browser.newContext(),
    api = client(ctx.request);
  const credentials = {
    username: 'curriculum-' + randomUUID().slice(0, 15),
    password: randomUUID(),
  };
  const u = await db.user.create({
    data: {
      ...credentials,
      password: undefined,
      passwordHash: await bcrypt.hash(credentials.password, 4),
      role,
      displayName: 'QA ' + role,
    },
  });
  await api('/auth/login', credentials);
  return { ctx, api, u };
}
const question = (i, type = 'MULTIPLE_CHOICE') => ({
  id: randomUUID(),
  value:
    type === 'MATCHING'
      ? {
          type,
          text: 'Ghép cặp ' + i,
          explanation: '',
          left: [1, 2, 3].map((n) => ({ id: 'l' + n, text: 'Số ' + n })),
          right: [1, 2, 3].map((n) => ({ id: 'r' + n, text: String(n) })),
          pairs: [1, 2, 3].map((n) => ({ leftId: 'l' + n, rightId: 'r' + n })),
        }
      : {
          type,
          text: 'Câu ' + i,
          explanation: 'Giải thích',
          options:
            type === 'TRUE_FALSE'
              ? [
                  { id: 'true', text: 'Đúng' },
                  { id: 'false', text: 'Sai' },
                ]
              : [
                  { id: 'a', text: 'Đáp án đúng' },
                  { id: 'b', text: 'Đáp án sai' },
                ],
          correctOptionId: type === 'TRUE_FALSE' ? 'true' : 'a',
        },
});
const payload = (q) => ({
  id: q.id,
  value: {
    type: q.type,
    ...q.content,
    ...(q.type === 'MATCHING'
      ? { pairs: q.answerKey.pairs }
      : { correctOptionId: q.answerKey.optionId }),
  },
});
let page;
try {
  const admin = await actor('ADMIN'),
    api = admin.api;
  const topic = await api('/cms/topics', { title: 'Toán học đơn giản', sortOrder: 8900 });
  const unit = await api('/cms/units', { topicId: topic.id, title: 'Chương 1', sortOrder: 1 });
  await api('/cms/topics/' + topic.id + '/publish', {});
  await api('/cms/units/' + unit.id + '/publish', {});
  page = await admin.ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const button = (name) => page.getByRole('button', { name, exact: true });
  const label = (name) => page.getByLabel(name, { exact: true });
  await page.goto(origin + '/cms/');
  const chapter = page
    .locator('article')
    .filter({ has: page.getByRole('heading', { name: 'Chương 1', exact: true }) });
  await chapter.getByRole('button', { name: 'Thêm bài học', exact: true }).click();
  await label('Tên bài học').fill('Cộng trong phạm vi 10');
  await button('Bắt đầu soạn').click();
  await page.getByRole('heading', { name: 'Cộng trong phạm vi 10', exact: true }).waitFor();
  assert.equal(await button('Chia sẻ cho lớp').count(), 0);
  assert.equal(await label('Thứ tự bài').count(), 0);
  assert.equal(await label('Giải thích (tùy chọn)').isVisible(), false);
  await label('Số đáp án').selectOption('2');
  await label('Nội dung câu hỏi').fill('2 + 2 = ?');
  await label('Đáp án A').fill('4');
  await label('Đáp án B').fill('3');
  async function save() {
    const response = page.waitForResponse(
      (r) => r.url().endsWith('/save') && r.request().method() === 'POST' && r.status() === 200,
    );
    await button('Lưu câu').click();
    await response;
    await button('Nhân bản câu').waitFor({ state: 'visible' });
  }
  await save();
  for (let i = 2; i <= 10; i++) {
    await button('Nhân bản câu').click();
    await label('Nội dung câu hỏi').fill('Câu ôn tập ' + i);
    await save();
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: path.join(folder, 'editor-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: path.join(folder, 'editor-mobile.png'), fullPage: true });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.setViewportSize({ width: 1280, height: 900 });
  const set = (await api('/cms/my-sets?scope=curriculum')).sets.find(
    (s) => s.title === 'Cộng trong phạm vi 10',
  );
  assert.equal(set.questions.length, 10);
  // Fail before a write, then use the same explicit preview action again.
  await page.route('**/publish-curriculum', (route) => route.abort(), { times: 1 });
  await button('Xem trước và xuất bản').click();
  await page.getByRole('alert').first().waitFor();
  await button('Xem trước và xuất bản').click();
  await page.getByRole('region', { name: 'Xuất bản bài học', exact: true }).waitFor();
  await page.screenshot({ path: path.join(folder, 'preview.png'), fullPage: true });
  let rows = (await api('/cms/content')).topics.find((t) => t.id === topic.id).units[0].levels;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].sortOrder, 1);
  assert.equal(rows[0].status, 'DRAFT');
  const levelId = rows[0].id;
  const student = await actor('STUDENT');
  assert.equal((await student.api('/topics/' + topic.id + '/units')).units[0].levels.length, 0);
  await button('Xuất bản bài').click();
  await page
    .getByText('Đã xuất bản bài học. Học sinh có thể tải lại giáo trình để chơi.', { exact: true })
    .waitFor();
  const visible = (await student.api('/topics/' + topic.id + '/units')).units[0].levels;
  assert.equal(visible[0].id, levelId);
  // Legacy data may use a different Level title from its shared question set.
  await db.level.update({ where: { id: levelId }, data: { title: 'Tên bài học được giữ riêng' } });
  await db.levelDraft.update({ where: { levelId }, data: { title: 'Tên bài học được giữ riêng' } });
  const publishedBefore = await db.level.findUnique({ where: { id: levelId } });
  // Reopen published lesson by source id and return to draft without publishing.
  await chapter.getByRole('button', { name: 'Soạn câu hỏi', exact: true }).click();
  await label('Nội dung câu hỏi').fill('2 cộng 2 bằng bao nhiêu?');
  await save();
  await button('Xem trước và xuất bản').click();
  await button('Tiếp tục soạn').waitFor();
  assert.deepEqual(await db.level.findUnique({ where: { id: levelId } }), publishedBefore);
  await button('Xuất bản bài').click();
  await page
    .getByText('Đã xuất bản bài học. Học sinh có thể tải lại giáo trình để chơi.', { exact: true })
    .waitFor();
  rows = (await api('/cms/content')).topics.find((t) => t.id === topic.id).units[0].levels;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].sortOrder, 1);
  assert.notEqual(rows[0].publishedRevisionId, publishedBefore.publishedRevisionId);
  assert.equal(rows[0].title, 'Tên bài học được giữ riêng');
  await chapter.getByRole('button', { name: 'Soạn câu hỏi', exact: true }).click();
  await label('Tên bộ').fill('Tên bài chủ động đổi');
  await button('Lưu tên bộ').click();
  await page.getByText('Đã lưu tên bộ.', { exact: true }).waitFor();
  await button('Xem trước và xuất bản').click();
  await button('Xuất bản bài').click();
  await page
    .getByText('Đã xuất bản bài học. Học sinh có thể tải lại giáo trình để chơi.', { exact: true })
    .waitFor();
  assert.equal(
    (await db.level.findUnique({ where: { id: levelId } })).title,
    'Tên bài chủ động đổi',
  );
  // Lost create response: committed draft must be recovered from catalogue,
  // with no second Level created by a repeat click.
  await chapter.getByRole('button', { name: 'Thêm bài học', exact: true }).click();
  await label('Tên bài học').fill('Bài phục hồi');
  await button('Bắt đầu soạn').click();
  await label('Số đáp án').selectOption('2');
  await label('Nội dung câu hỏi').fill('Một câu nháp');
  await label('Đáp án A').fill('Đúng');
  await label('Đáp án B').fill('Sai');
  await save();
  await page.route(
    '**/api/v1/cms/levels',
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );
  await button('Xem trước và xuất bản').click();
  await page.getByText(/Cần kiểm tra bản nháp sau lỗi kết nối/).waitFor();
  await button('Xem trước và xuất bản').click();
  rows = (await api('/cms/content')).topics.find((t) => t.id === topic.id).units[0].levels;
  assert.equal(rows.length, 2);
  await button('Về giáo trình').click();
  const recovery = chapter.locator('.curriculum-lesson').filter({ hasText: 'Bài phục hồi' });
  await recovery.getByRole('button', { name: 'Soạn câu hỏi', exact: true }).click();
  await button('Xem trước và xuất bản').click();
  await page.getByText(/Thiếu 9 câu hỏi/).waitFor();
  assert.equal(await button('Xuất bản bài').isEnabled(), false);
  assert.deepEqual(errors, []);
  writeFileSync(
    path.join(folder, 'result.json'),
    JSON.stringify(
      {
        passed: true,
        sharedEditor: true,
        duplicateAndCollapsedExplanation: true,
        implicitChapterAndAppendOrder: true,
        previewDoesNotPublishLevel: true,
        existingLessonEdit: true,
        networkRetry: true,
        lostCreateResponseRecoveredWithoutDuplicate: true,
        countGuard: true,
        mobileNoOverflow: true,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  console.log('SIMPLE_CURRICULUM_PASS');
} catch (e) {
  await page
    ?.screenshot({ path: path.join(folder, 'failure.png'), fullPage: true })
    .catch(() => {});
  throw e;
} finally {
  await browser.close();
  await db.$disconnect();
}
