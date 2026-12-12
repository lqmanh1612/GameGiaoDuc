import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
  'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const local = JSON.parse(fs.readFileSync('.runtime/config.json', 'utf8')),
  folder = path.resolve('../production/qa/evidence/mvp-acceptance'),
  browser = await chromium.launch({ headless: true, executablePath: chromium.executablePath() });
const clips: string[] = [];
try {
  for (const phase of ['authoring', 'reports']) {
    const ctx = await browser.newContext({
        viewport: { width: 1366, height: 1000 },
        recordVideo: { dir: folder + '/video', size: { width: 1366, height: 1000 } },
      }),
      p = await ctx.newPage();
    await p.goto('http://localhost:3100/cms/');
    await p.getByLabel('Tên đăng nhập', { exact: true }).fill(local.TEACHER_USERNAME);
    await p.getByLabel('Mật khẩu', { exact: true }).fill(local.TEACHER_PASSWORD);
    await p.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await p.getByRole('button', { name: 'Đăng xuất', exact: true }).waitFor();
    if (phase === 'authoring') {
      await p.getByRole('button', { name: 'Chủ đề và bài học', exact: true }).click();
      await p
        .locator('article')
        .filter({ has: p.getByText('Classic đầu tiên', { exact: true }) })
        .getByRole('button', { name: 'Chỉnh bài học', exact: true })
        .click();
      await p.getByRole('button', { name: 'Xem trước bài học', exact: true }).click();
      await p.getByRole('region', { name: 'Xem trước bài học' }).scrollIntoViewIfNeeded();
    } else {
      await p.getByRole('button', { name: 'Báo cáo', exact: true }).click();
      await p.getByText('Theo bài học', { exact: true }).waitFor();
      await p.getByText('Theo bài học', { exact: true }).scrollIntoViewIfNeeded();
    }
    await p.waitForTimeout(2500);
    await p.screenshot({ path: folder + '/cms-' + phase + '.png', fullPage: true });
    const video = p.video();
    await ctx.close();
    clips.push(await video.path());
  }
  fs.writeFileSync(
    folder + '/cms-video-clips.json',
    JSON.stringify(
      {
        observedAt: new Date().toISOString(),
        authoring: clips[0],
        reports: clips[1],
        note: 'Actual Teacher preview and reports; existing content published through API before game run. No new publication in this recording.',
      },
      null,
      2,
    ),
  );
  console.log('CMS_VIDEO_CLIPS_RECORDED');
} finally {
  await browser.close();
}
