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
  process.env.PRACTICE_EVIDENCE_DIR ?? '../production/qa/evidence/student-practice',
);
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
const errors = [];
const core = [];
const arcade = [];
const unityLog = [];
const studentPage = await browser.newPage({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: path.join(folder, 'video'), size: { width: 1280, height: 720 } },
});
const studentVideo = studentPage.video();
studentPage.on('dialog', (dialog) =>
  dialog.message().startsWith('Bắt đầu lượt mới') ? dialog.accept() : dialog.dismiss(),
);
studentPage.on('pageerror', (error) => errors.push(error.message));
studentPage.on('console', (message) => {
  if (/^(MB_|KD_)/.test(message.text())) unityLog.push(message.text());
});

function access(context) {
  let token;
  return async (url, data, status = 200) => {
    if (data !== undefined && !token)
      token = (await context.get(origin + '/api/v1/auth/csrf').then((result) => result.json()))
        .csrfToken;
    const result =
      data === undefined
        ? await context.get(origin + '/api/v1' + url)
        : await context.post(origin + '/api/v1' + url, {
            headers: { 'X-CSRF-Token': token },
            data,
          });
    const json = await result.json();
    assert.equal(result.status(), status, url + ' ' + JSON.stringify(json.error ?? ''));
    if (json.csrfToken) token = json.csrfToken;
    return json;
  };
}

async function account(api, role, displayName) {
  const credentials = { username: 'practice-' + randomUUID().slice(0, 16), password: randomUUID() };
  await api('/auth/register', { ...credentials, role, displayName }, 201);
  await api('/auth/login', credentials);
  return credentials;
}

async function prepare(api) {
  await account(api, 'TEACHER', 'Giáo viên luyện tập');
  const topic = await api('/cms/topics', { title: 'Toán luyện tập', sortOrder: 1 });
  await api('/cms/topics/' + topic.id + '/publish', {});
  const { classroom, joinCode } = await api('/classrooms', { name: 'Lớp luyện tập QA' }, 201);
  const questionIds = [];
  for (const [type, count] of [
    ['MULTIPLE_CHOICE', 10],
    ['TRUE_FALSE', 10],
    ['MATCHING', 5],
  ]) {
    for (let i = 0; i < count; i++) {
      const options =
        type === 'TRUE_FALSE'
          ? [
              { id: 'true', text: 'Đúng' },
              { id: 'false', text: 'Sai' },
            ]
          : [
              { id: 'a', text: '4' },
              { id: 'b', text: '3' },
            ];
      const left = ['Một', 'Hai', 'Ba'].map((text, j) => ({ id: 'l' + j, text }));
      const right = ['1', '2', '3'].map((text, j) => ({ id: 'r' + j, text }));
      const fields =
        type === 'MATCHING'
          ? { left, right, pairs: left.map((row, j) => ({ leftId: row.id, rightId: right[j].id })) }
          : { options, correctOptionId: type === 'TRUE_FALSE' ? 'true' : 'a' };
      const question = await api('/cms/questions', {
        type,
        text:
          type === 'MATCHING'
            ? 'Nối chữ với số ' + (i + 1)
            : (type === 'TRUE_FALSE' ? '2 + 2 bằng 4. Mục ' : '2 + 2 bằng bao nhiêu? Mục ') +
              (i + 1),
        explanation: 'Giải thích luyện tập QA.',
        ...fields,
      });
      await api('/cms/questions/' + question.id + '/publish', { version: 1 });
      questionIds.push(question.id);
    }
  }
  const quizSet = await api('/cms/quiz-sets', {
    topicId: topic.id,
    title: 'Bộ câu hỏi giáo viên QA',
    questionIds,
  });
  const cms = await api('/cms/content');
  await api('/cms/quiz-sets/' + quizSet.id + '/publish', {
    expectedHash: cms.quizSets.find((row) => row.id === quizSet.id).draftHash,
  });
  await api('/classrooms/' + classroom.id + '/topics', { topicId: topic.id, enabled: true });
  return { classroom, joinCode, quizSet };
}

const button = (name) => studentPage.getByRole('button', { name, exact: true });
const screenshot = (name) =>
  studentPage.screenshot({ path: path.join(folder, name + '.png'), fullPage: true });

