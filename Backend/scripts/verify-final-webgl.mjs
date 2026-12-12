import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { setTimeout as wait } from 'node:timers/promises';
import { PrismaClient } from '@prisma/client';
import { config } from '../src/config.ts';
const fixture = JSON.parse(fs.readFileSync('.runtime/final-builds-20261124.json', 'utf8'));
assert.match(fixture.database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
const url = new URL(config.databaseUrl);
assert.ok(['localhost', '127.0.0.1'].includes(url.hostname));
url.pathname = '/' + fixture.database;
const db = new PrismaClient({ datasourceUrl: url.href }),
  origin = 'http://localhost:3101',
  folder = path.resolve('../production/qa/evidence/final-builds-20261124');
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } }),
  page = await context.newPage();
const replies = [],
  errors = [],
  results = [],
  faults = [];
page.on('response', async (r) => {
  if (r.url().includes('/api/v1/')) {
    try {
      const data = await r.json();
      replies.push({ path: new URL(r.url()).pathname, status: r.status(), data });
    } catch {}
  }
});
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (/NullReferenceException|MissingReferenceException/.test(m.text())) errors.push(m.text());
});
async function read(route, from, status = 200) {
  const until = Date.now() + 30000;
  while (true) {
    const found = replies
      .slice(from)
      .find((r) => r.path === '/api/v1' + route && r.status === status);
    if (found) return found.data;
    assert.ok(Date.now() < until, 'No response ' + route + ' ' + status);
    await wait(100);
  }
}
async function click(x, y) {
  const b = await page.locator('canvas').boundingBox();
  await page.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.width) / 1280);
  await wait(300);
}
async function perform(route, action, status = 200) {
  const from = replies.length;
  await action();
  const result = await read(route, from, status);
  await wait(350);
  return result;
}
const shot = (name) => page.screenshot({ path: path.join(folder, name + '.png'), fullPage: true });
async function login() {
  await click(300, 565);
  await page.keyboard.type(fixture.student.username);
  await click(300, 661);
  await page.keyboard.type(fixture.student.password);
  return perform('/topics', () => click(300, 737));
}
async function openTopic(topics) {
  const i = topics.topics.findIndex((t) => t.id === fixture.topicId);
  assert.ok(i >= 0 && i < 6);
  return perform('/topics/' + fixture.topicId + '/units', () =>
    click(337 + (i % 2) * 600, 310 + Math.floor(i / 2) * 176),
  );
}
try {
  const windows = JSON.parse(
    fs.readFileSync(path.join(folder, 'windows-three-modes.json'), 'utf8'),
  );
  assert.equal(windows.sessions.filter((s) => s.status === 'COMPLETED').length, 3);
  await page.goto(origin + '/game/');
  await page.waitForFunction(() => typeof game !== 'undefined' && game, null, { timeout: 180000 });
  await read('/auth/me', 0, 401);
  await wait(1200);
  let topics = await login(),
    currentPath = await openTopic(topics);
  assert.deepEqual(
    currentPath.units.flatMap((u) => u.levels).map((l) => l.bestStars),
    [3, 3, 2],
  );
  await shot('webgl-01-windows-progress-visible');
  let droppedSubmission = false,
    droppedFinish = false;
  await page.route('**/api/v1/game-sessions/*/submissions', async (route) => {
    if (droppedSubmission) return route.continue();
    droppedSubmission = true;
    const response = await route.fetch();
    assert.equal(response.status(), 200);
    await response.body();
    await route.abort('failed');
    faults.push('submission response lost after server commit');
  });
  await page.route('**/api/v1/game-sessions/*/finish', async (route) => {
    if (droppedFinish) return route.continue();
    droppedFinish = true;
    const response = await route.fetch();
    assert.equal(response.status(), 200);
    await response.body();
    await route.abort('failed');
    faults.push('finish response lost after server commit');
  });
  for (const [index, level] of fixture.levels.entries()) {
    if (index) {
      topics = await perform('/topics', () => click(650, 56));
      await openTopic(topics);
    }
    await click(index === 0 ? 342 : index === 1 ? 497 : 652, index === 1 ? 492 : 382);
    await wait(350);
    const before = replies.length,
      session = await perform('/game-sessions', () => click(640, 509));
    assert.equal(session.gameMode, level.mode);
    let item = await read('/game-sessions/' + session.id + '/current-item', before);
    for (let n = 0; n < session.totalItems; n++) {
      const matching = level.mode === 'MATCHING_PAIRS';
      if (!n) await shot('webgl-play-' + level.mode);
      const choose = async () => {
        if (matching) {
          for (const [left, card] of item.left.entries()) {
            const value = { Một: '1', Hai: '2', Ba: '3' }[card.text],
              right = item.right.findIndex((r) => r.text === value);
            assert.ok(right >= 0);
            await click(278, 334 + 52 * left);
            await click(1002, 334 + 52 * right);
          }
          await click(1040, 661);
        } else {
          const expected = level.mode === 'TRUE_FALSE' ? 'Đúng' : '4',
            option = item.options.findIndex(
              (o) => o.text === (index === 0 && n === 0 ? '3' : expected),
            );
          assert.ok(option >= 0);
          await click(340 + (option % 2) * 600, 478 + Math.floor(option / 2) * 96);
        }
      };
      let feedback;
      if (index === 0 && n === 0) {
        await choose();
        while (faults.length < 1) await wait(100);
        await wait(1200);
        await shot('webgl-02-lost-submission-response');
        const state = await perform('/game-sessions/' + session.id, () => click(492, 443));
        feedback = state.feedback;
        assert.equal(await db.submission.count({ where: { itemId: item.id } }), 1);
      } else feedback = await perform('/game-sessions/' + session.id + '/submissions', choose);
      assert.equal(feedback.correct, !(index === 0 && n === 0));
      if (n < session.totalItems - 1)
        item = await perform('/game-sessions/' + session.id + '/current-item', () =>
          click(640, matching ? 635 : 584),
        );
      else if (index === 0) {
        await click(640, 584);
        while (faults.length < 2) await wait(100);
        await wait(1200);
        await shot('webgl-03-lost-finish-response');
        await perform('/game-sessions/' + session.id, () => click(492, 443));
      } else
        await perform('/game-sessions/' + session.id + '/finish', () =>
          click(640, matching ? 635 : 584),
        );
    }
    await wait(600);
    await shot('webgl-result-' + level.mode);
    const saved = await db.gameSession.findUniqueOrThrow({
      where: { id: session.id },
      include: { items: { include: { submission: true } } },
    });
    assert.equal(saved.status, 'COMPLETED');
    assert.equal(saved.earnedStars, 3);
    assert.equal(saved.accuracy, index === 0 ? 90 : 100);
    assert.equal(saved.items.filter((i) => i.submission).length, index === 2 ? 5 : 10);
    results.push({
      id: saved.id,
      mode: saved.mode,
      score: saved.totalScore,
      accuracy: saved.accuracy,
      stars: saved.earnedStars,
    });
  }
  topics = await perform('/topics', () => click(650, 56));
  await page.route('**/api/v1/history', (route) => route.abort('failed'), { times: 1 });
  await click(973, 136);
  await wait(1000);
  await shot('webgl-04-network-read-error');
  const history = await perform('/history', () => click(492, 443));
  for (const s of [...windows.sessions, ...results])
    assert.ok(history.results.some((r) => r.sessionId === s.id && r.score === s.score));
  faults.push('history read interrupted then retried');
  await shot('webgl-05-shared-history');
  await db.authSession.deleteMany({
    where: { sess: { path: ['userId'], equals: fixture.studentId } },
  });
  await perform('/topics', () => click(650, 56), 401);
  await shot('webgl-06-session-expired');
  await click(788, 443);
  await wait(400);
  topics = await login();
  const finalPath = await openTopic(topics);
  assert.deepEqual(
    finalPath.units.flatMap((u) => u.levels).map((l) => l.bestStars),
    [3, 3, 3],
  );
  await shot('webgl-07-relogin-progress');
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    path.join(folder, 'webgl-result.json'),
    JSON.stringify(
      {
        passed: true,
        observedAt: new Date().toISOString(),
        sameAccountAsWindows: true,
        windowsScoresVisible: true,
        results,
        faults,
        expiredSessionReloginPreservesProgress: true,
        errors,
      },
      null,
      2,
    ),
  );
  console.log('FINAL_WEBGL_THREE_MODES_RECOVERY_AND_SYNC_PASS');
} catch (error) {
  await shot('webgl-failure').catch(() => {});
  fs.writeFileSync(
    path.join(folder, 'webgl-failure.json'),
    JSON.stringify(
      {
        error: String(error),
        replies: replies.map(({ path, status }) => ({ path, status })),
        errors,
      },
      null,
      2,
    ),
  );
  throw error;
} finally {
  await browser.close();
  await db.$disconnect();
}
