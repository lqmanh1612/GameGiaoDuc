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
const folder = path.resolve('../production/qa/evidence/true-false'),
  content = JSON.parse(fs.readFileSync(path.join(folder, 'cms-content.json'), 'utf8')),
  local = JSON.parse(fs.readFileSync('.runtime/config.json', 'utf8'));
const browser = await chromium.launch({
  headless: true,
  executablePath: chromium.executablePath(),
  args: ['--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 1000 } });
page.setDefaultTimeout(90000);
const db = new PrismaClient(),
  pageErrors: string[] = [];
page.on('pageerror', (e: Error) => pageErrors.push(e.message));
let sessionId = '',
  failOnce = false,
  submissionRequests = 0;
await page.route('**/api/v1/game-sessions/*/submissions', async (route: any) => {
  submissionRequests++;
  if (failOnce) {
    failOnce = false;
    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: '{"error":{"code":"QA_TRANSIENT"}}',
    });
  } else await route.continue();
});
async function click(x: number, y: number) {
  const b = await page.locator('canvas').boundingBox();
  assert.ok(b);
  await page.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.height) / 720);
}
async function reply(pattern: string, action: () => Promise<void>) {
  const p = page.waitForResponse((r: any) => r.url().includes(pattern) && r.status() === 200);
  await action();
  const data = await (await p).json();
  await page.waitForTimeout(250);
  return data;
}
async function shot(name: string) {
  await page.screenshot({ path: path.join(folder, name + '.png'), fullPage: true });
}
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
  const units = await reply('/topics/' + content.topicId + '/units', () =>
    click(337 + (index % 2) * 600, 314 + Math.floor(index / 2) * 176 - offset),
  );
  assert.ok(JSON.stringify(units).includes(content.levelId));
  await shot('05-webgl-path');
  await click(620, 260);
  await page.waitForTimeout(300);
  await shot('06-webgl-detail');
  const start = await reply('/game-sessions', () => click(640, 495));
  assert.equal(start.gameMode, 'TRUE_FALSE');
  sessionId = start.id;
  await shot('07-webgl-two-choices');
  for (let i = 0; i < 10; i++) {
    let feedback: any;
    if (i === 2) {
      const timeout = page.waitForResponse(
        (r: any) => r.url().endsWith('/submissions') && r.status() === 200,
      );
      await timeout;
      const timeoutRow = await db.submission.findFirstOrThrow({
        where: { item: { sessionId, sequence: 3 } },
      });
      assert.equal((timeoutRow.answer as any).selectedOptionId, null);
      feedback = timeoutRow.feedback;
      assert.equal(feedback.timedOut, true);
      assert.equal(feedback.awardedScore, 0);
      await page.waitForTimeout(200);
      await shot('09-webgl-timeout');
    } else if (i === 3) {
      failOnce = true;
      const failed = page.waitForResponse(
        (r: any) => r.url().endsWith('/submissions') && r.status() === 500,
      );
      await click(340, 482);
      await failed;
      await page.waitForTimeout(500);
      await shot('10-webgl-network-error');
      feedback = await reply('/submissions', () => click(493, 443));
      assert.equal(feedback.correct, true);
    } else {
      feedback = await reply('/submissions', async () => {
        await click(i === 1 ? 940 : 340, 482);
        if (i === 0) await click(340, 482);
      });
      if (i === 1) {
        assert.equal(feedback.correct, false);
        await shot('08-webgl-wrong');
      } else assert.equal(feedback.correct, true);
    }
    if (i < 9) await reply('/current-item', () => click(640, 588));
    else await reply('/finish', () => click(640, 588));
  }
  const result = await db.gameSession.findUniqueOrThrow({
    where: { id: sessionId },
    include: {
      items: { include: { submission: true, revision: { include: { question: true } } } },
    },
  });
  assert.equal(result.status, 'COMPLETED');
  assert.equal(result.mode, 'TRUE_FALSE');
  assert.equal(result.levelId, content.levelId);
  assert.equal(result.correctUnits, 8);
  assert.equal(result.earnedStars, 2);
  assert.equal(result.items.length, 10);
  assert.ok(result.items.every((i) => i.submission && i.revision.question.type === 'TRUE_FALSE'));
  await shot('11-webgl-result');
  assert.equal(pageErrors.length, 0);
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
        storedSubmissions: 10,
        submissionRequests,
        wrong: true,
        timeout: true,
        retryAfter500: true,
        pageErrors,
      },
      null,
      2,
    ),
  );
  console.log('TF_WEBGL_UI_PASS ' + sessionId);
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