async function playBrowser(label, count, match) {
  await button('Chơi ' + label).click();
  for (let i = 0; i < count; i++) {
    if (match) {
      for (const [left, right] of [
        ['Một', '1'],
        ['Hai', '2'],
        ['Ba', '3'],
      ])
        await studentPage.getByLabel(left, { exact: true }).selectOption({ label: right });
      await button('Nộp cặp').click();
    } else {
      await button(label === 'Classic Quiz' ? '4' : 'Đúng').click();
    }
    await studentPage.getByText('Chính xác!', { exact: true }).waitFor();
    await button('Tiếp tục').click();
  }
  const total = count * (match ? 3 : 1);
  await studentPage
    .getByText(total + '/' + total + (match ? ' cặp đúng' : ' câu đúng'), { exact: true })
    .waitFor();
  core.push({ label, total });
  if (label !== 'Classic Quiz') {
    await button('Trở về bộ câu hỏi').click();
    return;
  }
  const replay = studentPage.waitForResponse(
    (r) => r.url().endsWith('/practice/runs') && r.request().method() === 'POST',
  );
  await button('Chơi lại bộ này').click();
  assert.equal((await replay).status(), 200);
  await studentPage.getByRole('heading', { name: 'Câu 1/10', exact: true }).waitFor();
  await button('Trở về bộ câu hỏi').click();
}

async function playArcade(label, slug, coordinates) {
  await button('Chơi ' + label).click();
  await studentPage.waitForURL('**/practice/' + slug + '/?run=*');
  const id = new URL(studentPage.url()).searchParams.get('run');
  const run = await studentPage.request
    .get(origin + '/api/v1/practice/runs/' + id)
    .then((r) => r.json());
  assert.equal(run.title, 'Bộ câu hỏi giáo viên QA');
  assert.ok(run.questions.every((item) => !('answerKey' in item) && !('optionId' in item)));
  await studentPage.locator('#status').waitFor({ state: 'hidden', timeout: 120000 });
  await waitForCanvasButton(coordinates.probe, coordinates.start[1]);
  await studentPage.mouse.click(...coordinates.start);
  await waitForCanvasButton(coordinates.x - 110, coordinates.y);
  await screenshot(slug + '-teacher-question');
  const click = async (x, y) => {
    await studentPage.mouse.click(x, y, { delay: 75 });
    await studentPage.mouse.move(15, 712);
    await studentPage.waitForTimeout(350);
  };
  const primary = () => click(...coordinates.start);
  async function answer(index) {
    const answerIndex = run.questions[index].options.findIndex((option) => option.text === '4');
    await waitForCanvasButton(coordinates.probe, coordinates.y);
    const feedback = studentPage
      .waitForResponse((r) => r.url().endsWith('/answers') && r.request().method() === 'POST')
      .then((response) => ({ status: response.status() }));
    await click(coordinates.x, coordinates.y + coordinates.step * answerIndex);
    const reply = await feedback;
    assert.equal(reply.status, 200);
    const saved = await studentPage.request
      .get(origin + '/api/v1/practice/runs/' + id)
      .then((response) => response.json());
    assert.equal(saved.feedback[index].correct, true);
    await waitForCanvasButton(coordinates.probe, coordinates.start[1]);
    if (index === 0) await screenshot(slug + '-feedback');
    await primary();
  }
  if (slug === 'knowledge-defense') {
    for (let wave = 0; wave < 3; wave++) {
      for (let index = wave * 3; index < (wave + 1) * 3; index++) await answer(index);
      await waitForCanvasButton(875, 281);
      if (wave === 0) {
        await click(177, 382);
        await studentPage.waitForTimeout(220);
        await click(338, 357);
      } else if (wave === 1) {
        await click(1030, 375);
        await studentPage.waitForTimeout(220);
        await click(344, 481);
        await studentPage.waitForTimeout(220);
        await click(177, 382);
        await studentPage.waitForTimeout(220);
        await click(1030, 497);
      } else {
        await click(1030, 294);
        await studentPage.waitForTimeout(220);
        await click(453, 490);
        await studentPage.waitForTimeout(220);
        await click(338, 357);
        await studentPage.waitForTimeout(220);
        await click(1030, 497);
      }
      await studentPage.waitForTimeout(250);
      await primary();
    }
    await waitForLog(/^KD_RESULT won correct=9 answered=9 waves=3/);
  } else {
    for (let index = 0; index < 3; index++) {
      await answer(index);
      await waitForCanvasButton(952, 333);
      await click(1062, 333);
    }
    await waitForLog(/^MB_RESULT won correct=3 answered=3/);
  }
  await screenshot(slug + '-complete');
  const returnY = slug === 'knowledge-defense' ? 559 : 531;
  await studentPage.mouse.click(coordinates.start[0], returnY, { delay: 75 });
  await studentPage.waitForURL('**/practice/?classroomId=*&quizSetId=*');
  const returned = new URL(studentPage.url()).searchParams;
  assert.equal(returned.get('classroomId'), run.classroomId);
  assert.equal(returned.get('quizSetId'), run.quizSetId);
  await studentPage.getByRole('heading', { name: run.title, exact: true }).waitFor();
  await button('Chơi ' + label).waitFor();
  await screenshot(slug + '-returned-to-set');
  arcade.push({
    label,
    questions: run.questions.length,
    gradedByServer: true,
    won: true,
    returnToSameSet: true,
  });
}

