import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { setTimeout as wait } from 'node:timers/promises';
import { account, prepare } from './platform-fixture.mjs';
const require = createRequire(import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const origin = 'http://localhost:3101',
  folder = path.resolve('../production/qa/evidence/practice-history/release-webgl');
fs.mkdirSync(folder, { recursive: true });
const attemptFolder = path.join(folder, String(Date.now()));
fs.mkdirSync(attemptFolder, { recursive: true });
let activePage = null,
  activeLogs = [];
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
function api(request) {
  let token = '';
  return async (route, body, status = 200) => {
    if (body !== undefined && !token)
      token = (await request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
    const response =
      body === undefined
        ? await request.get(origin + '/api/v1' + route)
        : await request.post(origin + '/api/v1' + route, {
            headers: { 'X-CSRF-Token': token },
            data: body,
          });
    const value = await response.json();
    assert.equal(response.status(), status, route + ' ' + JSON.stringify(value.error || ''));
    if (value.csrfToken) token = value.csrfToken;
    return value;
  };
}

const errors = [];
async function newPage() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  return page;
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
    await page.goto(origin + '/game/');
    await read('/auth/me', 0, 401);
    await page.waitForTimeout(1000);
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

try {
  const teacherContext = await browser.newContext(),
    teacher = api(teacherContext.request),
    base = await prepare(teacher);
  const content = await teacher('/cms/content'),
    set = content.quizSets.find((row) => row.id === base.quizSet.id);
  const unit = await teacher('/cms/units', {
    topicId: base.topicId,
    title: 'QA Release',
    sortOrder: 1,
  });
  await teacher('/cms/units/' + unit.id + '/publish', {});
  const levels = [];
  for (const [index, mode] of ['CLASSIC_QUIZ', 'TRUE_FALSE', 'MATCHING_PAIRS'].entries()) {
    const level = await teacher('/cms/levels', {
      unitId: unit.id,
      title: mode,
      description: 'Release UI validation',
      sortOrder: index + 1,
      gameMode: mode,
      quizSetRevisionId: set.publishedRevision.id,
    });
    await teacher('/cms/levels/' + level.id + '/publish', { version: 1 });
    levels.push({ id: level.id, mode });
  }
  const matchingAnswers = Array.from({ length: 5 }, (_, i) =>
    ['Một', 'Hai', 'Ba'].map((leftText, j) => ({
      boardText: 'Nối chữ với số ' + (i + 1),
      leftText,
      rightText: String(j + 1),
    })),
  ).flat();
  const studentContext = await browser.newContext(),
    credentials = await account(api(studentContext.request), 'STUDENT', 'Học sinh Release');
  await studentContext.close();
  const html = await teacherContext.request.get(origin + '/game/').then((r) => r.text());
  assert.ok(
    !html.includes('qa-user') && !html.includes('qa-run'),
    'Release cannot expose development form',
  );
  await webgl({
    topicId: base.topicId,
    classroomId: base.classroom.id,
    classCode: base.joinCode,
    levels,
    matchingAnswers,
    students: { webgl: credentials },
  });
  const report = await teacher('/classrooms/' + base.classroom.id);
  assert.equal(report.report.completedAttempts, 3);
  console.log('RELEASE_WEBGL_CANVAS_3MODE_PASS');
} finally {
  await browser.close();
}
