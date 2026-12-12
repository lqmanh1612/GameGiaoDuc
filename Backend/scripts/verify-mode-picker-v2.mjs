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
  folder = path.resolve('../production/qa/evidence/mode-picker-v2');
fs.mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } }),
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
  await account(student, 'STUDENT', 'Học sinh chọn trò');
  await student('/classrooms/join', { code: fixture.joinCode });
  const url =
    origin + '/practice/?classroomId=' + fixture.classroom.id + '&quizSetId=' + fixture.quizSet.id;
  await page.goto(url);
  await button('Classic').waitFor();
  assert.equal(await page.locator('.mode-tile').count(), 3);
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.mode-tile img')].every((i) => i.complete && i.naturalWidth > 0),
  );
  assert.equal(await button('Classic').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.getByRole('radio').count(), 3);
  const playBox = await button('Chơi Classic Quiz').boundingBox();
  assert.ok(
    playBox.y + playBox.height <= 768,
    'Desktop play button must be visible without scrolling: ' + JSON.stringify(playBox),
  );
  await page.getByRole('radio', { name: /Classic Quiz/ }).focus();
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.getByRole('radio', { name: /Đúng \/ Sai/ }).isChecked(), true);
  await button('Monster Brawl').click();
  await button('Classic').click();
  assert.equal(await page.getByRole('radio', { name: /Đúng \/ Sai/ }).isChecked(), true);
  await page.getByRole('radio', { name: /Classic Quiz/ }).check();
  await page.screenshot({ path: folder + '/desktop-classic.png', fullPage: true });
  page.on('dialog', (dialog) => dialog.accept());
  for (const [mode, label] of [
    ['CLASSIC_QUIZ', 'Classic Quiz'],
    ['TRUE_FALSE', 'Đúng / Sai'],
    ['MATCHING_PAIRS', 'Ghép cặp'],
  ]) {
    await page.goto(url);
    await page.getByRole('radio', { name: new RegExp(label) }).check();
    await button('Chơi ' + label).click();
    await page.waitForURL('**/practice/?run=*');
    await page
      .getByRole('heading', {
        name: mode === 'MATCHING_PAIRS' ? 'Bảng 1/5' : 'Câu 1/10',
        exact: true,
      })
      .waitFor();
    const run = await student('/practice/runs/' + new URL(page.url()).searchParams.get('run'));
    assert.equal(run.mode, mode);
  }
  await page.goto(url);
  await button('Knowledge Defense').click();
  await button('Chơi Knowledge Defense').waitFor();
  assert.equal(await page.getByRole('radio').count(), 0);
  await page.screenshot({ path: folder + '/desktop-defense.png', fullPage: true });
  await button('Monster Brawl').click();
  assert.equal(await button('Monster Brawl').getAttribute('aria-pressed'), 'true');
  await button('Chơi Monster Brawl').waitFor();
  await page.screenshot({ path: folder + '/desktop-brawl.png', fullPage: true });
  const content = await teacherApi('/cms/content');
  const short = await teacherApi('/cms/quiz-sets', {
    topicId: fixture.topicId,
    title: 'Bộ 3 câu',
    questionIds: content.questions
      .filter((q) => q.type === 'MULTIPLE_CHOICE')
      .slice(0, 3)
      .map((q) => q.id),
  });
  const latest = await teacherApi('/cms/content');
  await teacherApi('/cms/quiz-sets/' + short.id + '/publish', {
    expectedHash: latest.quizSets.find((q) => q.id === short.id).draftHash,
  });
  await page.goto(
    origin + '/practice/?classroomId=' + fixture.classroom.id + '&quizSetId=' + short.id,
  );
  await button('Classic').waitFor();
  assert.equal(await button('Chơi Classic Quiz').isDisabled(), true);
  assert.equal(await page.getByRole('radio', { name: /Đúng/ }).isDisabled(), true);
  await button('Knowledge Defense').click();
  assert.equal(await button('Chơi Knowledge Defense').isEnabled(), true);
  await button('Monster Brawl').click();
  assert.equal(await button('Chơi Monster Brawl').isEnabled(), true);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  await button('Classic').waitFor();
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.mode-tile img')].every((i) => i.complete && i.naturalWidth > 0),
  );
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await page.screenshot({ path: folder + '/mobile-classic.png', fullPage: true });
  await button('Monster Brawl').click();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await page.screenshot({ path: folder + '/mobile-brawl.png', fullPage: true });
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    folder + '/result.json',
    JSON.stringify(
      {
        passed: true,
        threeIllustratedGroups: true,
        imagesLoaded: true,
        classicStartsAllThreeExistingModes: true,
        arcadeSelection: true,
        insufficientQuestionsBlocked: true,
        shortSetArcadeStillAvailable: true,
        mobileNoOverflow: true,
      },
      null,
      2,
    ),
  );
  console.log('MODE_PICKER_PASS');
} catch (e) {
  await page.screenshot({ path: folder + '/failure.png', fullPage: true });
  throw e;
} finally {
  await browser.close();
  await db.$disconnect();
}