async function waitForLog(pattern) {
  const deadline = Date.now() + 65000;
  while (Date.now() < deadline) {
    if (unityLog.some((line) => pattern.test(line))) return;
    await studentPage.waitForTimeout(400);
  }
  throw new Error('Missing Unity result ' + pattern + ' ' + JSON.stringify(unityLog.slice(-5)));
}

async function waitForCanvasButton(x, y) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    const shot = await studentPage.screenshot({ clip: { x, y: y - 4, width: 1, height: 9 } });
    const purple = await studentPage.evaluate(async (png) => {
      const response = await fetch('data:image/png;base64,' + png);
      const bitmap = await createImageBitmap(await response.blob());
      const canvas = new OffscreenCanvas(1, 9);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      const pixels = ctx.getImageData(0, 0, 1, 9).data;
      let matches = 0;
      for (let index = 0; index < pixels.length; index += 4) {
        const [r, g, b] = pixels.subarray(index, index + 3);
        if (r >= 60 && r <= 95 && g >= 48 && g <= 75 && b >= 145 && b <= 180) matches++;
      }
      return matches >= 3;
    }, shot.toString('base64'));
    if (purple) return;
    await studentPage.waitForTimeout(300);
  }
  throw new Error('Unity button not visible at ' + x + ',' + y);
}

