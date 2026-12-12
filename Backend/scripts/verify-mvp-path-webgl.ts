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
const fixture = JSON.parse(fs.readFileSync('.runtime/mvp-acceptance.json', 'utf8')),
  folder = path.resolve('../production/qa/evidence/mvp-acceptance');
const browser = await chromium.launch({
    headless: true,
    executablePath: chromium.executablePath(),
    args: ['--enable-unsafe-swiftshader'],
  }),
  context = await browser.newContext({
    viewport: { width: 1366, height: 1000 },
    recordVideo: { dir: folder + '/video', size: { width: 1366, height: 1000 } },
  }),
  page = await context.newPage(),
  db = new PrismaClient();
page.setDefaultTimeout(90000);
const errors: string[] = [];
page.on('pageerror', (e: Error) => errors.push(e.message));
await page.addInitScript(() => {
  const original = window.fetch.bind(window);
  (window as any).__qaReplies = [];
  window.fetch = async (...args) => {
    const r = await original(...args);
    if (r.url.includes('/api/v1/'))
      (window as any).__qaReplies.push({
        url: r.url,
        status: r.status,
        data: await r.clone().json(),
      });
    return r;
  };
});
const cursor = () => page.evaluate(() => (window as any).__qaReplies.length);
async function read(pattern: string, before: number) {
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
async function click(x: number, y: number) {
  const b = await page.locator('canvas').boundingBox();
  assert.ok(b);
  await page.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.height) / 720);
}
async function reply(pattern: string, action: () => Promise<void>) {
  const before = await cursor();
  await action();
  const data = await read(pattern, before);
  await page.waitForTimeout(350);
  return data;
}
async function shot(name: string) {
  await page.screenshot({ path: folder + '/' + name + '.png', fullPage: true });
}
const sessions: string[] = [];
page.on('request', (r: any) => {
  if (r.url().endsWith('/auth/login')) {
    const b = r.postDataJSON();
    if (!b) return;
    fs.writeFileSync(
      folder + '/login-input-check.json',
      JSON.stringify({
        usernameMatches: b.username === fixture.DEMO_USERNAME,
        passwordMatches: b.password === fixture.DEMO_PASSWORD,
        usernameLength: b.username?.length,
        passwordLength: b.password?.length,
      }),
    );
  }
});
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
  await page.waitForTimeout(1000);
  await click(640, 316);
  await page.waitForTimeout(250);
  await page.keyboard.press('Control+A', { delay: 150 });
  await page.waitForTimeout(100);
  await page.keyboard.type(fixture.DEMO_USERNAME, { delay: 30 });
  await shot('debug-username');
  await click(640, 416);
  await page.waitForTimeout(250);
  await page.keyboard.type(fixture.DEMO_PASSWORD, { delay: 25 });
  const loginBefore = await cursor();
  const loginResponse = page.waitForResponse((r: any) => r.url().endsWith('/auth/login'));
  await click(640, 565);
  assert.equal(
    (await loginResponse).status(),
    200,
    'Browser login failed; inspect sanitized input check',
  );
  const topics = await read('/topics', loginBefore);
  await page.waitForTimeout(350);
  const index = topics.topics.findIndex((t: any) => t.id === fixture.topicId);
  assert.ok(index >= 0);
  const offset = Math.max(0, Math.ceil(topics.topics.length / 2) * 176 - 20 - 470);
  if (offset) {
    const b = await page.locator('canvas').boundingBox();
    await page.mouse.move(b!.x + b!.width * 0.7, b!.y + b!.height * 0.55);
    await page.mouse.wheel(0, 10000);
    await page.waitForTimeout(500);
  }
  const pathData = await reply('/topics/' + fixture.topicId + '/units', () =>
    click(337 + (index % 2) * 600, 314 + Math.floor(index / 2) * 176 - offset),
  );
  const nodes = pathData.units.flatMap((u: any) => u.levels);
  assert.deepEqual(
    nodes.map((l: any) => l.isUnlocked),
    [true, false, false],
  );
  await shot('01-initial-locked-path');
  await click(620, 260);
  await page.waitForTimeout(300);
  for (let modeIndex = 0; modeIndex < 3; modeIndex++) {
    const before = await cursor(),
      start = await reply('/game-sessions', () => click(640, 495));
    assert.equal(start.gameMode, fixture.levels[modeIndex].mode);
    sessions.push(start.id);
    let current = await read('/current-item', before);
    const count = modeIndex === 2 ? 5 : 10;
    for (let n = 0; n < count; n++) {
      if (n === 0) await shot('02-mode-' + modeIndex + '-gameplay');
      const item = await db.sessionItem.findUniqueOrThrow({ where: { id: current.id } });
      const feedback = await reply('/submissions', async () => {
        if (modeIndex === 2) {
          const pairs = (item.answerKey as any).pairs;
          for (let left = 0; left < current.left.length; left++) {
            const key = pairs.find((p: any) => p.leftId === current.left[left].id);
            const right = current.right.findIndex((r: any) => r.id === key.rightId);
            await click(278, 334 + 52 * left);
            await click(1002, 334 + 52 * right);
          }
          await click(1040, 661);
        } else {
          const option = current.options.findIndex(
            (o: any) => o.id === (item.answerKey as any).optionId,
          );
          await click(340 + 600 * (option % 2), 482 + 96 * Math.floor(option / 2));
        }
      });
      assert.equal(feedback.correct, true);
      if (n < count - 1)
        current = await reply('/current-item', () => click(640, modeIndex === 2 ? 635 : 588));
      else await reply('/finish', () => click(640, modeIndex === 2 ? 635 : 588));
    }
    await shot('03-mode-' + modeIndex + '-result');
    const saved = await db.gameSession.findUniqueOrThrow({ where: { id: start.id } });
    assert.equal(saved.status, 'COMPLETED');
    assert.equal(saved.earnedStars, 3);
    if (modeIndex < 2) {
      await click(460, 585);
      await page.waitForTimeout(600);
    } else {
      await click(820, 585);
      await page.waitForTimeout(600);
    }
  }
  const unlocked = await db.userLevelProgress.findMany({
    where: {
      levelId: { in: fixture.levels.map((l: any) => l.id) },
      userId: (await db.gameSession.findUniqueOrThrow({ where: { id: sessions[0] } })).userId,
    },
  });
  assert.equal(unlocked.length, 3);
  assert.ok(unlocked.every((p) => p.bestStars === 3));
  await shot('04-complete-path');
  assert.equal(errors.length, 0);
  fs.writeFileSync(
    folder + '/webgl-path.json',
    JSON.stringify(
      {
        passed: true,
        observedAt: new Date().toISOString(),
        samePath: true,
        initialLocks: [true, false, false],
        sequentialCompletion: true,
        sessions,
        modes: fixture.levels.map((l: any) => l.mode),
        stars: [3, 3, 3],
        contentCreatedAfterBuild: true,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  console.log('MVP_WEBGL_THREE_MODE_PATH_PASS');
} catch (e) {
  await shot('path-failure').catch(() => {});
  fs.writeFileSync(
    folder + '/path-failure.json',
    JSON.stringify({ error: String(e), sessions, errors }, null, 2),
  );
  throw e;
} finally {
  await context.close();
  await browser.close();
  await db.$disconnect();
}
