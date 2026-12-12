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
const folder = path.resolve('../production/qa/evidence/admin-curriculum');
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
    teacher = await actor('TEACHER'),
    student = await actor('STUDENT');
  const api = admin.api;
  const topic = await api('/cms/topics', { title: 'Giáo trình thử nghiệm', sortOrder: 8999 });
  await db.topic.update({ where: { id: topic.id }, data: { distribution: 'CURRICULUM' } });
  const unit = await api('/cms/units', { topicId: topic.id, title: 'Chương ôn tập', sortOrder: 1 });
  await api('/cms/topics/' + topic.id + '/publish', {});
  await api('/cms/units/' + unit.id + '/publish', {});
  const taxonomy = await db.topic.findUnique({
    where: { id: topic.id },
    include: { draft: true, units: { include: { draft: true } }, classTopics: true },
  });
  await teacher.api('/cms/my-sets?scope=curriculum', undefined, 403);
  await student.api('/cms/my-sets?scope=curriculum', undefined, 403);
  await teacher.api(
    '/cms/my-sets',
    { id: randomUUID(), title: 'Forbidden', topicId: topic.id },
    403,
  );
  const privateSet = await teacher.api('/cms/my-sets', {
    id: randomUUID(),
    title: 'Private teacher',
  });
  await api(
    '/cms/my-sets',
    { id: randomUUID(), title: 'Wrong destination', topicId: privateSet.topicId },
    422,
  );

  page = await admin.ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(origin + '/cms/');
  const button = (name) => page.getByRole('button', { name, exact: true });
  const label = (name) => page.getByLabel(name, { exact: true });
  await page
    .getByRole('navigation', { name: 'Quản lý nội dung' })
    .getByText('Quản lý nâng cao', { exact: true })
    .click();
  await button('Bộ câu hỏi giáo trình').click();
  await label('Chủ đề giáo trình').selectOption(topic.id);
  await label('Tên bộ câu hỏi').fill('Bộ ôn tập giáo trình');
  await button('Tạo bộ').click();
  await page.getByRole('heading', { name: 'Bộ ôn tập giáo trình', exact: true }).waitFor();
  assert.equal(await button('Chia sẻ cho lớp').count(), 0);
  await label('Số đáp án').selectOption('2');
  await label('Nội dung câu hỏi').fill('2 + 2 bằng bao nhiêu?');
  await label('Đáp án A').fill('4');
  await label('Đáp án B').fill('3');
  await button('Lưu câu').click();
  await page.getByText('Đã lưu câu vào bộ.', { exact: true }).waitFor();
  let set = (await api('/cms/my-sets?scope=curriculum')).sets.find(
    (s) => s.title === 'Bộ ôn tập giáo trình',
  );
  await teacher.api('/cms/my-sets/' + set.id, undefined, 403);
  await teacher.api(
    '/cms/my-sets/' + set.id + '/publish-curriculum',
    { expectedHash: set.hash },
    403,
  );
  await api('/cms/my-sets/' + set.id + '/share', { expectedHash: set.hash, classroomIds: [] }, 409);
  const rows = [
    ...set.questions.map(payload),
    ...Array.from({ length: 9 }, (_, i) => question(i)),
    ...Array.from({ length: 10 }, (_, i) => question(i, 'TRUE_FALSE')),
    ...Array.from({ length: 5 }, (_, i) => question(i, 'MATCHING')),
  ];
  const oldHash = set.hash;
  set = await api('/cms/my-sets/' + set.id + '/save', {
    expectedHash: set.hash,
    title: set.title,
    questions: rows,
  });
  await api(
    '/cms/my-sets/' + set.id + '/save',
    { expectedHash: oldHash, title: set.title, questions: rows },
    409,
  );
  await page.reload();
  await page
    .getByRole('navigation', { name: 'Quản lý nội dung' })
    .getByText('Quản lý nâng cao', { exact: true })
    .click();
  await button('Bộ câu hỏi giáo trình').click();
  await page
    .locator('article')
    .filter({ has: page.getByRole('heading', { name: 'Bộ ôn tập giáo trình', exact: true }) })
    .getByRole('button', { name: 'Mở bộ', exact: true })
    .click();
  await page.route('**/publish-curriculum', (route) => route.abort(), { times: 1 });
  await button('Phát hành bộ và gắn giáo trình').click();
  await page.getByRole('alert').waitFor();
  assert.equal(await page.getByRole('region', { name: 'Gắn bộ vào giáo trình' }).count(), 0);
  await button('Phát hành bộ và gắn giáo trình').click();
  const section = page.getByRole('region', { name: 'Gắn bộ vào giáo trình' });
  await section.getByLabel('Tên bài', { exact: true }).fill('Bài Classic từ editor Admin');
  await button('Lưu/gắn nháp và xem trước').click();
  await page.getByRole('region', { name: 'Xem trước bài học' }).waitFor();
  await page.screenshot({ path: path.join(folder, 'desktop-preview.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: path.join(folder, 'mobile-preview.png'), fullPage: true });
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'Mobile overflow',
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  await button('Xuất bản bài').click();
  await page
    .getByText(
      'Đã xuất bản bài với bản bộ câu hỏi đã chọn. Các bài và lượt chơi khác không thay đổi.',
      { exact: true },
    )
    .waitFor();
  let content = await api('/cms/content');
  const level = content.topics.find((t) => t.id === topic.id).units[0].levels[0];
  const pinned = await db.level.findUnique({ where: { id: level.id } });
  const started = await student.api('/game-sessions', {
    levelId: level.id,
    requestId: randomUUID(),
  });
  for (let i = 0; i < 10; i++) {
    const item = await student.api('/game-sessions/' + started.id + '/current-item');
    await student.api('/game-sessions/' + started.id + '/submissions', {
      itemId: item.id,
      selectedOptionId: 'a',
    });
  }
  await student.api('/game-sessions/' + started.id + '/finish', {});
  const historical = await db.gameSession.findUnique({
    where: { id: started.id },
    include: { items: { orderBy: { sequence: 'asc' } } },
  });
  const historyBefore = await student.api('/history');
  const progressBefore = await db.userLevelProgress.findMany({ where: { userId: student.u.id } });
  const active = await student.api('/game-sessions', {
    levelId: level.id,
    requestId: randomUUID(),
  });
  const activeBefore = await db.gameSession.findUnique({
    where: { id: active.id },
    include: { items: { orderBy: { sequence: 'asc' } } },
  });
  set = await api('/cms/my-sets/' + set.id);
  const revisedRows = set.questions.map(payload);
  revisedRows[0].value.text = 'Nội dung mới chỉ áp dụng lượt mới';
  set = await api('/cms/my-sets/' + set.id + '/save', {
    expectedHash: set.hash,
    title: set.title,
    questions: revisedRows,
  });
  const outcomes = await Promise.all([
    api('/cms/my-sets/' + set.id + '/publish-curriculum', { expectedHash: set.hash }, [200, 409]),
    api('/cms/my-sets/' + set.id + '/publish-curriculum', { expectedHash: set.hash }, [200, 409]),
  ]);
  assert.deepEqual(outcomes.map((r) => r.status).sort(), [200, 409]);
  const published = outcomes.find((r) => r.status === 200).body;
  assert.notEqual(published.publishedRevisionId, activeBefore.quizSetRevisionId);
  assert.deepEqual(
    await db.level.findUnique({ where: { id: level.id } }),
    pinned,
    'Set publish must not repin Level',
  );
  await page.reload();
  await page
    .getByRole('navigation', { name: 'Quản lý nội dung' })
    .getByText('Quản lý nâng cao', { exact: true })
    .click();
  await button('Bộ câu hỏi giáo trình').click();
  await page
    .locator('article')
    .filter({ has: page.getByRole('heading', { name: 'Bộ ôn tập giáo trình', exact: true }) })
    .getByRole('button', { name: 'Mở bộ', exact: true })
    .click();
  await button('Phát hành bộ và gắn giáo trình').click();
  await section.getByLabel('Bài học', { exact: true }).selectOption(level.id);
  await section.getByLabel('Tên bài', { exact: true }).waitFor();
  await page.waitForFunction(
    () => document.querySelector('.curriculum-placement input[type=number]')?.disabled,
  );
  await button('Lưu/gắn nháp và xem trước').click();
  await page.getByText('Nội dung mới chỉ áp dụng lượt mới', { exact: true }).first().waitFor();
  await button('Xuất bản bài').click();
  await page
    .getByText(
      'Đã xuất bản bài với bản bộ câu hỏi đã chọn. Các bài và lượt chơi khác không thay đổi.',
      { exact: true },
    )
    .waitFor();
  assert.deepEqual(
    await db.gameSession.findUnique({
      where: { id: started.id },
      include: { items: { orderBy: { sequence: 'asc' } } },
    }),
    historical,
  );
  assert.deepEqual(
    await db.gameSession.findUnique({
      where: { id: active.id },
      include: { items: { orderBy: { sequence: 'asc' } } },
    }),
    activeBefore,
  );
  assert.deepEqual(await student.api('/history'), historyBefore);
  assert.deepEqual(
    await db.userLevelProgress.findMany({ where: { userId: student.u.id } }),
    progressBefore,
  );
  assert.deepEqual(
    await db.topic.findUnique({
      where: { id: topic.id },
      include: { draft: true, units: { include: { draft: true } }, classTopics: true },
    }),
    taxonomy,
  );
  const newer = await student.api('/game-sessions', { levelId: level.id, requestId: randomUUID() });
  assert.equal(
    (await db.gameSession.findUnique({ where: { id: newer.id } })).quizSetRevisionId,
    published.publishedRevisionId,
  );
  // Other modes reuse existing rules/count guards without a new client build.
  for (const [i, gameMode] of ['TRUE_FALSE', 'MATCHING_PAIRS'].entries()) {
    const l = await api('/cms/levels', {
      title: gameMode,
      description: '',
      unitId: unit.id,
      sortOrder: i + 2,
      gameMode,
      quizSetRevisionId: published.publishedRevisionId,
    });
    assert.deepEqual((await api('/cms/levels/' + l.id + '/preview')).problems, []);
    await api('/cms/levels/' + l.id + '/publish', { version: 1 });
  }
  // Shared questions are copied on write; unchanged foreign-owned drafts retain ownership.
  const otherSet = await api('/cms/my-sets', {
    id: randomUUID(),
    title: 'Shared',
    topicId: topic.id,
  });
  await db.quizSetItem.create({
    data: { quizSetId: otherSet.id, questionId: set.questions[0].id, sortOrder: 1 },
  });
  set = await api('/cms/my-sets/' + set.id);
  const sharedId = set.questions[0].id,
    beforeQuestion = await db.question.findUnique({
      where: { id: sharedId },
      include: { draft: true },
    });
  const changed = set.questions.map(payload);
  changed[0].value.text = 'Copy on write';
  const copied = await api('/cms/my-sets/' + set.id + '/save', {
    expectedHash: set.hash,
    title: set.title,
    questions: changed,
  });
  assert.notEqual(copied.questions[0].id, sharedId);
  assert.deepEqual(
    await db.question.findUnique({ where: { id: sharedId }, include: { draft: true } }),
    beforeQuestion,
  );
  const draft = await api('/cms/levels/' + level.id + '/open-draft', {});
  const fields = {
    title: draft.title,
    description: draft.description,
    unitId: unit.id,
    sortOrder: 1,
    gameMode: draft.gameMode,
    quizSetRevisionId: published.publishedRevisionId,
  };
  await api(
    '/cms/levels/' + level.id + '/draft',
    { ...fields, sortOrder: 90, version: draft.version },
    409,
  );
  await api('/cms/levels/' + level.id + '/publish', { version: draft.version - 1 }, 409);
  const bad = await api('/cms/my-sets', {
    id: randomUUID(),
    title: 'Invalid draft',
    topicId: topic.id,
  });
  const invalidRows = [question(0), question(1)];
  invalidRows[1].value.options[1].text = invalidRows[1].value.options[0].text;
  const invalid = await api('/cms/my-sets/' + bad.id + '/save', {
    title: bad.title,
    expectedHash: bad.hash,
    questions: invalidRows,
  });
  const revisionCount = await db.questionRevision.count();
  await api('/cms/my-sets/' + bad.id + '/publish-curriculum', { expectedHash: invalid.hash }, 422);
  assert.equal(
    await db.questionRevision.count(),
    revisionCount,
    'Invalid set publish rolls back all earlier questions',
  );
  const shortSet = await api('/cms/my-sets/' + otherSet.id);
  const shortPublished = await api('/cms/my-sets/' + otherSet.id + '/publish-curriculum', {
    expectedHash: shortSet.hash,
  });
  const short = await api('/cms/levels', {
    ...fields,
    title: 'Short Matching',
    sortOrder: 4,
    gameMode: 'MATCHING_PAIRS',
    quizSetRevisionId: shortPublished.publishedRevisionId,
  });
  assert.ok((await api('/cms/levels/' + short.id + '/preview')).problems.length > 0);
  await api('/cms/levels/' + short.id + '/publish', { version: 1 }, 422);
  // Unsupported foreign-topic attachments are rejected by the existing Level contract.
  const foreignTopic = await api('/cms/topics', { title: 'Other topic', sortOrder: 9000 });
  const foreignUnit = await api('/cms/units', {
    title: 'Other unit',
    topicId: foreignTopic.id,
    sortOrder: 1,
  });
  await api('/cms/levels', { ...fields, unitId: foreignUnit.id, sortOrder: 1 }, 422);
  assert.ok(short.id);
  // Open a seeded legacy set that has only published membership, then import
  // immutable content into independent drafts through the visible button.
  const legacy = (await api('/cms/my-sets?scope=curriculum')).sets.find(
    (s) => !s.questions.length && s.publishedQuestions?.length,
  );
  assert.ok(legacy);
  const originalRevision = await db.quizSetRevision.findUnique({
    where: { id: legacy.publishedRevisionId },
    include: { items: true },
  });
  await page.reload();
  await page
    .getByRole('navigation', { name: 'Quản lý nội dung' })
    .getByText('Quản lý nâng cao', { exact: true })
    .click();
  await button('Bộ câu hỏi giáo trình').click();
  await page
    .locator('article')
    .filter({ has: page.getByRole('heading', { name: legacy.title, exact: true }) })
    .getByRole('button', { name: 'Mở bộ', exact: true })
    .click();
  await button('Nạp câu từ bản phát hành').click();
  await page.getByText('Đã nạp các câu đã phát hành thành nháp riêng.', { exact: true }).waitFor();
  assert.equal(
    (await api('/cms/my-sets/' + legacy.id)).questions.length,
    legacy.publishedQuestions.length,
  );
  assert.deepEqual(
    await db.quizSetRevision.findUnique({
      where: { id: legacy.publishedRevisionId },
      include: { items: true },
    }),
    originalRevision,
  );
  assert.deepEqual(errors, []);
  await page.screenshot({ path: path.join(folder, 'published.png'), fullPage: true });
  writeFileSync(
    path.join(folder, 'result.json'),
    JSON.stringify(
      {
        passed: true,
        browserCreateEditPreviewPublish: true,
        desktopMobile: true,
        adminOnly: true,
        staleSave: true,
        concurrentPublish: true,
        threeModes: true,
        taxonomyUnchanged: true,
        levelExplicitPublication: true,
        historicalAndActiveSessionsUnchanged: true,
        resultsProgressUnchanged: true,
        copyOnWrite: true,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  console.log('ADMIN_CURRICULUM_PASS');
} catch (e) {
  await page
    ?.screenshot({ path: path.join(folder, 'failure.png'), fullPage: true })
    .catch(() => {});
  throw e;
} finally {
  await browser.close();
  await db.$disconnect();
}