try {
  const teacherContext = await browser.newContext({
    recordVideo: { dir: path.join(folder, 'video'), size: { width: 1280, height: 720 } },
  });
  const teacherApi = access(teacherContext.request);
  const fixture = await prepare(teacherApi);
  const studentContext = studentPage.context();
  const studentApi = access(studentContext.request);
  await account(studentApi, 'STUDENT', 'Học sinh luyện tập');
  const before = await studentApi('/history');
  const progressBefore = await studentApi('/me/progress');
  await studentPage.goto(origin + '/practice/');
  await studentPage.getByLabel('Mã lớp').fill(fixture.joinCode);
  await button('Tham gia').click();
  await button('Chọn lớp').click();
  await button('Chọn bộ').click();
  await screenshot('mode-selector');
  await playBrowser('Classic Quiz', 10, false);
  await playBrowser('Đúng / Sai', 10, false);
  await playBrowser('Ghép cặp', 5, true);
  await playArcade('Knowledge Defense', 'knowledge-defense', {
    start: [1030, 624],
    x: 1030,
    y: 324,
    step: 58,
    probe: 875,
  });
  await playArcade('Monster Brawl', 'monster-brawl', {
    start: [1062, 589],
    x: 1062,
    y: 309,
    step: 55,
    probe: 920,
  });
  assert.deepEqual(await studentApi('/history'), before);
  assert.deepEqual(await studentApi('/me/progress'), progressBefore);
  const report = await teacherApi('/classrooms/' + fixture.classroom.id);
  assert.equal(report.report.completedAttempts, 0);
  const setup = {
    classroomId: fixture.classroom.id,
    quizSetId: fixture.quizSet.id,
    mode: 'MONSTER_BRAWL',
  };
  const first = await studentApi('/practice/runs', setup);
  const run = await studentApi('/practice/runs/' + first.id);
  const answer = {
    index: 0,
    optionId: run.questions[0].options.find((option) => option.text === '4').id,
  };
  const answerUrl = '/practice/runs/' + first.id + '/answers';
  const correct = await studentApi(answerUrl, answer);
  assert.deepEqual(await studentApi(answerUrl, answer), correct);
  assert.equal((await studentApi('/practice/runs', setup)).id === first.id, false);
  const prior = await studentApi('/practice/runs/' + first.id);
  assert.equal(prior.status, 'ABANDONED');
  const practiceHistory = await studentApi('/practice/history');
  const practiceReport = await teacherApi('/practice/reports?quizSetId=' + fixture.quizSet.id);
  assert.equal(practiceHistory.runs.filter((row) => row.status === 'ANSWERED').length, 5);
  assert.equal(practiceReport.summary.completedAnswerRuns, 5);
  assert.equal(practiceReport.summary.correctUnits, 47);
  assert.equal(practiceReport.summary.totalUnits, 47);
  assert.equal(practiceReport.summary.accuracy, 100);
  assert.deepEqual(
    practiceHistory.runs.map((row) => row.id).sort(),
    practiceReport.runs.map((row) => row.id).sort(),
  );
  await studentApi('/practice/reports', undefined, 403);
  const teacherPage = await teacherContext.newPage();
  await teacherPage.goto(origin + '/cms/');
  await teacherPage.getByRole('button', { name: 'History', exact: true }).click();
  await teacherPage.getByRole('heading', { name: 'Báo cáo Chơi tự chọn', exact: true }).waitFor();
  await teacherPage.getByText(/5 lượt đã trả lời đủ/).waitFor();
  await teacherPage.getByLabel('Minigame', { exact: true }).selectOption('MATCHING_PAIRS');
  const filtered = teacherPage.waitForResponse(
    (r) => r.url().includes('/practice/reports?') && r.url().includes('mode=MATCHING_PAIRS'),
  );
  await teacherPage.getByRole('button', { name: 'Lọc kết quả', exact: true }).click();
  assert.equal((await filtered).status(), 200);
  await teacherPage.getByText(/1 lượt đã trả lời đủ/).waitFor();
  assert.equal(
    await teacherPage.getByRole('row').filter({ hasText: 'Bộ câu hỏi giáo viên QA' }).count(),
    1,
  );
  await teacherPage.screenshot({
    path: path.join(folder, 'teacher-practice-history.png'),
    fullPage: true,
  });
  const teacherVideo = teacherPage.video();
  const teacherSave = teacherVideo?.saveAs(path.join(folder, 'teacher-history.webm'));
  await teacherPage.close();
  if (teacherSave) await teacherSave;
  await studentPage.goto(origin + '/cms/#student/home');
  await studentPage.getByText('Lịch sử Chơi tự chọn', { exact: true }).click();
  await studentPage
    .getByRole('heading', { name: 'Lịch sử luyện tập của tôi', exact: true })
    .waitFor();
  await studentPage.getByRole('row').filter({ hasText: 'Ghép cặp' }).waitFor();
  await studentPage.screenshot({
    path: path.join(folder, 'student-practice-history.png'),
    fullPage: true,
  });
  assert.deepEqual(errors, []);
  const studentSave = studentVideo?.saveAs(path.join(folder, 'practice-five-games.webm'));
  await studentPage.context().close();
  if (studentSave) await studentSave;
  writeFileSync(
    path.join(folder, 'browser-result.json'),
    JSON.stringify(
      {
        passed: true,
        core,
        arcade,
        historyUnchanged: true,
        durablePracticeHistory: true,
        practiceCompletedRuns: 5,
        correctUnits: 47,
        classCompletedAttempts: report.report.completedAttempts,
        replay: true,
      },
      null,
      2,
    ),
  );
  console.log('STUDENT_PRACTICE_BROWSER_PASS');
} catch (error) {
  console.error('PRACTICE_BROWSER_FAILURE ' + error.message);
  writeFileSync(path.join(folder, 'browser-failure.txt'), String(error.stack));
  await screenshot('failure').catch(() => {});
  throw error;
} finally {
  await browser.close();
}
