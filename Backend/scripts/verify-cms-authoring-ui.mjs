import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const origin = 'http://localhost:3101';
const verifyPathDrafts = process.argv.includes('--path-drafts');
const folder =
  '../production/qa/evidence/' + (verifyPathDrafts ? 'cms-path-drafts' : 'cms-authoring');
fs.mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 1000 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  let csrf = '';
  async function api(route, body) {
    const url = origin + '/api/v1' + route;
    const response =
      body === undefined
        ? await page.request.get(url)
        : await page.request.post(url, { headers: { 'X-CSRF-Token': csrf }, data: body });
    assert.ok(response.ok(), route + ' HTTP ' + response.status());
    return response.json();
  }
  csrf = (await api('/auth/csrf')).csrfToken;
  const credentials = {
    username: 'qa-author-' + randomUUID().slice(0, 12),
    password: randomUUID(),
  };
  await api('/auth/register', {
    ...credentials,
    displayName: 'Giáo viên QA soạn bài',
    role: 'TEACHER',
  });
  csrf = (await api('/auth/login', credentials)).csrfToken;
  const cms = (route, body) => api('/cms' + route, body);
  const topic = await cms('/topics', { title: 'Chủ đề QA soạn bài', sortOrder: 1 });
  const unit = await cms('/units', { topicId: topic.id, title: 'Chương QA', sortOrder: 1 });
  await cms('/topics/' + topic.id + '/publish', {});
  await cms('/units/' + unit.id + '/publish', {});
  const modes = ['CLASSIC_QUIZ', 'TRUE_FALSE', 'MATCHING_PAIRS'];
  const names = ['Classic QA', 'Đúng Sai QA', 'Ghép cặp QA'];
  const levels = [];
  const sets = [];
  for (const [position, mode] of modes.entries()) {
    const questionIds = [];
    for (let i = 0; i < (mode === 'MATCHING_PAIRS' ? 5 : 10); i++) {
      const cards = (side) =>
        Array.from({ length: 3 }, (_, j) => ({ id: side + j, text: side + ' ' + j }));
      const body =
        mode === 'MATCHING_PAIRS'
          ? {
              type: 'MATCHING',
              left: cards('L'),
              right: cards('R'),
              pairs: cards('L').map((card, j) => ({ leftId: card.id, rightId: 'R' + j })),
            }
          : mode === 'TRUE_FALSE'
            ? {
                type: 'TRUE_FALSE',
                options: [
                  { id: 'true', text: 'Đúng' },
                  { id: 'false', text: 'Sai' },
                ],
                correctOptionId: 'true',
              }
            : {
                options: [
                  { id: 'a', text: 'Có' },
                  { id: 'b', text: 'Không' },
                ],
                correctOptionId: 'a',
              };
      const question = await cms('/questions', {
        text: names[position] + ' ' + i,
        explanation: 'Giải thích QA',
        ...body,
      });
      questionIds.push(question.id);
      await cms('/questions/' + question.id + '/publish', { version: 1 });
    }
    const set = await cms('/quiz-sets', {
      topicId: topic.id,
      title: 'Bộ ' + names[position],
      questionIds,
    });
    const draft = (await cms('/content')).quizSets.find((item) => item.id === set.id);
    const revision = await cms('/quiz-sets/' + set.id + '/publish', {
      expectedHash: draft.draftHash,
    });
    const level = await cms('/levels', {
      gameMode: mode,
      title: names[position],
      description: '',
      unitId: unit.id,
      sortOrder: position + 1,
      quizSetRevisionId: revision.id,
    });
    levels.push(level);
    sets.push({ id: set.id, revisionId: revision.id, questionIds });
  }

  await page.goto(origin + '/cms/');
  await page.getByRole('heading', { name: 'Không gian làm việc của giáo viên' }).waitFor();
  await page.getByRole('button', { name: 'Quiz Set', exact: true }).click();
  await page
    .locator('article')
    .filter({ has: page.getByRole('heading', { name: 'Bộ Classic QA', exact: true }) })
    .getByRole('button', { name: 'Tạo câu hỏi cho bộ này' })
    .click();
  await page.getByLabel('Số đáp án').selectOption('2');
  await page.getByLabel('Nội dung câu hỏi').fill('Câu mới tạo từ Quiz Set');
  await page.getByLabel('Đáp án A', { exact: true }).fill('Có');
  await page.getByLabel('Đáp án B', { exact: true }).fill('Không');
  await page.getByRole('button', { name: 'Lưu nháp câu hỏi' }).click();
  await page.getByRole('button', { name: 'Xuất bản câu hỏi', exact: true }).click();

  const concurrentlyEdited = (await cms('/content')).quizSets.find(
    (item) => item.id === sets[0].id,
  );
  await cms('/quiz-sets/' + sets[0].id + '/items', {
    expectedHash: concurrentlyEdited.draftHash,
    questionIds: sets[0].questionIds.slice(1),
  });
  await page.getByRole('button', { name: 'Thêm vào Quiz Set nháp', exact: true }).click();
  await page.getByRole('alert').filter({ hasText: 'Bản nháp đã thay đổi' }).waitFor();
  await page.getByRole('button', { name: 'Tải lại Quiz Set', exact: true }).click();
  await page.getByText(/Đã tải danh sách Quiz Set mới nhất/).waitFor();
  await page.getByRole('button', { name: 'Thêm vào Quiz Set nháp', exact: true }).click();
  await page.getByText(/Đã thêm câu hỏi vào Quiz Set nháp/).waitFor();
  const updated = (await cms('/content')).quizSets.find((item) => item.id === sets[0].id);
  assert.deepEqual(
    updated.items.slice(0, -1).map((item) => item.questionId),
    sets[0].questionIds.slice(1),
  );
  assert.notEqual(updated.items.at(-1).questionId, sets[0].questionIds[0]);
  assert.equal(updated.publishedRevision.id, sets[0].revisionId);

  const gameplayWrites = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && /\/api\/v1\/game-sessions/.test(request.url()))
      gameplayWrites.push(request.url());
  });
  await page.getByRole('button', { name: 'Chủ đề và bài học', exact: true }).click();
  for (const [position, title] of names.entries()) {
    await page
      .locator('article')
      .filter({ has: page.getByText(title, { exact: true }) })
      .getByRole('button', { name: 'Chỉnh bài học', exact: true })
      .click();
    await page.getByRole('button', { name: 'Xem trước bài học', exact: true }).click();
    const preview = page.getByRole('region', { name: 'Xem trước bài học' });
    await preview.getByRole('heading', { name: title, exact: true }).waitFor();
    if (position === 2) await preview.getByRole('list', { name: 'Thẻ bên trái' }).waitFor();
    else await preview.getByRole('list', { name: 'Phương án' }).waitFor();
    await preview.getByRole('button', { name: 'Hiện đáp án' }).click();
    await preview
      .getByText(position === 2 ? 'L 0 ↔ R 0' : /Đáp án đúng/)
      .first()
      .waitFor();
    await preview.getByRole('button', { name: 'Mục tiếp' }).click();
    await preview
      .getByText(position === 2 ? 'Bảng 2 / 5' : 'Câu 2 / 10', { exact: true })
      .waitFor();
    await preview.screenshot({
      path: folder + '/preview-' + modes[position].toLowerCase() + '.png',
    });
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(gameplayWrites, []);
  assert.equal(levels.length, 3);
  let pathDraftChecks;
  if (verifyPathDrafts) {
    const teacher = (await api('/auth/me')).user;
    const classroom = await api('/classrooms', { name: 'Lớp QA metadata' });
    await api('/classrooms/' + classroom.classroom.id + '/topics', {
      topicId: topic.id,
      enabled: true,
    });
    async function asNewRole(role) {
      const context = await browser.newContext();
      const session = context.request;
      const base = origin + '/api/v1';
      let token = (await session.get(base + '/auth/csrf').then((response) => response.json()))
        .csrfToken;
      async function request(route, body) {
        return body === undefined
          ? session.get(base + route)
          : session.post(base + route, { headers: { 'X-CSRF-Token': token }, data: body });
      }
      const credentials = { username: 'qa-path-' + randomUUID(), password: randomUUID() };
      assert.equal(
        (
          await request('/auth/register', { ...credentials, displayName: 'QA ' + role, role })
        ).status(),
        201,
      );
      const login = await request('/auth/login', credentials);
      assert.equal(login.status(), 200);
      token = (await login.json()).csrfToken;
      return { context, request };
    }
    const student = await asNewRole('STUDENT');
    const foreign = await asNewRole('TEACHER');
    const originalPath = '/topics/' + topic.id + '/units?classroomId=' + classroom.classroom.id;
    assert.equal(
      (await student.request('/classrooms/join', { code: classroom.joinCode })).status(),
      200,
    );
    assert.equal(
      (await student.request('/cms/topics/' + topic.id + '/open-draft', {})).status(),
      403,
    );
    assert.equal(
      (await foreign.request('/cms/topics/' + topic.id + '/open-draft', {})).status(),
      403,
    );
    assert.equal(
      (await foreign.request('/cms/units/' + unit.id + '/open-draft', {})).status(),
      403,
    );

    const unitA = await cms('/units', { topicId: topic.id, title: 'Chương nháp A', sortOrder: 2 });
    const unitB = await cms('/units', { topicId: topic.id, title: 'Chương nháp B', sortOrder: 3 });
    await page.getByRole('button', { name: 'Tải lại', exact: true }).click();
    await page.getByLabel('Chủ đề đang soạn').selectOption(topic.id);
    await page.getByRole('button', { name: 'Sửa thông tin chủ đề', exact: true }).click();
    const title = page.getByLabel('Tên chủ đề trong bản nháp');
    await title.fill('Chủ đề QA đổi tên');
    await page.getByRole('button', { name: 'Lưu nháp chủ đề' }).click();
    await page.getByRole('button', { name: 'Xuất bản chủ đề', exact: true }).waitFor();
    const assertBeforePublish = await student
      .request(originalPath)
      .then((response) => response.json());
    assert.equal(assertBeforePublish.topic.title, topic.title);
    await page.getByRole('button', { name: 'Xuất bản chủ đề', exact: true }).click();
    await page
      .getByLabel('Chủ đề đang soạn')
      .locator('option:checked')
      .filter({ hasText: 'Chủ đề QA đổi tên' })
      .waitFor({ state: 'attached' });
    assert.equal(
      (await student.request(originalPath).then((response) => response.json())).topic.title,
      'Chủ đề QA đổi tên',
    );
    assert.equal(
      (await cms('/content')).topics.find((item) => item.id === topic.id).ownerUserId,
      teacher.id,
    );
    const unitEditor = page
      .locator('article')
      .filter({ has: page.getByRole('heading', { name: 'Chương QA', exact: true }) });
    await unitEditor.getByRole('button', { name: 'Sửa thông tin chương', exact: true }).click();
    await unitEditor.getByLabel('Tên chương trong bản nháp').fill('Chương QA đổi tên');
    await unitEditor.getByRole('button', { name: 'Lưu nháp chương', exact: true }).click();
    assert.equal(
      (await student.request(originalPath).then((response) => response.json())).units[0].title,
      unit.title,
    );
    await unitEditor.getByRole('button', { name: 'Xuất bản chương', exact: true }).click();
    await page.getByRole('heading', { name: 'Chương QA đổi tên', exact: true }).waitFor();
    assert.equal(
      (await student.request(originalPath).then((response) => response.json())).units[0].title,
      'Chương QA đổi tên',
    );

    await page.getByRole('button', { name: 'Bài học mới', exact: true }).click();
    const movedUnit = page.waitForResponse((response) =>
      response.url().endsWith('/units/' + unitA.id + '/move-draft'),
    );
    await page.getByRole('button', { name: 'Xuống Chương nháp A', exact: true }).click();
    assert.equal((await movedUnit).status(), 200);
    const afterUnits = (await cms('/content')).topics.find((item) => item.id === topic.id).units;
    assert.deepEqual(
      afterUnits.map((item) => item.id),
      [unit.id, unitB.id, unitA.id],
    );
    assert.equal(afterUnits[1].draft.version, 2);
    assert.equal(afterUnits[2].draft.version, 2);
    assert.ok(
      await page.getByRole('button', { name: 'Lên Chương nháp B', exact: true }).isDisabled(),
    );

    const movedLevel = page.waitForResponse((response) =>
      response.url().endsWith('/levels/' + levels[0].id + '/move-draft'),
    );
    await page.getByRole('button', { name: 'Xuống Classic QA', exact: true }).click();
    assert.equal((await movedLevel).status(), 200);
    const publishedUnit = (await cms('/content')).topics.find((item) => item.id === topic.id)
      .units[0];
    assert.deepEqual(
      publishedUnit.levels.map((item) => item.id),
      [levels[1].id, levels[0].id, levels[2].id],
    );
    assert.deepEqual(
      publishedUnit.levels.slice(0, 2).map((item) => item.draft.version),
      [2, 2],
    );
    await cms('/levels/' + levels[1].id + '/publish', { version: 2 });
    const versioned = (await cms('/content')).topics.find((item) => item.id === topic.id);
    const stale = await page.request.post(origin + '/api/v1/cms/topics/' + topic.id + '/draft', {
      headers: { 'X-CSRF-Token': csrf },
      data: { title: 'Phiên bản cũ', sortOrder: 1, version: 1 },
    });
    assert.equal(stale.status(), 409);
    const locked = await page.request.post(
      origin + '/api/v1/cms/levels/' + levels[0].id + '/move-draft',
      {
        headers: { 'X-CSRF-Token': csrf },
        data: { direction: 'up', version: 2, neighborVersion: 3, neighborId: levels[1].id },
      },
    );
    assert.equal(locked.status(), 409);
    const after = (await cms('/content')).topics.find((item) => item.id === topic.id);
    assert.deepEqual(after, versioned);
    await page.getByRole('button', { name: 'Tải lại', exact: true }).click();
    await page.getByRole('button', { name: 'Lên Classic QA', exact: true }).waitFor();
    await page.screenshot({ path: folder + '/path-order-controls.png', fullPage: true });
    await student.context.close();
    await foreign.context.close();
    pathDraftChecks = {
      privateUntilPublished: true,
      foreignAndStudentDenied: true,
      unitAndLevelMoves: true,
      bothVersionsIncremented: true,
      staleAndPublishedNeighborRejected: true,
    };
  }
  fs.writeFileSync(
    folder + '/result.json',
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        passed: true,
        modes,
        staleQuizSetDraftRejected: true,
        publishedQuizSetRevisionPreserved: true,
        gameplayWrites: 0,
        pathDraftChecks,
      },
      null,
      2,
    ) + '\n',
  );
  console.log('CMS_AUTHORING_UI_PASS');
} finally {
  await browser.close();
}
