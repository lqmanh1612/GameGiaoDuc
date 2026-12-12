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
const folder = path.resolve('../production/qa/evidence/true-false');
fs.mkdirSync(folder, { recursive: true });
const local = JSON.parse(fs.readFileSync('.runtime/config.json', 'utf8'));
const browser = await chromium.launch({
  headless: true,
  executablePath: chromium.executablePath(),
  args: ['--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
page.setDefaultTimeout(25000);
const db = new PrismaClient(),
  errors: string[] = [];
page.on('pageerror', (e: Error) => errors.push(e.message));
const stamp = Date.now(),
  topicTitle = 'TF QA ' + stamp,
  levelTitle = 'Đúng Sai CMS ' + stamp,
  unitTitle = 'Chương Đúng Sai';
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
  for (let i = 1; i <= 10; i++) {
    await press('Câu hỏi mới');
    await page.getByLabel('Loại câu hỏi', { exact: true }).selectOption('TRUE_FALSE');
    assert.equal(await page.getByLabel('Số đáp án', { exact: true }).isDisabled(), true);
    await page
      .getByLabel('Nội dung câu hỏi', { exact: true })
      .fill(`TF ${stamp} câu ${i}: Một phần hai bằng hai phần tư.`);
    await page
      .getByLabel('Giải thích', { exact: true })
      .fill('Nhân cả tử và mẫu của 1/2 với 2 được 2/4.');
    await page.getByLabel('Đáp án đúng', { exact: true }).selectOption('true');
    await press('Lưu nháp câu hỏi');
    assert.equal(await page.getByLabel('Loại câu hỏi', { exact: true }).isDisabled(), true);
    await press('Xuất bản câu hỏi');
  }
  await shot('01-cms-true-false');
  await press('Chủ đề và bài học');
  await page.getByLabel('Tên chủ đề', { exact: true }).fill(topicTitle);
  await page.getByLabel('Thứ tự chủ đề', { exact: true }).fill('9002');
  await press('Tạo chủ đề nháp');
  await page.getByLabel('Chủ đề đang soạn', { exact: true }).selectOption({ label: topicTitle });
  await press('Xuất bản chủ đề');
  await page.getByLabel('Tên chương', { exact: true }).fill(unitTitle);
  await press('Tạo chương nháp');
  await press('Xuất bản chương');
  await press('Quiz Set');
  await page.getByLabel('Chủ đề', { exact: true }).selectOption({ label: topicTitle });
  await page.getByLabel('Tên Quiz Set', { exact: true }).fill('Bộ trộn TF ' + stamp);
  for (let i = 1; i <= 10; i++)
    await page.getByRole('checkbox', { name: new RegExp(`TF ${stamp} câu ${i}:`) }).check();
  const content = await (await page.request.get('http://localhost:3100/api/v1/cms/content')).json();
  const extra = content.questions.find(
    (q: any) => q.type === 'MULTIPLE_CHOICE' && q.status === 'PUBLISHED',
  );
  assert.ok(extra);
  const extraText = extra.draft?.content.text || extra.revisions[0].content.text;
  await page
    .getByRole('checkbox', { name: extraText + ' (PUBLISHED)', exact: true })
    .first()
    .check();
  await press('Tạo Quiz Set nháp');
  const article = page
    .locator('article')
    .filter({ has: page.getByRole('heading', { name: 'Bộ trộn TF ' + stamp, exact: true }) });
  await article.getByRole('button', { name: 'Xuất bản Quiz Set', exact: true }).click();
  await page.getByText('Đã xuất bản Quiz Set.', { exact: true }).waitFor();
  await press('Chủ đề và bài học');
  await page
    .getByLabel('Chương của bài', { exact: true })
    .selectOption({ label: topicTitle + ' / ' + unitTitle });
  await page.getByLabel('Tên bài học', { exact: true }).fill(levelTitle);
  await page
    .getByLabel('Mục tiêu bài học', { exact: true })
    .fill('Kiểm chứng bài Đúng/Sai từ Quiz Set có cả MCQ và TF.');
  await page.getByLabel('Loại minigame', { exact: true }).selectOption('TRUE_FALSE');
  await page
    .getByLabel('Quiz Set đã xuất bản', { exact: true })
    .selectOption({ label: 'Bộ trộn TF ' + stamp + ' · phiên bản 1' });
  await press('Lưu nháp bài học');
  await press('Xem trước bài học');
  await page.getByText('Sẵn sàng xuất bản.', { exact: true }).waitFor();
  await page
    .getByText('Có 10 câu đúng loại · dùng tối đa 10 câu · 15 giây/câu.', { exact: true })
    .waitFor();
  await shot('02-cms-preview');
  await press('Xuất bản bài học');
  await shot('03-cms-published');
  const level = await db.level.findFirstOrThrow({
    where: { title: levelTitle },
    include: { publishedRevision: true },
  });
  assert.equal(level.publishedRevision?.gameMode, 'TRUE_FALSE');
  const proof = {
    passed: true,
    observedAt: new Date().toISOString(),
    stamp,
    topicId: level.topicId,
    levelId: level.id,
    levelTitle,
    gameMode: 'TRUE_FALSE',
    mixedSet: true,
    eligibleQuestions: 10,
    pageErrors: errors,
  };
  assert.equal(errors.length, 0);
  fs.writeFileSync(path.join(folder, 'cms-content.json'), JSON.stringify(proof, null, 2));
  fs.writeFileSync(
    '.runtime/true-false-windows.json',
    JSON.stringify({
      DEMO_USERNAME: local.DEMO_USERNAME,
      DEMO_PASSWORD: local.DEMO_PASSWORD,
      topicId: level.topicId,
      levelId: level.id,
      expiryWaitSeconds: 50,
    }),
  );
  console.log('TF_CMS_UI_PASS ' + level.id);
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
