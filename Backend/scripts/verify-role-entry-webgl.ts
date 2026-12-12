import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
  'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const fixture = JSON.parse(fs.readFileSync('.runtime/mvp-acceptance.json', 'utf8')),
  folder = path.resolve('../production/qa/evidence/role-entry');
const browser = await chromium.launch({
    headless: true,
    executablePath: chromium.executablePath(),
    args: ['--enable-unsafe-swiftshader'],
  }),
  context = await browser.newContext({ viewport: { width: 1366, height: 1000 } }),
  page = await context.newPage(),
  errors: string[] = [];
page.setDefaultTimeout(120000);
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
async function click(x: number, y: number) {
  const b = await page.locator('canvas').boundingBox();
  assert.ok(b);
  await page.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.height) / 720);
}
async function reply(pattern: string, action: () => Promise<void>) {
  const before = await page.evaluate(() => (window as any).__qaReplies.length);
  await action();
  await page.waitForFunction(
    ({ pattern, before }: any) =>
      (window as any).__qaReplies
        .slice(before)
        .some((r: any) => r.url.includes(pattern) && r.status === 200),
    { pattern, before },
  );
  await page.waitForTimeout(350);
  return page.evaluate(
    ({ pattern, before }: any) =>
      (window as any).__qaReplies
        .slice(before)
        .find((r: any) => r.url.includes(pattern) && r.status === 200).data,
    { pattern, before },
  );
}
try {
  const boot = page.waitForResponse((r: any) => r.url().endsWith('/auth/me'));
  await page.goto('http://localhost:3100/game/qa.html');
  await page.waitForFunction(() => {
    const b = document.querySelector('#qa-run') as HTMLButtonElement;
    return b && !b.disabled;
  });
  await boot;
  await page.waitForTimeout(1000);
  await page.screenshot({ path: folder + '/06-webgl-role-login.png', fullPage: true });
  for (const [portal, y, title] of [
    ['teacher', 463, 'Đăng nhập giáo viên'],
    ['admin', 647, 'Đăng nhập quản trị viên'],
  ] as const) {
    const popupPromise = page.waitForEvent('popup');
    await click(180, y);
    const popup = await popupPromise;
    await popup.waitForLoadState('domcontentloaded');
    assert.equal(new URL(popup.url()).searchParams.get('portal'), portal);
    await popup.getByRole('heading', { name: title, exact: true }).waitFor();
    await popup.close();
  }
  await click(640, 316);
  await page.waitForTimeout(250);
  await page.keyboard.type(fixture.DEMO_USERNAME, { delay: 30 });
  await click(640, 416);
  await page.waitForTimeout(250);
  await page.keyboard.type(fixture.DEMO_PASSWORD, { delay: 25 });
  const topics = await reply('/topics', () => click(640, 565));
  assert.ok(topics.topics.length > 0);
  await page.screenshot({ path: folder + '/07-webgl-student-topics.png', fullPage: true });
  assert.equal(errors.length, 0);
  fs.writeFileSync(
    folder + '/webgl-result.json',
    JSON.stringify(
      {
        passed: true,
        observedAt: new Date().toISOString(),
        teacherPortalPopup: true,
        adminPortalPopup: true,
        studentLoginAndAuthenticatedTopics: true,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  console.log('ROLE_ENTRY_WEBGL_PASS');
} catch (e) {
  await page.screenshot({ path: folder + '/webgl-failure.png', fullPage: true }).catch(() => {});
  throw e;
} finally {
  await context.close();
  await browser.close();
}
