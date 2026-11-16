import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ||
  'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const origin = 'http://localhost:3101';
const folder = path.resolve('../production/qa/evidence/adr-0011/platforms');
const fixtureFile = '.runtime/adr0011-platform-fixture.json';
fs.mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
const errors = [];

async function newPage() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(25_000);
  page.on('pageerror', error => errors.push(error.message));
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
  const response = page.waitForResponse(r => r.url().endsWith('/auth/register') && r.request().method() === 'POST');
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
    const response = body === undefined ? await page.request.get(url) :
      await page.request.post(url, { headers: { 'X-CSRF-Token': csrf.csrfToken }, data: body });
    assert.equal(response.status(), 200, route);
    return response.json();
  }
  const topic = await invoke('/topics', { title: 'Phân số trong lớp', sortOrder: 1 });
  const unit = await invoke('/units', { topicId: topic.id, title: 'Phân số', sortOrder: 1 });
  await invoke('/topics/' + topic.id + '/publish', {});
  await invoke('/units/' + unit.id + '/publish', {});
  const questionIds = [];
  for (let i = 1; i <= 10; i++) {
    const question = await invoke('/questions', {
      text: i + '/12 có mẫu số là số nào?', explanation: 'Mẫu số đứng dưới gạch phân số.',
      options: [{ id: 'a', text: '12' }, { id: 'b', text: String(i) }], correctOptionId: 'a'
    });
    await invoke('/questions/' + question.id + '/publish', { version: 1 });
    questionIds.push(question.id);
  }
  const set = await invoke('/quiz-sets', { topicId: topic.id, title: 'Nhận biết mẫu số', questionIds });
  const saved = (await invoke('/content')).quizSets.find(item => item.id === set.id);
  const revision = await invoke('/quiz-sets/' + set.id + '/publish', { expectedHash: saved.draftHash });
  const level = await invoke('/levels', {
    unitId: unit.id, title: 'Nhận biết mẫu số', description: 'Xác định mẫu số của phân số.',
    sortOrder: 1, quizSetRevisionId: revision.id
  });
  await invoke('/levels/' + level.id + '/publish', { version: 1 });
  return { topicId: topic.id, levelId: level.id };
}
async function prepare() {
  const page = await newPage();
  const teacher = await register(page, 'TEACHER', 'Giáo viên QA');
  await teacherLogin(page, teacher);
  const lesson = await seedPublishedLesson(page);
  await page.getByRole('navigation', { name: 'Quản lý nội dung' }).getByRole('button', { name: 'Tải lại', exact: true }).click();
  await page.getByRole('button', { name: 'Lớp học', exact: true }).click();
  await page.getByLabel('Tên lớp').fill('Lớp phân số QA');
  const classCreated = page.waitForResponse(r => r.url().endsWith('/classrooms') && r.request().method() === 'POST');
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
  fs.writeFileSync(fixtureFile, JSON.stringify({
    teacher, students, ...lesson, classroomId: created.classroom.id, classCode: created.joinCode
  }));
  fs.writeFileSync('.runtime/adr0011-windows.json', JSON.stringify({
    ...lesson, DEMO_USERNAME: students.windows.username, DEMO_PASSWORD: students.windows.password,
    classCode: created.joinCode, apiRoot: origin + '/api/v1'
  }));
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
        const data = await response.clone().json().catch(() => null);
        window.__qaReplies.push({ url: response.url, status: response.status, data });
      }
      return response;
    };
  });
  async function click(x, y) {
    const canvas = await page.locator('canvas').boundingBox();
    assert.ok(canvas);
    await page.mouse.click(canvas.x + x * canvas.width / 1280, canvas.y + y * canvas.height / 720);
  }
  async function input(x, y, value) {
    await click(x, y);
    await page.waitForTimeout(250);
    await page.keyboard.press('Control+A', { delay: 150 });
    await page.keyboard.type(value, { delay: 30 });
  }
  const cursor = () => page.evaluate(() => window.__qaReplies.length);
  async function read(route, before, status = 200) {
    await page.waitForFunction(({ route, before, status }) => window.__qaReplies.slice(before).some(
      reply => reply.url.includes(route) && reply.status === status), { route, before, status });
    return page.evaluate(({ route, before, status }) => window.__qaReplies.slice(before).find(
      reply => reply.url.includes(route) && reply.status === status).data, { route, before, status });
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
    assert.ok(curriculum.topics.every(item => item.id !== fixture.topicId));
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
    assert.equal(resultPath.units[0].levels[0].id, fixture.levelId);
    await click(620, 260);
    await page.waitForTimeout(350);
    const start = await cursor();
    await click(640, 495);
    const session = await read('/api/v1/game-sessions', start);
    await read('/current-item', start);
    await page.waitForTimeout(350);
    for (let index = 0; index < session.totalItems; index++) {
      const answer = await perform('/submissions', () => click(340, 482));
      assert.equal(answer.correct, true);
      if (index + 1 < session.totalItems) await perform('/current-item', () => click(640, 588));
    }
    const result = await perform('/finish', () => click(640, 588));
    assert.equal(result.stars, 3);
    assert.equal(result.correctUnits, result.totalUnits);
    await page.screenshot({ path: path.join(folder, '03-webgl-class-result.png') });
    const logout = await page.request.get(origin + '/api/v1/auth/csrf').then(r => r.json());
    assert.equal((await page.request.post(origin + '/api/v1/auth/logout', {
      headers: { 'X-CSRF-Token': logout.csrfToken }, data: {}
    })).status(), 200);
    await page.reload();
    await read('/auth/me', 0, 401);
    await page.waitForTimeout(1000);
    await login();
    const persisted = await perform('/api/v1/classrooms', () => click(756, 141));
    assert.ok(persisted.classrooms.some(item => item.id === fixture.classroomId));
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(folder, 'webgl-result.json'), JSON.stringify({ ...result, membershipAfterRelogin: true }, null, 2));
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
  await page.waitForFunction(() => document.querySelector('[data-testid="completed-attempts"]')?.textContent === '2');
  const details = await page.request.get(origin + '/api/v1/classrooms/' + fixture.classroomId).then(r => r.json());
  assert.equal(details.report.learnersWithCompletedAttempts, 2);
  assert.equal(details.report.averageAccuracy, 100);
  const platformResults = {};
  for (const platform of ['windows', 'webgl']) {
    const expectedFile = platform === 'windows' ? 'windows/windows-result.json' : 'webgl-result.json';
    const expected = JSON.parse(fs.readFileSync(path.join(folder, expectedFile), 'utf8'));
    const context = await browser.newContext();
    try {
      const api = origin + '/api/v1';
      const token = await context.request.get(api + '/auth/csrf').then(r => r.json());
      const authenticated = await context.request.post(api + '/auth/login', {
        headers: { 'X-CSRF-Token': token.csrfToken }, data: fixture.students[platform]
      });
      assert.equal(authenticated.status(), 200);
      const history = await context.request.get(api + '/history').then(r => r.json());
      const saved = history.results.find(item => item.sessionId === expected.sessionId);
      assert.deepEqual(saved, {
        sessionId: expected.sessionId, levelId: fixture.levelId, score: expected.score,
        correctUnits: 10, totalUnits: 10, accuracy: 100, stars: 3, status: 'COMPLETED'
      });
      const progress = await context.request.get(api + '/me/progress?classroomId=' + fixture.classroomId).then(r => r.json());
      assert.ok(progress.levels.some(item => item.id === fixture.levelId && item.completed && item.bestStars === 3));
      platformResults[platform] = saved;
    } finally {
      await context.close();
    }
  }
  await page.screenshot({ path: path.join(folder, '04-cms-results.png'), fullPage: true });
  fs.writeFileSync(path.join(folder, 'cms-report.json'), JSON.stringify({
    passed: true, memberCount: details.memberCount, report: details.report, platformResults
  }, null, 2));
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
