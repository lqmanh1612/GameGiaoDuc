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
const evidence = path.resolve('../production/qa/evidence/minimum-cms');
fs.mkdirSync(evidence, { recursive: true });
const local = JSON.parse(fs.readFileSync('.runtime/config.json', 'utf8'));
const browser = await chromium.launch({
  headless: true,
  executablePath: chromium.executablePath(),
  args: ['--enable-unsafe-swiftshader'],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
const page = await context.newPage();
page.setDefaultTimeout(20000);
const db = new PrismaClient();
const errors: string[] = [];
page.on('pageerror', (e: Error) => errors.push(e.message));
const resume = process.argv.includes('--resume');
const stamp = resume
    ? JSON.parse(fs.readFileSync(path.join(evidence, 'failure.json'), 'utf8')).stamp
    : Date.now(),
  topicTitle = 'CMS QA ' + stamp,
  unitTitle = 'Chương kiểm chứng CMS',
  levelTitle = 'Classic từ CMS ' + stamp;
async function press(name: string) {
  await page.getByRole('button', { name, exact: true }).click();
  await page.getByText('Đang xử lý…', { exact: true }).waitFor({ state: 'hidden' });
}
async function shot(name: string) {
  await page.screenshot({ path: path.join(evidence, name + '.png'), fullPage: true });
}
try {
  if (!resume) {
    await page.goto('http://localhost:3100/cms/');
    await page.getByLabel('Tên đăng nhập', { exact: true }).fill(local.TEACHER_USERNAME);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(local.TEACHER_PASSWORD);
    await press('Đăng nhập');
    await page.getByRole('heading', { name: 'Ngân hàng câu hỏi' }).waitFor();
    // Publish of incomplete content must display server validation, not silently succeed.
    await page.getByLabel('Nội dung câu hỏi', { exact: true }).fill('Bản nháp thiếu đáp án');
    await press('Lưu nháp câu hỏi');
    await press('Xuất bản câu hỏi');
    assert.match(await page.getByRole('alert').innerText(), /Đáp án không được để trống/);
    await shot('01-validation');

    for (let i = 1; i <= 10; i++) {
      await press('Câu hỏi mới');
      await page
        .getByLabel('Nội dung câu hỏi', { exact: true })
        .fill(`CMS ${stamp} kiểm chứng ${i}: ${i} + 1 bằng bao nhiêu?`);
      for (let j = 0; j < 4; j++)
        await page
          .getByLabel('Đáp án ' + String.fromCharCode(65 + j), { exact: true })
          .fill(String(i + 1 + j));
      await page.getByLabel('Giải thích', { exact: true }).fill(`${i} + 1 = ${i + 1}.`);
      await press('Lưu nháp câu hỏi');
      await page.getByLabel('Giải thích', { exact: true }).fill(`${i} + 1 = ${i + 1}. Đáp án A.`);
      assert.equal(
        await page.getByRole('button', { name: 'Xuất bản câu hỏi', exact: true }).isDisabled(),
        true,
      );
      await press('Lưu nháp câu hỏi');
      await press('Xuất bản câu hỏi');
    }
    await shot('02-question-bank');
    await press('Chủ đề và bài học');
    await page.getByLabel('Tên chủ đề', { exact: true }).fill(topicTitle);
    await page.getByLabel('Thứ tự chủ đề', { exact: true }).fill('9000');
    await press('Tạo chủ đề nháp');
    await page.getByLabel('Chủ đề đang soạn', { exact: true }).selectOption({ label: topicTitle });
    await press('Xuất bản chủ đề');
    await page.getByLabel('Tên chương', { exact: true }).fill(unitTitle);
    await press('Tạo chương nháp');
    await press('Xuất bản chương');
    await press('Quiz Set');
    await page.getByLabel('Chủ đề', { exact: true }).selectOption({ label: topicTitle });
    await page.getByLabel('Tên Quiz Set', { exact: true }).fill('Bộ câu hỏi ' + stamp);
    for (let i = 1; i <= 10; i++)
      await page
        .getByRole('checkbox', { name: new RegExp('CMS ' + stamp + ' kiểm chứng ' + i + ':') })
        .check();
    await press('Tạo Quiz Set nháp');
    const article = page
      .locator('article')
      .filter({ has: page.getByRole('heading', { name: 'Bộ câu hỏi ' + stamp, exact: true }) });
    await article.getByRole('button', { name: 'Xuất bản Quiz Set', exact: true }).click();
    await page.getByText('Đã xuất bản Quiz Set.', { exact: true }).waitFor();
    await shot('03-quiz-set');
    await press('Chủ đề và bài học');
    await page
      .getByLabel('Chương của bài', { exact: true })
      .selectOption({ label: topicTitle + ' / ' + unitTitle });
    await page.getByLabel('Tên bài học', { exact: true }).fill(levelTitle);
    await page
      .getByLabel('Mục tiêu bài học', { exact: true })
      .fill('Kiểm chứng nội dung xuất bản từ CMS và tải động trong Unity.');
    await page
      .getByLabel('Quiz Set đã xuất bản', { exact: true })
      .selectOption({ label: 'Bộ câu hỏi ' + stamp + ' · phiên bản 1' });
    await press('Lưu nháp bài học');
    await press('Xem trước bài học');
    await page.getByText('Sẵn sàng xuất bản.', { exact: true }).waitFor();
    await shot('04-preview');
    await press('Xuất bản bài học');
    await shot('05-published');
  }
  const published = await db.level.findFirstOrThrow({
    where: { title: levelTitle },
    include: { topic: true },
  });
  assert.equal(published.status, 'PUBLISHED');
  if (!resume) await press('Đăng xuất');
  else await page.goto('http://localhost:3100/cms/');
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(local.DEMO_USERNAME);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(local.DEMO_PASSWORD);
  await press('Đăng nhập');
  await page.getByRole('heading', { name: 'Không có quyền CMS' }).waitFor();
  await shot('06-student-denied');
  // Same unchanged Unity WebGL build reads the newly published content over REST.
  const game = await context.newPage();
  await game.setViewportSize({ width: 1366, height: 1000 });
  game.setDefaultTimeout(90000);
  game.on('pageerror', (e: Error) => errors.push(e.message));
  async function click(x: number, y: number) {
    const b = await game.locator('canvas').boundingBox();
    assert.ok(b);
    await game.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.height) / 720);
  }
  const boot = game.waitForResponse((r: any) => r.url().endsWith('/auth/me'));
  await game.goto('http://localhost:3100/game/qa.html');
  await game.waitForFunction(
    () => {
      const b = document.querySelector('#qa-run') as HTMLButtonElement;
      return b && !b.disabled;
    },
    null,
    { timeout: 90000 },
  );
  await boot;
  await game.waitForTimeout(1200);
  // New page shares Student session; Topics response is fetched during bootstrap.
  const topicResponse = await game.request.get('http://localhost:3100/api/v1/topics');
  const topics = await topicResponse.json();
  assert.ok(JSON.stringify(topics).includes(topicTitle));
  await game.screenshot({ path: path.join(evidence, '07-unity-topics.png'), fullPage: true });
  // Use real Unity card click. New topic is second in the existing demo layout.
  const unitsResponse = game.waitForResponse(
    (r: any) => r.url().includes('/topics/' + published.topicId + '/units') && r.status() === 200,
  );
  const index = topics.topics.findIndex((t: any) => t.id === published.topicId);
  await click(337 + (index % 2) * 600, 314 + Math.floor(index / 2) * 180);
  const units = await (await unitsResponse).json();
  assert.ok(JSON.stringify(units).includes(levelTitle));
  await game.waitForTimeout(400);
  await game.screenshot({ path: path.join(evidence, '08-unity-new-level.png'), fullPage: true });
  await click(620, 260);
  await game.waitForTimeout(400);
  const created = game.waitForResponse(
    (r: any) => r.url().endsWith('/game-sessions') && r.status() === 200,
  );
  await click(640, 495);
  const session = await (await created).json();
  assert.equal(
    (await db.gameSession.findUniqueOrThrow({ where: { id: session.id } })).levelId,
    published.id,
  );
  await game.waitForTimeout(800);
  await game.screenshot({ path: path.join(evidence, '09-unity-cms-question.png'), fullPage: true });
  for (let i = 0; i < 10; i++) {
    const submitted = game.waitForResponse(
      (r: any) => r.url().endsWith('/submissions') && r.status() === 200,
    );
    await click(340, 482);
    await submitted;
    await game.waitForTimeout(200);
    const next = game.waitForResponse(
      (r: any) => r.url().includes(i < 9 ? '/current-item' : '/finish') && r.status() === 200,
    );
    await click(640, 588);
    await next;
    await game.waitForTimeout(200);
  }
  const result = await db.gameSession.findUniqueOrThrow({ where: { id: session.id } });
  assert.equal(result.status, 'COMPLETED');
  assert.equal(result.correctUnits, 10);
  await game.screenshot({ path: path.join(evidence, '10-unity-cms-result.png'), fullPage: true });
  assert.equal(errors.length, 0);
  fs.writeFileSync(
    path.join(evidence, 'browser.json'),
    JSON.stringify(
      {
        passed: true,
        stamp,
        topicId: published.topicId,
        levelId: published.id,
        sessionId: session.id,
        uiCreatedPublishedQuestions: 10,
        unsavedPublishBlocked: true,
        invalidPublishRejected: true,
        studentDenied: true,
        unityLoadedWithoutRebuild: true,
        completedQuestions: 10,
        correctUnits: result.correctUnits,
        score: result.totalScore,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  console.log('CMS_BROWSER_PASS ' + published.id);
} catch (e) {
  await shot('failure').catch(() => {});
  fs.writeFileSync(
    path.join(evidence, 'failure.json'),
    JSON.stringify(
      { error: String(e), stamp, topicTitle, levelTitle, pageErrors: errors },
      null,
      2,
    ),
  );
  throw e;
} finally {
  await browser.close();
  await db.$disconnect();
}
