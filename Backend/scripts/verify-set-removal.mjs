import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { account } from './platform-fixture.mjs';
assert.match(
  new URL(process.env.ENTRY_QA_DATABASE_URL).pathname,
  /^\/gameduc_adr0011_ui_[a-f0-9]{32}$/,
);
const db = new PrismaClient({ datasourceUrl: process.env.ENTRY_QA_DATABASE_URL });
const require = createRequire(import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true }),
  folder = path.resolve('../production/qa/evidence/set-removal');
fs.mkdirSync(folder, { recursive: true });
const origin = 'http://localhost:3101',
  errors = [];
function api(request) {
  let csrf = '';
  return async (route, body, status = 200) => {
    if (body !== undefined && !csrf)
      csrf = (await request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
    const r =
      body === undefined
        ? await request.get(origin + '/api/v1' + route)
        : await request.post(origin + '/api/v1' + route, {
            data: body,
            headers: { 'X-CSRF-Token': csrf },
          });
    const value = await r.json();
    assert.equal(r.status(), status, route + ' ' + JSON.stringify(value.error ?? ''));
    if (value.csrfToken) csrf = value.csrfToken;
    return value;
  };
}
const question = () => ({
  id: randomUUID(),
  value: {
    type: 'MULTIPLE_CHOICE',
    text: '2 + 2 bằng bao nhiêu?',
    explanation: 'Cộng hai với hai bằng bốn.',
    options: [
      { id: 'a', text: '4' },
      { id: 'b', text: '3' },
    ],
    correctOptionId: 'a',
  },
});
const archive = (id) => '/cms/quiz-sets/' + id + '/archive';
try {
  const teacher = await browser.newContext(),
    t = api(teacher.request);
  await account(t, 'TEACHER', 'Giáo viên xóa bộ');
  const page = await teacher.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const draft = await t('/cms/my-sets', { id: randomUUID(), title: 'Bộ nháp cần xóa' });
  await page.goto(origin + '/cms/?portal=teacher');
  const removeDraft = () =>
    page.getByRole('button', { name: 'Xóa bộ ' + draft.title, exact: true });
  await removeDraft().waitFor();
  let archiveRequests = 0;
  page.on('request', (r) => {
    if (r.url().endsWith(archive(draft.id))) archiveRequests++;
  });
  page.once('dialog', (d) => d.dismiss());
  await removeDraft().click();
  assert.equal(archiveRequests, 0);
  assert.equal((await db.quizSet.findUniqueOrThrow({ where: { id: draft.id } })).status, 'DRAFT');
  await page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: draft.title, exact: true }) })
    .getByRole('button', { name: 'Mở bộ', exact: true })
    .click();
  await page.getByLabel('Nội dung câu hỏi', { exact: true }).fill('Chỉnh sửa chưa lưu');
  page.once('dialog', async (d) => {
    assert.match(d.message(), /chưa lưu/);
    await d.accept();
  });
  await page.getByRole('button', { name: 'Xóa bộ', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'Đã xóa bộ khỏi danh sách' }).waitFor();
  assert.equal(
    (await db.quizSet.findUniqueOrThrow({ where: { id: draft.id } })).status,
    'ARCHIVED',
  );
  assert.equal(await removeDraft().count(), 0);
  const { classroom, joinCode } = await t('/classrooms', { name: 'Lớp kiểm tra xóa bộ' }, 201);
  let shared = await t('/cms/my-sets', { id: randomUUID(), title: 'Ôn tập được giữ lịch sử' });
  shared = await t('/cms/my-sets/' + shared.id + '/save', {
    title: shared.title,
    expectedHash: shared.hash,
    questions: [question()],
  });
  shared = await t('/cms/my-sets/' + shared.id + '/share', {
    expectedHash: shared.hash,
    classroomIds: [classroom.id],
  });
  const student = await browser.newContext(),
    s = api(student.request);
  await account(s, 'STUDENT', 'Học sinh giữ lịch sử');
  await s('/classrooms/join', { code: joinCode });
  const start = () =>
    s('/practice/runs', {
      classroomId: classroom.id,
      quizSetId: shared.id,
      mode: 'KNOWLEDGE_DEFENSE',
    });
  const completed = await start();
  const keys = await db.practiceItem.findMany({
    where: { runId: completed.id },
    orderBy: { index: 'asc' },
  });
  for (const item of keys)
    await s('/practice/runs/' + completed.id + '/answers', {
      index: item.index,
      optionId: item.answerKey.optionId,
    });
  const active = await start();
  const before = {
    set: await db.quizSet.findUniqueOrThrow({ where: { id: shared.id } }),
    revisions: await db.quizSetRevision.findMany({
      where: { quizSetId: shared.id },
      orderBy: { id: 'asc' },
    }),
    answers: await db.practiceAnswer.findMany({
      where: { item: { runId: completed.id } },
      orderBy: { itemId: 'asc' },
    }),
    questions: await db.quizSetItem.findMany({
      where: { quizSetId: shared.id },
      orderBy: { sortOrder: 'asc' },
    }),
  };
  const other = await browser.newContext(),
    o = api(other.request);
  await account(o, 'TEACHER', 'Giáo viên khác');
  await o(archive(shared.id), {}, 403);
  await s(archive(shared.id), {}, 403);
  await page.reload();
  const sharedRemove = page.getByRole('button', { name: 'Xóa bộ ' + shared.title, exact: true });
  await sharedRemove.waitFor();
  await page.route('**/api/v1' + archive(shared.id), (route) =>
    route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({ error: { code: 'QA_UNAVAILABLE' } }),
    }),
  );
  page.once('dialog', (d) => d.accept());
  await sharedRemove.click();
  await page.getByRole('alert').waitFor();
  assert.equal(
    (await db.quizSet.findUniqueOrThrow({ where: { id: shared.id } })).status,
    'PUBLISHED',
  );
  assert.equal(await sharedRemove.isVisible(), true);
  await page.unroute('**/api/v1' + archive(shared.id));
  page.once('dialog', (d) => d.accept());
  await sharedRemove.click();
  await page.getByRole('status').filter({ hasText: 'Đã xóa bộ khỏi danh sách' }).waitFor();
  assert.equal(await sharedRemove.count(), 0);
  const after = await db.quizSet.findUniqueOrThrow({ where: { id: shared.id } });
  assert.deepEqual({ ...after, status: before.set.status }, before.set);
  assert.equal(after.status, 'ARCHIVED');
  assert.deepEqual(
    await db.quizSetRevision.findMany({ where: { quizSetId: shared.id }, orderBy: { id: 'asc' } }),
    before.revisions,
  );
  assert.deepEqual(
    await db.quizSetItem.findMany({
      where: { quizSetId: shared.id },
      orderBy: { sortOrder: 'asc' },
    }),
    before.questions,
  );
  assert.deepEqual(
    await db.practiceAnswer.findMany({
      where: { item: { runId: completed.id } },
      orderBy: { itemId: 'asc' },
    }),
    before.answers,
  );
  assert.equal(
    (await s('/practice/quiz-sets?classroomId=' + classroom.id)).quizSets.some(
      (row) => row.id === shared.id,
    ),
    false,
  );
  await s(
    '/practice/runs',
    { classroomId: classroom.id, quizSetId: shared.id, mode: 'KNOWLEDGE_DEFENSE' },
    404,
  );
  const activeKey = await db.practiceItem.findFirstOrThrow({
    where: { runId: active.id, index: 0 },
  });
  await s(
    '/practice/runs/' + active.id + '/answers',
    { index: 0, optionId: activeKey.answerKey.optionId },
    403,
  );
  assert.equal(await db.practiceAnswer.count({ where: { item: { runId: active.id } } }), 0);
  assert.ok((await s('/practice/history')).runs.some((row) => row.id === completed.id));
  await page.screenshot({ path: folder + '/teacher-after-removal.png', fullPage: true });
  const admin = await browser.newContext(),
    a = api(admin.request),
    password = randomUUID(),
    username = 'remove-admin-' + randomUUID().slice(0, 8);
  await db.user.create({
    data: {
      username,
      passwordHash: await bcrypt.hash(password, 4),
      displayName: 'Admin xóa bộ',
      role: 'ADMIN',
    },
  });
  await a('/auth/login', { username, password });
  const topic = await a('/cms/topics', { title: 'Giáo trình quản trị xóa bộ', sortOrder: 9800 });
  const curriculum = await a('/cms/my-sets', {
    id: randomUUID(),
    title: 'Bộ giáo trình cần xóa',
    topicId: topic.id,
  });
  const adminPage = await admin.newPage();
  adminPage.on('pageerror', (e) => errors.push(e.message));
  await adminPage.goto(origin + '/cms/?portal=admin');
  await adminPage.locator('summary').filter({ hasText: 'Quản lý nâng cao' }).click();
  await adminPage.getByRole('button', { name: 'Bộ câu hỏi giáo trình', exact: true }).click();
  const adminRemove = adminPage.getByRole('button', {
    name: 'Xóa bộ ' + curriculum.title,
    exact: true,
  });
  await adminRemove.waitFor();
  adminPage.once('dialog', (d) => d.accept());
  await adminRemove.click();
  await adminPage.getByRole('status').filter({ hasText: 'Đã xóa bộ khỏi danh sách' }).waitFor();
  assert.equal(
    (await db.quizSet.findUniqueOrThrow({ where: { id: curriculum.id } })).status,
    'ARCHIVED',
  );
  assert.equal(await adminRemove.count(), 0);
  const foreign = await o('/cms/my-sets', { id: randomUUID(), title: 'Bộ giáo viên cần quản trị' });
  await adminPage.reload();
  await adminPage.locator('summary').filter({ hasText: 'Quản lý nâng cao' }).click();
  await adminPage.getByRole('button', { name: 'Quiz Set', exact: true }).click();
  const article = adminPage
    .getByRole('article')
    .filter({ has: adminPage.getByRole('heading', { name: foreign.title, exact: true }) });
  await article.getByRole('button', { name: 'Xóa bộ', exact: true }).waitFor();
  adminPage.once('dialog', (d) => d.accept());
  await article.getByRole('button', { name: 'Xóa bộ', exact: true }).click();
  await article.getByRole('button', { name: 'Đã xóa', exact: true }).waitFor();
  assert.equal(
    (await db.quizSet.findUniqueOrThrow({ where: { id: foreign.id } })).status,
    'ARCHIVED',
  );
  await adminPage.screenshot({ path: folder + '/admin-archived-set.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  const mobileSet = await t('/cms/my-sets', {
    id: randomUUID(),
    title: 'Bộ câu hỏi trên màn hình nhỏ',
  });
  await page.reload();
  await page.getByRole('button', { name: 'Xóa bộ ' + mobileSet.title, exact: true }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.screenshot({ path: folder + '/teacher-mobile.png', fullPage: true });
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    folder + '/result.json',
    JSON.stringify(
      {
        passed: true,
        cancelDoesNotWrite: true,
        unsavedEditorConfirmation: true,
        teacherOwnDraftAndSharedSet: true,
        networkFailurePreservesCard: true,
        forbiddenOtherTeacherAndStudent: true,
        adminCurriculumAndOtherOwner: true,
        revisionsAndMembershipAndAnswersPreserved: true,
        archivedSetUnavailableForNewRuns: true,
        activePracticeSubmissionRevoked: true,
        historyRetained: true,
        mobileNoOverflow: true,
      },
      null,
      2,
    ),
  );
  console.log('SET_REMOVAL_PASS');
} finally {
  await browser.close();
  await db.$disconnect();
}
