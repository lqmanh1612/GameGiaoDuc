import '../src/config.js';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
  'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const folder = path.resolve('../production/qa/evidence/matching'),
  content = JSON.parse(fs.readFileSync(path.join(folder, 'cms-content.json'), 'utf8')),
  local = JSON.parse(fs.readFileSync('.runtime/config.json', 'utf8'));
const browser = await chromium.launch({
  headless: true,
  executablePath: chromium.executablePath(),
  args: ['--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 1000 } });
page.setDefaultTimeout(90000);
// Capture a clone in the browser: DevTools may evict small API response bodies
// after loading a large WASM resource. This observes the real browser fetch;
// it does not make a second API request or change the product build.
await page.addInitScript(() => {
  const original = window.fetch.bind(window);
  (window as any).__qaReplies = [];
  window.fetch = async (...args) => {
    const response = await original(...args);
    if (response.url.includes('/api/v1/')) {
      const data = await response.clone().json();
      (window as any).__qaReplies.push({ url: response.url, status: response.status, data });
    }
    return response;
  };
});
const db = new PrismaClient(),
  pageErrors: string[] = [];
page.on('pageerror', (e: Error) => pageErrors.push(e.message));
let sessionId = '',
  loseResponse = false,
  submissionRequests = 0;
await page.route('**/api/v1/game-sessions/*/submissions', async (route: any) => {
  submissionRequests++;
  if (loseResponse) {
    loseResponse = false;
    const upstream = await route.fetch();
    assert.equal(upstream.status(), 200);
    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: '{"error":{"code":"QA_RESPONSE_LOST_AFTER_COMMIT"}}',
    });
  } else await route.continue();
});
async function click(x: number, y: number) {
  const b = await page.locator('canvas').boundingBox();
  assert.ok(b);
  await page.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.height) / 720);
}
const cursor = () => page.evaluate(() => (window as any).__qaReplies.length);
async function readReply(pattern: string, before: number) {
  await page.waitForFunction(
    ({ pattern, before }: any) =>
      (window as any).__qaReplies
        .slice(before)
        .some((r: any) => r.url.includes(pattern) && r.status === 200),
    { pattern, before },
  );
  return page.evaluate(
    ({ pattern, before }: any) =>
      (window as any).__qaReplies
        .slice(before)
        .find((r: any) => r.url.includes(pattern) && r.status === 200).data,
    { pattern, before },
  );
}
async function reply(pattern: string, action: () => Promise<void>) {
  const before = await cursor();
  await action();
  const data = await readReply(pattern, before);
  await page.waitForTimeout(300);
  return data;
}
async function shot(name: string) {
  await page.screenshot({ path: path.join(folder, name + '.png'), fullPage: true });
}
const equivalents: Record<string, string> = {
  '1/2': '2/4',
  '1/3': '2/6',
  '1/4': '2/8',
  '3/4': '6/8',
};
try {
  const boot = page.waitForResponse((r: any) => r.url().endsWith('/auth/me'));
  await page.goto('http://localhost:3100/game/qa.html');
  await page.waitForFunction(
    () => {
      const b = document.querySelector('#qa-run') as HTMLButtonElement;
      return b && !b.disabled;
    },
    null,
    { timeout: 120000 },
  );
  await boot;
  await page.waitForTimeout(700);
  await click(640, 316);
  await page.waitForTimeout(200);
  await page.keyboard.type(local.DEMO_USERNAME, { delay: 20 });
  await click(640, 416);
  await page.waitForTimeout(200);
  await page.keyboard.type(local.DEMO_PASSWORD);
  const topics = await reply('/topics', () => click(640, 565));
  const index = topics.topics.findIndex((t: any) => t.id === content.topicId);
  assert.ok(index >= 0);
  const offset = Math.max(0, Math.ceil(topics.topics.length / 2) * 176 - 20 - 470);
  if (offset) {
    const b = await page.locator('canvas').boundingBox();
    await page.mouse.move(b!.x + b!.width * 0.7, b!.y + b!.height * 0.55);
    await page.mouse.wheel(0, 10000);
    await page.waitForTimeout(500);
  }
  await shot('04-webgl-topic');
  await reply('/topics/' + content.topicId + '/units', () =>
    click(337 + (index % 2) * 600, 314 + Math.floor(index / 2) * 176 - offset),
  );
  await shot('05-webgl-path');
  await click(620, 260);
  await page.waitForTimeout(300);
  await shot('06-webgl-detail');
  const beforeStart = await cursor();
  const start = await reply('/game-sessions', () => click(640, 495));
  assert.equal(start.gameMode, 'MATCHING_PAIRS');
  assert.equal(start.totalItems, 5);
  sessionId = start.id;
  let board = await readReply('/current-item', beforeStart);
  await page.waitForTimeout(500);
  for (let n = 0; n < 5; n++) {
    assert.equal(board.status, 'BOARD');
    assert.equal(board.left.length, 4);
    assert.equal(board.right.length, 4);
    assert.equal(board.totalItems, 5);
    assert.equal(board.allowedSeconds, 45);
    assert.ok(!('correctMappings' in board) && !('answerKey' in board));
    const target = board.left.map((l: any) =>
      board.right.findIndex((r: any) => r.text === equivalents[l.text]),
    );
    assert.ok(target.every((v: number) => v >= 0));
    if (n === 2) [target[0], target[1]] = [target[1], target[0]];
    for (let i = 0; i < (n === 0 ? 3 : 4); i++) {
      await click(278, 334 + 52 * i);
      await click(1002, 334 + 52 * target[i]);
    }
    if (n === 0) {
      await shot('07-webgl-board-lines');
      const p = page.waitForResponse(
        (r: any) => r.url().endsWith('/submissions') && r.status() === 200,
      );
      await p;
      await page.waitForTimeout(400);
      const row = await db.submission.findFirstOrThrow({
        where: { item: { sessionId, sequence: 1 } },
      });
      const f = row.feedback as any;
      assert.equal(f.correctPairs, 3);
      assert.equal(f.totalPairs, 4);
      assert.equal(f.timedOut, true);
      assert.equal(f.speedBonus, 0);
      assert.equal(f.awardedScore, 300);
      await shot('08-webgl-partial-timeout');
    } else if (n === 1) {
      loseResponse = true;
      const p = page.waitForResponse(
        (r: any) => r.url().endsWith('/submissions') && r.status() === 500,
      );
      await click(1040, 661);
      await p;
      await page.waitForTimeout(500);
      await shot('09-webgl-lost-response');
      const reconciled = page.waitForResponse(
        (r: any) => r.url().endsWith('/game-sessions/' + sessionId) && r.status() === 200,
      );
      await click(493, 443);
      await reconciled;
      await page.waitForTimeout(500);
      assert.equal(await db.submission.count({ where: { item: { sessionId, sequence: 2 } } }), 1);
      await shot('10-webgl-recovered');
    } else {
      const f = await reply('/submissions', () => click(1040, 661));
      assert.equal(f.correctPairs, n === 2 ? 2 : 4);
      if (n === 2) await shot('11-webgl-wrong-pairs');
    }
    if (n < 4) board = await reply('/current-item', () => click(640, 635));
    else await reply('/finish', () => click(640, 635));
  }
  const result = await db.gameSession.findUniqueOrThrow({
    where: { id: sessionId },
    include: {
      items: { include: { submission: true, revision: { include: { question: true } } } },
    },
  });
  assert.equal(result.status, 'COMPLETED');
  assert.equal(result.mode, 'MATCHING_PAIRS');
  assert.equal(result.levelId, content.levelId);
  assert.equal(result.correctUnits, 17);
  assert.equal(result.totalUnits, 20);
  assert.equal(result.earnedStars, 2);
  assert.equal(result.items.length, 5);
  assert.ok(result.items.every((i) => i.submission && i.revision.question.type === 'MATCHING'));
  assert.equal(pageErrors.length, 0);
  await shot('12-webgl-result');
  fs.writeFileSync(
    path.join(folder, 'webgl-result.json'),
    JSON.stringify(
      {
        passed: true,
        observedAt: new Date().toISOString(),
        sessionId,
        levelId: content.levelId,
        gameMode: result.mode,
        score: result.totalScore,
        correctUnits: result.correctUnits,
        totalUnits: result.totalUnits,
        stars: result.earnedStars,
        accuracy: result.accuracy,
        storedSubmissions: 5,
        submissionRequests,
        wrongPairs: true,
        partialTimeout: true,
        retryAfterCommit: true,
        pageErrors,
      },
      null,
      2,
    ),
  );
  console.log('MATCHING_WEBGL_UI_PASS ' + sessionId);
} catch (e) {
  await shot('webgl-failure').catch(() => {});
  fs.writeFileSync(
    path.join(folder, 'webgl-failure.json'),
    JSON.stringify({ error: String(e), sessionId, pageErrors }, null, 2),
  );
  throw e;
} finally {
  await browser.close();
  await db.$disconnect();
}
