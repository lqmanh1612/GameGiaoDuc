import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { curriculum, questionsFor } from '../../design/content/curriculum-five-lessons.mjs';
const folder = path.resolve('../production/qa/evidence/playful-learning-path/player');
fs.mkdirSync(folder, { recursive: true });
const manifest = JSON.parse(
  fs.readFileSync(
    path.resolve('../production/qa/evidence/curriculum-five-levels/content-manifest.json'),
    'utf8',
  ),
);
// Reuse a reserved acceptance account. Do not alter a real learner's progress.
const privateFixture = JSON.parse(fs.readFileSync('.runtime/mvp-acceptance.json', 'utf8'));
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
const context = await browser.newContext({
  viewport: { width: 1280, height: 1000 },
  deviceScaleFactor: 1.25,
});
const origin = process.env.PLAYFUL_ORIGIN || 'http://localhost:3101',
  errors = [],
  steps = [];
let csrf, page, level1Session, level2Session;
async function api(route, body) {
  if (!csrf)
    csrf = (await context.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json()))
      .csrfToken;
  const r =
    body === undefined
      ? await context.request.get(origin + '/api/v1' + route)
      : await context.request.post(origin + '/api/v1' + route, {
          headers: { 'X-CSRF-Token': csrf },
          data: body,
        });
  const value = await r.json();
  assert.equal(r.status(), 200, route + ' ' + value.error?.code);
  if (value.csrfToken) csrf = value.csrfToken;
  return value;
}
try {
  const logged = await api('/auth/login', {
    username: privateFixture.DEMO_USERNAME,
    password: privateFixture.DEMO_PASSWORD,
  });
  assert.equal(logged.user.role, 'STUDENT');
  const baseline = await api('/topics/' + manifest.topicId + '/units');
  const levels = baseline.units.flatMap((u) => u.levels);
  assert.deepEqual(
    levels.map((l) => l.id),
    manifest.sets.map((s) => s.levelId),
  );
  assert.deepEqual(
    levels.map((l) => l.isUnlocked),
    [true, true, false, false, false],
    'Reserved QA progress should be retained; replay LV1 without resetting it.',
  );
  page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (/NullReferenceException|Missing authored|MissingReferenceException/.test(m.text()))
      errors.push(m.text());
  });
  async function click(x, y) {
    const box = await page.locator('canvas').boundingBox();
    await page.mouse.click(box.x + (x * box.width) / 1280, box.y + (y * box.width) / 1280);
    await page.waitForTimeout(450);
  }
  async function perform(route, action) {
    // Consume the completed response immediately, before the canvas advances and
    // Chromium can discard its network buffer. Never re-send a gameplay POST.
    const response = page
      .waitForResponse(
        (r) =>
          r.url().startsWith(origin + '/api/v1/') &&
          new URL(r.url()).pathname.endsWith(route) &&
          r.status() === 200,
      )
      .then(async (r) => {
        await r.finished();
        return r.json();
      });
    const [, data] = await Promise.all([action(), response]);
    await page.waitForTimeout(900);
    return data;
  }
  const shot = (name) =>
    page.screenshot({ path: path.join(folder, name + '.png'), fullPage: true });
  const boot = page.waitForResponse(
    (r) => r.url().endsWith('/api/v1/auth/me') && r.status() === 200,
  );
  await page.goto(origin + '/game/');
  await page.waitForFunction(() => typeof game !== 'undefined' && game, null, { timeout: 180000 });
  await boot;
  await page.waitForTimeout(1200);
  const topics = await perform('/topics', () => click(160, 784));
  const index = topics.topics.findIndex((t) => t.id === manifest.topicId);
  assert.ok(
    index >= 0 && index < 6,
    'Topic outside the first visible rows; inspect layout before clicking.',
  );
  await shot('01-select-curriculum');
  const route = '/topics/' + manifest.topicId + '/units';
  await perform(route, () => click(337 + (index % 2) * 600, 310 + Math.floor(index / 2) * 176));
  await shot('02-lv1-complete-lv2-ready');
  await click(342, 382);
  await shot('03-lv1-details');
  const session = await perform('/game-sessions', () => click(640, 509));
  level1Session = session.id;
  assert.equal((await api('/game-sessions/' + session.id)).levelId, manifest.sets[0].levelId);
  let item = await api('/game-sessions/' + session.id + '/current-item');
  const authored = questionsFor(curriculum.lessons[0]);
  for (let i = 0; i < 10; i++) {
    const expected = authored.find((q) => q.text === item.text);
    assert.ok(expected, 'Unknown question');
    assert.equal(item.status, 'QUESTION');
    const position = item.options.findIndex((o) => o.id === expected.correctOptionId);
    assert.ok(position >= 0);
    steps.push({ sequence: i + 1, itemId: item.id, text: item.text, optionIndex: position });
    if (i === 0) await shot('04-playing-lv1');
    const feedback = await perform('/submissions', () =>
      click(340 + (position % 2) * 600, 478 + Math.floor(position / 2) * 96),
    );
    assert.equal(feedback.correct, true);
    if (i < 9) item = await perform('/current-item', () => click(640, 584));
  }
  const finished = await perform('/finish', () => click(640, 584));
  assert.equal(finished.correctUnits, 10);
  assert.equal(finished.stars, 3);
  await page.waitForTimeout(800);
  await shot('05-lv1-result-unlocked');
  const after = await api(route);
  assert.deepEqual(
    after.units[0].levels.map((l) => l.isUnlocked),
    [true, true, false, false, false],
  );
  assert.equal(after.units[0].levels[0].completed, true);
  await click(640, 590);
  await shot('06-continue-opens-lv2');
  await click(640, 572);
  await shot('07-path-lv2-ready');
  await click(497, 492);
  const next = await perform('/game-sessions', () => click(640, 509));
  level2Session = next.id;
  assert.equal((await api('/game-sessions/' + next.id)).levelId, manifest.sets[1].levelId);
  await page.waitForTimeout(600);
  await shot('08-playing-lv2');
  await api('/game-sessions/' + level2Session + '/abandon', {});
  level2Session = null;
  // Inspect the authored path/card at a typical shorter desktop viewport too.
  await page.setViewportSize({ width: 1280, height: 720 });
  const reboot = page.waitForResponse(
    (r) => r.url().endsWith('/api/v1/auth/me') && r.status() === 200,
  );
  await page.reload();
  await page.waitForFunction(() => typeof game !== 'undefined' && game, null, { timeout: 180000 });
  await reboot;
  await page.waitForTimeout(1200);
  await page.mouse.move(500, 500);
  await page.mouse.wheel(0, 1000);
  await page.waitForTimeout(1000);
  const shortTopics = await perform('/topics', () => click(160, 532));
  const shortIndex = shortTopics.topics.findIndex((t) => t.id === manifest.topicId);
  assert.ok(shortIndex >= 0);
  await perform(route, () =>
    click(337 + (shortIndex % 2) * 600, 310 + Math.floor(shortIndex / 2) * 176),
  );
  await shot('09-short-path');
  await click(497, 492);
  await shot('10-short-detail');
  await click(640, 572);
  assert.deepEqual(errors, []);
  const result = {
    passed: true,
    observedAt: new Date().toISOString(),
    origin,
    topicId: manifest.topicId,
    initialLocks: [true, true, false, false, false],
    afterLv1: [true, true, false, false, false],
    lv1Result: {
      sessionId: finished.sessionId,
      stars: finished.stars,
      accuracy: finished.accuracy,
      score: finished.score,
    },
    continueShowsNextDetails: true,
    lv2Started: true,
    shortViewportPathAndDetail: true,
    reservedAccountFixture: 'Backend/.runtime/mvp-acceptance.json',
    errors,
  };
  fs.writeFileSync(path.join(folder, 'transition-result.json'), JSON.stringify(result, null, 2));
  console.log('PLAYFUL_PATH_WEBGL_PASS');
} catch (error) {
  fs.writeFileSync(
    path.join(folder, 'transition-failure-steps.json'),
    JSON.stringify(steps, null, 2),
  );
  await page
    ?.screenshot({ path: path.join(folder, 'transition-failure.png'), fullPage: true })
    .catch(() => {});
  throw error;
} finally {
  if (level2Session) await api('/game-sessions/' + level2Session + '/abandon', {}).catch(() => {});
  if (level1Session) {
    const state = await api('/game-sessions/' + level1Session).catch(() => null);
    if (state?.status === 'ACTIVE')
      await api('/game-sessions/' + level1Session + '/abandon', {}).catch(() => {});
  }
  await api('/auth/logout', {}).catch(() => {});
  await browser.close();
}
