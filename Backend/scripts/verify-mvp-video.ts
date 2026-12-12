import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
  ),
  folder = path.resolve('../production/qa/evidence/mvp-acceptance'),
  browser = await chromium.launch({ headless: true, executablePath: chromium.executablePath() }),
  page = await browser.newPage();
try {
  await page.goto('file:///' + path.join(folder, 'mvp-demo.html').replaceAll('\\', '/'));
  const durations: number[] = [];
  for (let i = 0; i < 3; i++) {
    await page.locator('#nav button').nth(i).click();
    await page.waitForFunction(() => {
      const v = document.querySelector('video')!;
      return v.readyState >= 2 && !v.error;
    });
    const d = await page.locator('video').evaluate((v: HTMLVideoElement) => v.duration);
    assert.ok(d > 0);
    durations.push(d);
    await page.locator('video').evaluate((v: HTMLVideoElement) => v.pause());
  }
  fs.writeFileSync(
    folder + '/video-verification.json',
    JSON.stringify(
      {
        passed: true,
        observedAt: new Date().toISOString(),
        clips: 3,
        decodedInChromium: true,
        durationsSeconds: durations,
        format: 'Original WebM recordings in HTML playlist, not one uninterrupted capture',
      },
      null,
      2,
    ),
  );
  console.log('MVP_VIDEO_PLAYLIST_PASS');
} finally {
  await browser.close();
}
