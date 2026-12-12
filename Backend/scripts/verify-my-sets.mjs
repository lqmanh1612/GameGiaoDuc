import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const origin = 'http://localhost:3101';
const folder = path.resolve(
  process.env.MY_SETS_EVIDENCE_DIR || '../production/qa/evidence/my-sets',
);
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ headless: true });
const errors = [];
function client(request) {
  let csrf;
  return async (route, data, status = 200) => {
    if (!csrf)
      csrf = (await request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
    const response =
      data === undefined
        ? await request.get(origin + '/api/v1' + route)
        : await request.post(origin + '/api/v1' + route, {
            headers: { 'X-CSRF-Token': csrf },
            data,
          });
    const result = await response.json();
    assert.equal(response.status(), status, route + ' ' + JSON.stringify(result.error ?? ''));
    if (result.csrfToken) csrf = result.csrfToken;
    return result;
  };
}
async function register(api, role) {
  const credentials = { username: 'mysets-' + randomUUID().slice(0, 16), password: randomUUID() };
  await api('/auth/register', { ...credentials, role, displayName: 'QA ' + role }, 201);
  await api('/auth/login', credentials);
}

const teacher = await browser.newContext();
const page = await teacher.newPage();
page.on('pageerror', (error) => errors.push(error.message));
const api = client(teacher.request);
const button = (name) => page.getByRole('button', { name, exact: true });
const label = (name) => page.getByLabel(name, { exact: true });
const screenshot = async (name) => {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(folder, name + '.png'), fullPage: true });
};
const toPayload = (question) => ({
  id: question.id,
  value: {
    type: question.type,
    ...question.content,
    ...(question.type === 'MATCHING'
      ? { pairs: question.answerKey.pairs }
      : { correctOptionId: question.answerKey.optionId }),
  },
});

