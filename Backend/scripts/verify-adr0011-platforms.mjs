import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const origin = 'http://localhost:3101';
const folder = path.resolve('../production/qa/evidence/classroom-mvp-local');
const fixtureFile = '.runtime/classroom-mvp-fixture.json';
const modes = ['CLASSIC_QUIZ', 'TRUE_FALSE', 'MATCHING_PAIRS'];
const titles = ['Nhận biết mẫu số', 'Kiểm tra phân số', 'Ghép phân số'];
fs.mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
const errors = [];

async function newPage() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(25_000);
  page.on('pageerror', (error) => errors.push(error.message));
  return page;
}
async function register(page, role, name) {
  const credentials = { username: 'adr11-' + randomUUID().slice(0, 12), password: randomUUID() };
  await page.goto(origin + '/cms/?register=' + role.toLowerCase());
  await page.locator('#cms-login button').waitFor();
  await page.getByLabel('Vai trò đăng ký').selectOption(role);
  await page.getByLabel('Tên hiển thị').fill(name);
  await page.getByLabel('Tên đăng nhập mới').fill(credentials.username);
  await page.getByLabel('Mật khẩu mới', { exact: true }).fill(credentials.password);
  await page.getByLabel('Xác nhận mật khẩu').fill(credentials.password);
  const response = page.waitForResponse(
    (r) => r.url().endsWith('/auth/register') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Tạo tài khoản', exact: true }).click();
  assert.equal((await response).status(), 201);
  await page.getByText(/Đã tạo tài khoản/).waitFor();
  return credentials;
}
async function teacherLogin(page, credentials) {
  await page.goto(origin + '/cms/?portal=teacher');
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(credentials.username);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(credentials.password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await page.getByRole('heading', { name: 'Không gian làm việc của giáo viên' }).waitFor();
}
async function seedPublishedLesson(page) {
  const csrf = await (await page.request.get(origin + '/api/v1/auth/csrf')).json();
  async function invoke(route, body) {
    const url = origin + '/api/v1/cms' + route;
    const response =
      body === undefined
        ? await page.request.get(url)
        : await page.request.post(url, { headers: { 'X-CSRF-Token': csrf.csrfToken }, data: body });
    assert.equal(response.status(), 200, route);
    return response.json();
  }
  async function save(route, action) {
    const pending = page.waitForResponse(
      (r) => r.url().endsWith('/cms' + route) && r.request().method() === 'POST',
    );
    await action();
    const response = await pending;
    assert.ok(response.ok(), route + ' HTTP ' + response.status());
    return response.json();
  }
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('Chủ đề và bài học').click();
  await page.getByLabel('Tên chủ đề', { exact: true }).fill('Phân số trong lớp');
  const topic = await save('/topics', () => button('Tạo chủ đề nháp').click());
  await page.getByLabel('Chủ đề đang soạn').selectOption(topic.id);
  await save('/topics/' + topic.id + '/publish', () => button('Xuất bản chủ đề').click());
  await page.getByLabel('Tên chương', { exact: true }).fill('Phân số');
  const unit = await save('/units', () => button('Tạo chương nháp').click());
  await save('/units/' + unit.id + '/publish', () => button('Xuất bản chương').click());
  const matchingAnswers = [];
  const levels = [];
  for (const [index, mode] of modes.entries()) {
    const questionIds = [];
    for (let i = 1; i <= (index === 2 ? 5 : 10); i++) {
      const text =
        index === 2
          ? 'Ghép phân số bảng ' + i
          : index === 1
            ? i + '/12 có mẫu số là 12.'
            : i + '/12 có mẫu số là số nào?';
      let rules;
      if (index === 2) {
        const numbers = [i, i + 1, i + 2];
        const left = numbers.map((n, j) => ({ id: 'L' + j, text: n + '/12' }));
        const right = numbers.map((n, j) => ({ id: 'R' + j, text: 'Tử số ' + n }));
        const pairs = left.map((card, j) => ({ leftId: card.id, rightId: right[j].id }));
        rules = { type: 'MATCHING', left, right, pairs };
        left.forEach((card, j) =>
          matchingAnswers.push({ boardText: text, leftText: card.text, rightText: right[j].text }),
        );
      } else if (index === 1) {
        rules = {
          type: 'TRUE_FALSE',
          options: [
            { id: 'true', text: 'Đúng' },
            { id: 'false', text: 'Sai' },
          ],
          correctOptionId: 'true',
        };
      } else {
        rules = {
          options: [
            { id: 'a', text: '12' },
            { id: 'b', text: String(i) },
          ],
          correctOptionId: 'a',
        };
      }
      const question = await invoke('/questions', {
        text,
        explanation: 'Đọc tử số và mẫu số.',
        ...rules,
      });
      await invoke('/questions/' + question.id + '/publish', { version: 1 });
      questionIds.push(question.id);
    }
    const title = titles[index];
    const set = await invoke('/quiz-sets', { topicId: topic.id, title, questionIds });
    const saved = (await invoke('/content')).quizSets.find((item) => item.id === set.id);
    const revision = await invoke('/quiz-sets/' + set.id + '/publish', {
      expectedHash: saved.draftHash,
    });
    await page
      .getByRole('navigation', { name: 'Quản lý nội dung' })
      .getByRole('button', { name: 'Tải lại', exact: true })
      .click();
    await button('Bài học mới').click();
    await page.getByLabel('Chương của bài').selectOption(unit.id);
    await page.getByLabel('Tên bài học').fill(title);
    await page.getByLabel('Thứ tự bài').fill(String(index + 1));
    await page.getByLabel('Loại minigame').selectOption(mode);
    await page.getByLabel('Quiz Set đã xuất bản').selectOption(revision.id);
    const level = await save('/levels', () => button('Lưu nháp bài học').click());
    await button('Xem trước bài học').click();
    const preview = page.getByRole('region', { name: 'Xem trước bài học' });
    await preview.getByRole('heading', { name: title, exact: true }).waitFor();
    await preview.getByRole('list', { name: index === 2 ? 'Thẻ bên trái' : 'Phương án' }).waitFor();
    await preview.screenshot({ path: path.join(folder, 'cms-preview-' + mode + '.png') });
    await save('/levels/' + level.id + '/publish', () => button('Xuất bản bài học').click());
    levels.push({ id: level.id, mode });
  }
  return { topicId: topic.id, levels, matchingAnswers };
}
async function prepare() {
  const page = await newPage();
  const teacher = await register(page, 'TEACHER', 'Giáo viên QA');
  await teacherLogin(page, teacher);
  const lesson = await seedPublishedLesson(page);
  await page
    .getByRole('navigation', { name: 'Quản lý nội dung' })
    .getByRole('button', { name: 'Tải lại', exact: true })
    .click();
  await page.getByRole('button', { name: 'Lớp học', exact: true }).click();
  await page.getByLabel('Tên lớp').fill('Lớp phân số QA');
  const classCreated = page.waitForResponse(
    (r) => r.url().endsWith('/classrooms') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Tạo lớp', exact: true }).click();
  const response = await classCreated;
  assert.equal(response.status(), 201);
  const created = await response.json();
  assert.equal((await page.getByTestId('join-code').textContent()).trim(), created.joinCode);
  await page.getByLabel('Chủ đề đã xuất bản').selectOption(lesson.topicId);
  await page.getByRole('button', { name: 'Gắn vào lớp' }).click();
  await page.getByRole('button', { name: 'Bỏ chia sẻ' }).waitFor();
  // Clear the single-use displayed code before the screenshot.
  await page.getByRole('button', { name: 'Lớp phân số QA', exact: true }).click();
  await page.getByTestId('join-code').waitFor({ state: 'hidden' });
  await page.screenshot({ path: path.join(folder, '01-cms-classroom.png'), fullPage: true });
  const students = {};
  for (const platform of ['windows', 'webgl']) {
    const studentPage = await newPage();
    students[platform] = await register(studentPage, 'STUDENT', 'Học sinh ' + platform);
    await studentPage.context().close();
  }
  fs.writeFileSync(
    fixtureFile,
    JSON.stringify({
      teacher,
      students,
      ...lesson,
      classroomId: created.classroom.id,
      classCode: created.joinCode,
    }),
  );
  for (const [index, level] of lesson.levels.entries()) {
    fs.writeFileSync(
      '.runtime/classroom-mvp-windows-' + index + '.json',
      JSON.stringify({
        topicId: lesson.topicId,
        levelId: level.id,
        matchingAnswers: lesson.matchingAnswers,
        DEMO_USERNAME: students.windows.username,
        DEMO_PASSWORD: students.windows.password,
        classCode: created.joinCode,
        apiRoot: origin + '/api/v1',
      }),
    );
  }
  assert.deepEqual(errors, []);
  console.log('ADR0011_CMS_CREATE_AND_SHARE_PASS');
}

async function webgl(fixture) {
  const page = await newPage();
  await page.addInitScript(() => {
    window.__qaReplies = [];
    const original = window.fetch.bind(window);
    window.fetch = async (...args) => {
      const response = await original(...args);
      if (/\/api\/v1\//.test(response.url)) {
        const data = await response
          .clone()
          .json()
          .catch(() => null);
        window.__qaReplies.push({ url: response.url, status: response.status, data });
      }
      return response;
    };
  });
  async function click(x, y) {
    const canvas = await page.locator('canvas').boundingBox();
    assert.ok(canvas);
    await page.mouse.click(
      canvas.x + (x * canvas.width) / 1280,
      canvas.y + (y * canvas.height) / 720,
    );
  }
  async function input(x, y, value) {
    await click(x, y);
    await page.waitForTimeout(250);
    await page.keyboard.press('Control+A', { delay: 150 });
    await page.keyboard.type(value, { delay: 30 });
  }
  const cursor = () => page.evaluate(() => window.__qaReplies.length);
  async function read(route, before, status = 200) {
    await page.waitForFunction(
      ({ route, before, status }) =>
        window.__qaReplies
          .slice(before)
          .some((reply) => reply.url.includes(route) && reply.status === status),
      { route, before, status },
    );
    return page.evaluate(
      ({ route, before, status }) =>
        window.__qaReplies
          .slice(before)
          .find((reply) => reply.url.includes(route) && reply.status === status).data,
      { route, before, status },
    );
  }
  async function perform(route, action) {
    const before = await cursor();
    await action();
    const data = await read(route, before);
    await page.waitForTimeout(350);
    return data;
  }
  async function login() {
    await input(640, 316, fixture.students.webgl.username);
    await input(640, 416, fixture.students.webgl.password);
    const curriculum = await perform('/api/v1/topics', () => click(640, 565));
    assert.ok(curriculum.topics.length > 0);
    assert.ok(curriculum.topics.every((item) => item.id !== fixture.topicId));
  }
  try {
    page.setDefaultTimeout(120_000);
    await page.goto(origin + '/game/qa.html');
    await read('/auth/me', 0, 401);
    await page.waitForTimeout(1000);
    const registration = page.waitForEvent('popup', { timeout: 15_000 });
    await click(1100, 402);
    const popup = await registration;
    await popup.getByRole('heading', { name: 'Tạo tài khoản', exact: true }).waitFor();
    assert.equal(await popup.getByLabel('Vai trò đăng ký').inputValue(), 'STUDENT');
    await popup.close();
    await login();
    const empty = await perform('/api/v1/classrooms', () => click(756, 141));
    assert.equal(empty.classrooms.length, 0);
    await input(200, 204, fixture.classCode);
    const joinCursor = await cursor();
    await click(498, 204);
    const joined = await read('/classrooms/join', joinCursor);
    assert.equal(joined.classroom.id, fixture.classroomId);
    await page.waitForTimeout(650);
    await page.screenshot({ path: path.join(folder, '02-webgl-my-classes.png') });
    const listed = await perform('/topics?classroomId=', () => click(334, 371));
    assert.equal(listed.topics[0].id, fixture.topicId);
    const resultPath = await perform('/units?classroomId=', () => click(334, 317));
    assert.deepEqual(
      resultPath.units[0].levels.map((level) => level.id),
      fixture.levels.map((level) => level.id),
    );
    assert.deepEqual(
      resultPath.units[0].levels.map((level) => level.isUnlocked),
      [true, false, false],
    );
    await page.screenshot({ path: path.join(folder, 'webgl-initial-locks.png') });
    await click(620, 260);
    await page.waitForTimeout(350);
    const results = [];
    for (const [index, level] of fixture.levels.entries()) {
      const matching = level.mode === 'MATCHING_PAIRS';
      const before = await cursor();
      const session = await perform('/api/v1/game-sessions', () => click(640, 495));
      assert.equal(session.gameMode, level.mode);
      assert.equal(session.totalItems, matching ? 5 : 10);
      let item = await read('/current-item', before);
      for (let itemIndex = 0; itemIndex < session.totalItems; itemIndex++) {
        if (itemIndex === 0)
          await page.screenshot({ path: path.join(folder, 'webgl-play-' + level.mode + '.png') });
        const answer = await perform('/submissions', async () => {
          if (!matching) {
            await click(340, 482);
            return;
          }
          for (const [left, card] of item.left.entries()) {
            const expected = fixture.matchingAnswers.find(
              (entry) => entry.boardText === item.text && entry.leftText === card.text,
            );
            assert.ok(expected);
            const right = item.right.findIndex(
              (candidate) => candidate.text === expected.rightText,
            );
            assert.ok(right >= 0);
            await click(278, 334 + 52 * left);
            await click(1002, 334 + 52 * right);
          }
          await click(1040, 661);
        });
        assert.equal(answer.correct, true);
        if (itemIndex + 1 < session.totalItems)
          item = await perform('/current-item', () => click(640, matching ? 635 : 588));
      }
      const result = await perform('/finish', () => click(640, matching ? 635 : 588));
      assert.equal(result.sessionId, session.id);
      assert.equal(result.stars, 3);
      assert.equal(result.totalUnits, matching ? 15 : 10);
      assert.equal(result.correctUnits, result.totalUnits);
      results.push({ ...result, mode: level.mode });
      await page.screenshot({ path: path.join(folder, 'webgl-result-' + level.mode + '.png') });
      if (index + 1 < fixture.levels.length) {
        await click(460, 585);
        await page.waitForTimeout(650);
      }
    }
    const logout = await page.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json());
    assert.equal(
      (
        await page.request.post(origin + '/api/v1/auth/logout', {
          headers: { 'X-CSRF-Token': logout.csrfToken },
          data: {},
        })
      ).status(),
      200,
    );
    await page.reload();
    await read('/auth/me', 0, 401);
    await page.waitForTimeout(1000);
    await login();
    const persisted = await perform('/api/v1/classrooms', () => click(756, 141));
    assert.ok(persisted.classrooms.some((item) => item.id === fixture.classroomId));
    await perform('/topics?classroomId=', () => click(334, 371));
    const completed = await perform('/units?classroomId=', () => click(334, 317));
    assert.deepEqual(
      completed.units[0].levels.map((level) => level.isUnlocked),
      [true, true, true],
    );
    await page.screenshot({ path: path.join(folder, 'webgl-path-after-relogin.png') });
    assert.deepEqual(errors, []);
    fs.writeFileSync(
      path.join(folder, 'webgl-result.json'),
      JSON.stringify(
        {
          results,
          initialLocks: [true, false, false],
          unlockedAfterRelogin: [true, true, true],
          membershipAfterRelogin: true,
        },
        null,
        2,
      ),
    );
    console.log('ADR0011_WEBGL_CLASS_PLAY_PASS');
  } catch (error) {
    await page.screenshot({ path: path.join(folder, 'webgl-failure.png') }).catch(() => {});
    throw error;
  }
}

async function reports(fixture) {
  const page = await newPage();
  await teacherLogin(page, fixture.teacher);
  await page.getByRole('button', { name: 'Lớp học', exact: true }).click();
  await page.getByRole('button', { name: 'Lớp phân số QA', exact: true }).click();
  await page.getByRole('heading', { name: 'Thành viên (2)' }).waitFor();
  await page.waitForFunction(
    () => document.querySelector('[data-testid="completed-attempts"]')?.textContent === '6',
  );
  const details = await page.request
    .get(origin + '/api/v1/classrooms/' + fixture.classroomId)
    .then((r) => r.json());
  assert.equal(details.report.learnersWithCompletedAttempts, 2);
  assert.equal(details.report.completedAttempts, 6);
  assert.equal(details.report.averageAccuracy, 100);
  const platformResults = {};
  for (const platform of ['windows', 'webgl']) {
    const readResult = (file) => JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8'));
    const expected =
      platform === 'windows'
        ? fixture.levels.map((_, index) => readResult('windows-' + index + '/windows-result.json'))
        : readResult('webgl-result.json').results;
    const context = await browser.newContext();
    try {
      const api = origin + '/api/v1';
      const token = await context.request.get(api + '/auth/csrf').then((r) => r.json());
      const authenticated = await context.request.post(api + '/auth/login', {
        headers: { 'X-CSRF-Token': token.csrfToken },
        data: fixture.students[platform],
      });
      assert.equal(authenticated.status(), 200);
      const history = await context.request.get(api + '/history').then((r) => r.json());
      const progress = await context.request
        .get(api + '/me/progress?classroomId=' + fixture.classroomId)
        .then((r) => r.json());
      platformResults[platform] = fixture.levels.map((level, index) => {
        const observed = expected[index];
        const total = level.mode === 'MATCHING_PAIRS' ? 15 : 10;
        const saved = history.results.find((item) => item.sessionId === observed.sessionId);
        assert.ok(observed.score > 0);
        assert.deepEqual(saved, {
          sessionId: observed.sessionId,
          levelId: level.id,
          score: observed.score,
          correctUnits: total,
          totalUnits: total,
          accuracy: 100,
          stars: 3,
          status: 'COMPLETED',
        });
        assert.ok(
          progress.levels.some(
            (item) =>
              item.id === level.id && item.completed && item.bestStars === 3 && item.isUnlocked,
          ),
        );
        return { ...saved, mode: level.mode };
      });
    } finally {
      await context.close();
    }
  }
  await page.screenshot({ path: path.join(folder, '04-cms-results.png'), fullPage: true });
  fs.writeFileSync(
    path.join(folder, 'cms-report.json'),
    JSON.stringify(
      {
        passed: true,
        memberCount: details.memberCount,
        report: details.report,
        platformResults,
      },
      null,
      2,
    ),
  );
  console.log('ADR0011_CMS_REPORT_BOTH_PLATFORMS_PASS');
}

try {
  const action = process.argv[2];
  if (action === 'prepare') await prepare();
  else {
    const fixture = JSON.parse(fs.readFileSync(fixtureFile, 'utf8'));
    if (action === 'webgl') await webgl(fixture);
    else if (action === 'reports') await reports(fixture);
    else throw new Error('Expected prepare, webgl or reports');
  }
} finally {
  await browser.close();
}
