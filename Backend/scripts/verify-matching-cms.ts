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
const folder = path.resolve('../production/qa/evidence/matching');
fs.mkdirSync(folder, { recursive: true });
const local = JSON.parse(fs.readFileSync('.runtime/config.json', 'utf8')),
  db = new PrismaClient();
const browser = await chromium.launch({
  headless: true,
  executablePath: chromium.executablePath(),
  args: ['--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
page.setDefaultTimeout(25000);
const errors: string[] = [];
page.on('pageerror', (e: Error) => errors.push(e.message));
const stamp = Date.now(),
  topicTitle = 'Matching QA ' + stamp,
  unitTitle = 'Chương ghép phân số',
  levelTitle = 'Ghép cặp CMS ' + stamp,
  left = ['1/2', '1/3', '1/4', '3/4'],
  right = ['2/4', '2/6', '2/8', '6/8'],
  answers: { boardText: string; leftText: string; rightText: string }[] = [];
async function press(name: string) {
  await page.getByRole('button', { name, exact: true }).click();
  await page.getByText('Đang xử lý…', { exact: true }).waitFor({ state: 'hidden' });
}
async function shot(name: string) {
  await page.screenshot({ path: path.join(folder, name + '.png'), fullPage: true });
}
try {
  await page.goto('http://localhost:3100/cms/');
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(local.TEACHER_USERNAME);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(local.TEACHER_PASSWORD);
  await press('Đăng nhập');
  await page.getByRole('heading', { name: 'Ngân hàng câu hỏi' }).waitFor();
  for (let i = 1; i <= 5; i++) {
    await press('Câu hỏi mới');
    await page.getByLabel('Loại câu hỏi', { exact: true }).selectOption('MATCHING');
    await page.getByLabel('Số cặp', { exact: true }).selectOption('4');
    const boardText = `Matching ${stamp} bảng ${i}: Ghép các phân số bằng nhau.`;
    await page.getByLabel('Nội dung câu hỏi', { exact: true }).fill(boardText);
    await page
      .getByLabel('Giải thích', { exact: true })
      .fill('Nhân cả tử và mẫu với cùng một số khác 0.');
    for (let j = 0; j < 4; j++) {
      await page.getByLabel('Cặp ' + (j + 1) + ' bên trái', { exact: true }).fill(left[j]);
      await page.getByLabel('Cặp ' + (j + 1) + ' bên phải', { exact: true }).fill(right[j]);
      answers.push({ boardText, leftText: left[j], rightText: right[j] });
    }
    await press('Lưu nháp câu hỏi');
    assert.equal(await page.getByLabel('Loại câu hỏi', { exact: true }).isDisabled(), true);
    await press('Xuất bản câu hỏi');
  }
  await shot('01-cms-board');
  await press('Chủ đề và bài học');
  await page.getByLabel('Tên chủ đề', { exact: true }).fill(topicTitle);
  await page.getByLabel('Thứ tự chủ đề', { exact: true }).fill('9003');
  await press('Tạo chủ đề nháp');
  await page.getByLabel('Chủ đề đang soạn', { exact: true }).selectOption({ label: topicTitle });
  await press('Xuất bản chủ đề');
  await page.getByLabel('Tên chương', { exact: true }).fill(unitTitle);
  await press('Tạo chương nháp');
  await press('Xuất bản chương');
  await press('Quiz Set');
  await page.getByLabel('Chủ đề', { exact: true }).selectOption({ label: topicTitle });
  await page.getByLabel('Tên Quiz Set', { exact: true }).fill('Bộ ghép phân số ' + stamp);
  for (let i = 1; i <= 5; i++)
    await page.getByRole('checkbox', { name: new RegExp(`Matching ${stamp} bảng ${i}:`) }).check();
  await press('Tạo Quiz Set nháp');
  const article = page
    .locator('article')
    .filter({ has: page.getByRole('heading', { name: 'Bộ ghép phân số ' + stamp, exact: true }) });
  await article.getByRole('button', { name: 'Xuất bản Quiz Set', exact: true }).click();
  await page.getByText('Đã xuất bản Quiz Set.', { exact: true }).waitFor();
  await press('Chủ đề và bài học');
  await page
    .getByLabel('Chương của bài', { exact: true })
    .selectOption({ label: topicTitle + ' / ' + unitTitle });
  await page.getByLabel('Tên bài học', { exact: true }).fill(levelTitle);
  await page
    .getByLabel('Mục tiêu bài học', { exact: true })
    .fill('Ghép phân số tương đương, giữ điểm từng cặp đúng khi hết giờ hợp lệ.');
  await page.getByLabel('Loại minigame', { exact: true }).selectOption('MATCHING_PAIRS');
  await page
    .getByLabel('Quiz Set đã xuất bản', { exact: true })
    .selectOption({ label: 'Bộ ghép phân số ' + stamp + ' · phiên bản 1' });
  await press('Lưu nháp bài học');
  await press('Xem trước bài học');
  await page.getByText('Sẵn sàng xuất bản.', { exact: true }).waitFor();
  await page
    .getByText('Có 5 bảng đúng loại · dùng tối đa 5 bảng · 45 giây/bảng.', { exact: true })
    .waitFor();
  await shot('02-cms-preview');
  await press('Xuất bản bài học');
  await shot('03-cms-published');
  const level = await db.level.findFirstOrThrow({
    where: { title: levelTitle },
    include: { publishedRevision: true },
  });
  assert.equal(level.publishedRevision?.gameMode, 'MATCHING_PAIRS');
  assert.equal((level.publishedRevision!.rules as any).version, 2);
  assert.equal(errors.length, 0);
  fs.writeFileSync(
    path.join(folder, 'cms-content.json'),
    JSON.stringify(
      {
        passed: true,
        observedAt: new Date().toISOString(),
        stamp,
        topicId: level.topicId,
        levelId: level.id,
        levelTitle,
        gameMode: 'MATCHING_PAIRS',
        boards: 5,
        pairsPerBoard: 4,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  fs.writeFileSync(
    '.runtime/matching-windows.json',
    JSON.stringify({
      DEMO_USERNAME: local.DEMO_USERNAME,
      DEMO_PASSWORD: local.DEMO_PASSWORD,
      topicId: level.topicId,
      levelId: level.id,
      expiryWaitSeconds: 50,
      matchingTimeoutFirst: true,
      matchingAnswers: answers,
    }),
  );
  console.log('MATCHING_CMS_UI_PASS ' + level.id);
} catch (e) {
  await shot('cms-failure').catch(() => {});
  fs.writeFileSync(
    path.join(folder, 'cms-failure.json'),
    JSON.stringify({ error: String(e), stamp, pageErrors: errors }, null, 2),
  );
  throw e;
} finally {
  await browser.close();
  await db.$disconnect();
}