try {
  await register(api, 'TEACHER');
  const { classroom, joinCode } = await api('/classrooms', { name: 'Lớp My Sets QA' }, 201);
  await page.goto(origin + '/cms/?portal=teacher');
  await page.getByRole('heading', { name: 'Bộ câu hỏi của tôi', exact: true }).waitFor();
  await label('Tên bộ câu hỏi').fill('Ôn tập My Sets');
  await button('Tạo bộ').click();
  await page.getByRole('heading', { name: 'Ôn tập My Sets', exact: true }).waitFor();

  await label('Số đáp án').selectOption('2');
  await label('Nội dung câu hỏi').fill('2 + 2 bằng bao nhiêu?');
  await label('Đáp án A').fill('4');
  await label('Đáp án B').fill('3');
  await button('Lưu và thêm tiếp').click();
  await page.getByText('Đã lưu câu vào bộ.', { exact: true }).waitFor();

  await label('Loại câu hỏi').selectOption('TRUE_FALSE');
  await label('Nội dung câu hỏi').fill('2 + 2 bằng 4.');
  await button('Lưu và thêm tiếp').click();
  await page.getByRole('button', { name: '2 + 2 bằng 4.', exact: true }).waitFor();

  await label('Loại câu hỏi').selectOption('MATCHING');
  await label('Nội dung câu hỏi').fill('Ghép số với tên');
  for (let index = 1; index <= 3; index++) {
    await label('Cặp ' + index + ' bên trái').fill(['Một', 'Hai', 'Ba'][index - 1]);
    await label('Cặp ' + index + ' bên phải').fill(String(index));
  }
  await button('Lưu câu').click();
  await page.getByRole('button', { name: 'Ghép số với tên', exact: true }).waitFor();
  await screenshot('01-editor');
  await button('Chia sẻ cho lớp').click();
  await label('Lớp My Sets QA').check();
  await button('Lưu và chia sẻ').click();
  await page.getByText('Đã cập nhật bộ cho các lớp đã chọn.', { exact: true }).waitFor();
  await screenshot('02-shared');

  const set = (await api('/cms/my-sets')).sets.find((row) => row.title === 'Ôn tập My Sets');
  assert.equal(set.questions.length, 3);
  const student = await browser.newContext();
  const studentApi = client(student.request);
  await register(studentApi, 'STUDENT');
  await studentApi('/classrooms/join', { code: joinCode });
  const scope = '?classroomId=' + classroom.id;
  const listed = await studentApi('/practice/quiz-sets' + scope);
  assert.deepEqual(
    listed.quizSets.map((row) => row.id),
    [set.id],
  );
  assert.deepEqual(listed.quizSets[0].counts, { MULTIPLE_CHOICE: 1, TRUE_FALSE: 1, MATCHING: 1 });
  const topicList = await studentApi('/topics' + scope);
  const entryTopic = topicList.topics.find((row) => row.id === listed.quizSets[0].topic.id);
  assert.ok(entryTopic.practiceUrl?.startsWith('/practice/?classroomId='));
  const classDetails = await api('/classrooms/' + classroom.id);
  assert.deepEqual(classDetails.quizSets, [{ id: set.id, title: set.title, questionCount: 3 }]);
  await button('Về các bộ').click();
  await page.getByRole('heading', { name: set.title, exact: true }).waitFor();
  await page.getByRole('button', { name: 'Quản lý lớp học ↗', exact: true }).click();
  await button('Lớp My Sets QA').click();
  await page.getByRole('heading', { name: 'Bộ câu hỏi đã chia sẻ', exact: true }).waitFor();
  await page.getByText('Ôn tập My Sets · 3 câu', { exact: true }).waitFor();
  assert.equal(await button('Gắn vào lớp').count(), 0);
  await screenshot('05-classroom-sets');
  await button('Quản lý bộ câu hỏi').click();
  await button('Mở bộ').click();
  if (process.argv.includes('--unity-entry')) {
    const game = await student.newPage();
    game.setDefaultTimeout(120000);
    const initial = game.waitForResponse(
      (r) => r.url().endsWith('/api/v1/topics') && r.status() === 200,
    );
    await game.goto(origin + '/game/');
    await initial;
    await game.waitForTimeout(1300);
    async function click(x, y) {
      const canvas = await game.locator('canvas').boundingBox();
      assert.ok(canvas);
      await game.mouse.click(
        canvas.x + (x * canvas.width) / 1280,
        canvas.y + (y * canvas.height) / 720,
        { delay: 60 },
      );
      await game.waitForTimeout(500);
    }
    const rooms = game.waitForResponse(
      (r) => r.url().endsWith('/api/v1/classrooms') && r.status() === 200,
    );
    await click(756, 141);
    await rooms;
    const topics = game.waitForResponse(
      (r) => r.url().includes('/topics?classroomId=') && r.status() === 200,
    );
    await click(334, 371);
    await topics;
    await game.screenshot({ path: path.join(folder, '06-unity-class.png') });
    const popup = game.waitForEvent('popup');
    await click(334, 317);
    const practice = await popup;
    await practice.getByRole('button', { name: 'Chọn bộ', exact: true }).click();
    await practice.getByRole('button', { name: 'Monster Brawl', exact: true }).click();
    await practice.getByRole('button', { name: 'Chơi Monster Brawl', exact: true }).waitFor();
    assert.equal(
      await practice.getByRole('button', { name: 'Chơi Monster Brawl', exact: true }).isEnabled(),
      true,
    );
    await practice.screenshot({
      path: path.join(folder, '07-unity-to-practice.png'),
      fullPage: true,
    });
    await practice.close();
    await game.close();
  }
  await studentApi('/cms/my-sets', undefined, 403);
  const foreign = await browser.newContext();
  const foreignApi = client(foreign.request);
  await register(foreignApi, 'TEACHER');
  await foreignApi('/cms/my-sets/' + set.id, undefined, 403);

  const runInput = { classroomId: classroom.id, quizSetId: set.id, mode: 'MONSTER_BRAWL' };
  const started = await studentApi('/practice/runs', runInput);
  const snapshot = await studentApi('/practice/runs/' + started.id);
  assert.ok(snapshot.questions.every((q) => q.text === '2 + 2 bằng bao nhiêu?'));
  await button('2 + 2 bằng bao nhiêu?').click();
  await label('Nội dung câu hỏi').fill('Hai cộng hai bằng bao nhiêu?');
  await button('Lưu câu').click();
  await page.getByRole('button', { name: 'Hai cộng hai bằng bao nhiêu?', exact: true }).waitFor();
  assert.deepEqual(
    (await studentApi('/practice/runs/' + started.id)).questions,
    snapshot.questions,
  );
  const beforePublish = await studentApi('/practice/runs', runInput);
  assert.ok(
    (await studentApi('/practice/runs/' + beforePublish.id)).questions.every(
      (q) => q.text === '2 + 2 bằng bao nhiêu?',
    ),
  );
  await api(
    '/cms/my-sets/' + set.id + '/save',
    {
      expectedHash: set.hash,
      title: set.title,
      questions: set.questions.map(toPayload),
    },
    409,
  );

  await button('Chia sẻ cho lớp').click();
  await button('Lưu và chia sẻ').click();
  await page.getByText('Đã cập nhật bộ cho các lớp đã chọn.', { exact: true }).waitFor();
  const afterPublish = await studentApi('/practice/runs', runInput);
  assert.ok(
    (await studentApi('/practice/runs/' + afterPublish.id)).questions.every(
      (q) => q.text === 'Hai cộng hai bằng bao nhiêu?',
    ),
  );

  const current = await api('/cms/my-sets/' + set.id);
  const invalid = current.questions.map(toPayload);
  invalid[0].value.text = 'Không được xuất bản một phần';
  invalid[1].value.text = '';
  const saved = await api('/cms/my-sets/' + set.id + '/save', {
    expectedHash: current.hash,
    title: current.title,
    questions: invalid,
  });
  await api(
    '/cms/my-sets/' + set.id + '/share',
    { expectedHash: saved.hash, classroomIds: [classroom.id] },
    422,
  );
  const stillPublished = await studentApi('/practice/runs', runInput);
  assert.ok(
    (await studentApi('/practice/runs/' + stillPublished.id)).questions.every(
      (q) => q.text === 'Hai cộng hai bằng bao nhiêu?',
    ),
  );

  // Restore valid draft, reorder and publish, then remove all class shares.
  const restored = await api('/cms/my-sets/' + set.id + '/save', {
    expectedHash: saved.hash,
    title: current.title,
    questions: [...current.questions].reverse().map(toPayload),
  });
  assert.deepEqual(
    restored.questions.map((q) => q.id),
    current.questions.map((q) => q.id).reverse(),
  );
  const shared = await api('/cms/my-sets/' + set.id + '/share', {
    expectedHash: restored.hash,
    classroomIds: [classroom.id],
  });
  const retired = await api('/cms/my-sets/' + set.id + '/share', {
    expectedHash: shared.hash,
    classroomIds: [],
  });
  assert.deepEqual((await studentApi('/practice/quiz-sets' + scope)).quizSets, []);
  assert.deepEqual(retired.sharedClassIds, []);

  // A legacy topic with two sets must be copied before entering the new editor.
  const raw = (await api('/cms/content')).quizSets.find((row) => row.id === set.id);
  await api('/cms/quiz-sets', { topicId: raw.topicId, title: 'Sibling QA', questionIds: [] });
  const legacy = await api('/cms/my-sets/' + set.id);
  assert.equal(legacy.dedicated, false);
  await api(
    '/cms/my-sets/' + set.id + '/share',
    { expectedHash: legacy.hash, classroomIds: [classroom.id] },
    409,
  );
  const copy = await api('/cms/my-sets/' + set.id + '/copy', {
    id: randomUUID(),
    expectedHash: legacy.hash,
  });
  assert.equal(copy.dedicated, true);
  assert.equal(copy.questions.length, 3);
  assert.ok(copy.questions.every((q) => !legacy.questions.some((old) => old.id === q.id)));

  const learner = await student.newPage();
  await learner.goto(origin + '/practice/');
  await learner.getByRole('button', { name: 'Chọn lớp', exact: true }).click();
  await learner.getByText('Chưa có bộ câu hỏi nào được chia sẻ trong lớp này.').waitFor();
  const final = await api('/cms/my-sets/' + copy.id + '/share', {
    expectedHash: copy.hash,
    classroomIds: [classroom.id],
  });
  await learner.reload();
  await learner.getByRole('button', { name: 'Chọn bộ', exact: true }).click();
  await learner.getByRole('button', { name: 'Monster Brawl', exact: true }).click();
  assert.equal(
    await learner.getByRole('button', { name: 'Chơi Monster Brawl', exact: true }).isEnabled(),
    true,
  );
  await learner.getByRole('button', { name: 'Knowledge Defense', exact: true }).click();
  assert.equal(
    await learner.getByRole('button', { name: 'Chơi Knowledge Defense', exact: true }).isEnabled(),
    true,
  );
  await learner.screenshot({ path: path.join(folder, '03-student.png'), fullPage: true });
  await button('Về các bộ').click();
  await page.getByRole('heading', { name: copy.title, exact: true }).waitFor();
  await screenshot('04-library');
  const bulk = await api('/cms/my-sets', { id: randomUUID(), title: 'Bộ nháp dài QA' });
  const longQuestions = Array.from({ length: 12 }, () => ({
    id: randomUUID(),
    value: {
      type: 'MULTIPLE_CHOICE',
      text: 'Câu dài '.repeat(500),
      explanation: 'Giải thích '.repeat(300),
      options: [
        { id: 'a', text: 'Đúng' },
        { id: 'b', text: 'Sai' },
      ],
      correctOptionId: 'a',
    },
  }));
  assert.ok(Buffer.byteLength(JSON.stringify(longQuestions)) > 65536);
  const longSaved = await api('/cms/my-sets/' + bulk.id + '/save', {
    expectedHash: bulk.hash,
    title: bulk.title,
    questions: longQuestions,
  });
  assert.equal(longSaved.questions.length, 12);
  assert.deepEqual(errors, []);
  writeFileSync(
    path.join(folder, 'result.json'),
    JSON.stringify(
      {
        passed: true,
        unityEntry: process.argv.includes('--unity-entry'),
        threeQuestionTypes: true,
        oneActionPublishAndShare: true,
        privateDraft: true,
        pinnedActiveRun: true,
        staleSaveRejected: true,
        invalidPublishAtomic: true,
        reorder: true,
        withdrawSharing: true,
        legacyCopy: true,
        studentSeesSharedSet: true,
        studentCannotEdit: true,
        otherTeacherCannotRead: true,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  console.log('MY_SETS_BROWSER_PASS');
} catch (error) {
  console.error('My Sets browser errors', errors);
  await screenshot('failure').catch(() => {});
  throw error;
} finally {
  await browser.close();
}
