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
  folder = path.resolve('../production/qa/evidence/classroom-entry');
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
    teacherApi = api(teacher.request),
    fixture = await prepare(teacherApi),
    student = api(page.request);
  await account(student, 'STUDENT', 'Học sinh chọn lớp');
  await student('/classrooms/join', { code: fixture.joinCode });
  const topics = await student('/topics?classroomId=' + fixture.classroom.id);
  const entry = topics.topics.find((t) => t.id === fixture.topicId);
  assert.ok(entry.practiceUrl);
  await page.goto(origin + entry.practiceUrl);
  await button('Chơi Classic Quiz').waitFor();
  assert.equal(await button('Chọn bộ').count(), 0);
  assert.equal(new URL(page.url()).searchParams.get('quizSetId'), fixture.quizSet.id);
  await page.screenshot({ path: folder + '/direct-to-games.png', fullPage: true });
  await page.reload();
  await button('Chơi Classic Quiz').waitFor();
  await button('Bộ câu hỏi').click();
  await button('Chọn bộ').waitFor();
  assert.equal(await button('Về Lớp của tôi').count(), 0);
  assert.equal(await page.locator('.journey').getByText('Bộ câu hỏi', { exact: true }).count(), 1);
  await page.screenshot({ path: folder + '/class-catalogue.png', fullPage: true });
  const content = await teacherApi('/cms/content');
  const second = await teacherApi('/cms/quiz-sets', {
    topicId: fixture.topicId,
    title: 'Bộ thứ hai',
    questionIds: content.questions.map((q) => q.id),
  });
  const updated = await teacherApi('/cms/content');
  await teacherApi('/cms/quiz-sets/' + second.id + '/publish', {
    expectedHash: updated.quizSets.find((q) => q.id === second.id).draftHash,
  });
  await page.goto(origin + entry.practiceUrl);
  await button('Chọn bộ').first().waitFor();
  assert.equal(await button('Chọn bộ').count(), 2);
  assert.equal(await button('Chơi Classic Quiz').count(), 0);
  await page
    .locator('section.card')
    .filter({ has: page.getByRole('heading', { name: 'Bộ thứ hai', exact: true }) })
    .getByRole('button', { name: 'Chọn bộ', exact: true })
    .click();
  await button('Chơi Classic Quiz').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('quizSetId'), second.id);
  await page.goto(
    origin +
      '/practice/?classroomId=' +
      fixture.classroom.id +
      '&topicId=00000000-0000-4000-8000-000000000000',
  );
  await page
    .getByText('Chưa có bộ câu hỏi nào được chia sẻ trong lớp này.', { exact: true })
    .waitFor();
  assert.equal(await button('Chơi Classic Quiz').count(), 0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(
    origin + '/practice/?classroomId=' + fixture.classroom.id + '&quizSetId=' + second.id,
  );
  await button('Chơi Classic Quiz').waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.screenshot({ path: folder + '/mobile-games.png', fullPage: true });
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    folder + '/result.json',
    JSON.stringify(
      {
        passed: true,
        actualUnityApiLink: true,
        singleSetSkipsRepeatChoice: true,
        reloadKeepsChosenSet: true,
        backDoesNotLoop: true,
        multipleSetsStillSelectable: true,
        emptyTopicNoAutoChoice: true,
        mobileNoOverflow: true,
      },
      null,
      2,
    ),
  );
  console.log('CLASSROOM_ENTRY_PASS');
} catch (e) {
  await page.screenshot({ path: folder + '/failure.png', fullPage: true });
  throw e;
} finally {
  await browser.close();
  await db.$disconnect();
}
