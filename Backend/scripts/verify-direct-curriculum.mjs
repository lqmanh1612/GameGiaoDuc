import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const origin = process.env.DIRECT_ORIGIN || 'http://localhost:3101';
const folder = path.resolve('../production/qa/evidence/direct-curriculum/player');
fs.mkdirSync(folder, { recursive: true });
const account = JSON.parse(fs.readFileSync('.runtime/mvp-acceptance.json', 'utf8'));
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
const context = await browser.newContext({
  viewport: { width: 1280, height: 1000 },
  deviceScaleFactor: 1.25,
});
let page, csrf;
const errors = [];
async function api(route, body) {
  if (!csrf)
    csrf = (await context.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json()))
      .csrfToken;
  const r =
    body === undefined
      ? await context.request.get(origin + '/api/v1' + route)
      : await context.request.post(origin + '/api/v1' + route, {
          headers: { 'X-CSRF-Token': csrf },
          data: body,
        });
  assert.equal(r.status(), 200, route);
  const value = await r.json();
  if (value.csrfToken) csrf = value.csrfToken;
  return value;
}
try {
  assert.equal(
    (await api('/auth/login', { username: account.DEMO_USERNAME, password: account.DEMO_PASSWORD }))
      .user.role,
    'STUDENT',
  );
  page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (/NullReferenceException|MissingReferenceException|InvalidOperationException/.test(m.text()))
      errors.push(m.text());
  });
  const response = (route) =>
    page
      .waitForResponse((r) => r.url().endsWith('/api/v1' + route) && r.status() === 200)
      .then(async (r) => {
        await r.finished();
        return r.json();
      });
  async function click(x, y) {
    const box = await page.locator('canvas').boundingBox();
    await page.mouse.click(box.x + (x * box.width) / 1280, box.y + (y * box.width) / 1280);
    await page.waitForTimeout(450);
  }
  async function perform(route, action) {
    const waiting = response(route);
    const [, data] = await Promise.all([action(), waiting]);
    await page.waitForTimeout(1000);
    return data;
  }
  const shot = (name) =>
    page.screenshot({ path: path.join(folder, name + '.png'), fullPage: true });
  const bootstrap = response('/topics');
  await page.goto(origin + '/game/');
  await page.waitForFunction(() => typeof game !== 'undefined' && game, null, { timeout: 180000 });
  await bootstrap;
  await page.waitForTimeout(1200);
  await shot('01-bootstrap-direct-curriculum');
  // The old two-card Home did not fetch /topics automatically. Its absence is
  // verified through actual API traffic plus the displayed production canvas.
  const popupPromise = page.waitForEvent('popup');
  await click(975, 56);
  const popup = await popupPromise;
  await popup.waitForURL((url) => url.pathname === '/cms/' && url.hash === '#student/settings');
  await popup.getByRole('heading', { name: 'Tài khoản của bạn', exact: true }).waitFor();
  await popup.close();
  await perform('/classrooms', () => click(756, 136));
  await shot('02-classes-still-reachable');
  await perform('/topics', () => click(650, 56));
  await perform('/history', () => click(973, 136));
  await shot('03-history-still-reachable');
  await perform('/topics', () => click(650, 56));
  await perform('/auth/logout', () => click(1148, 136));
  await shot('04-login');
  await click(300, 565);
  await page.keyboard.type(account.DEMO_USERNAME);
  await click(300, 661);
  await page.keyboard.type(account.DEMO_PASSWORD);
  const afterLogin = response('/topics');
  await perform('/auth/login', () => click(300, 737));
  const catalogue = await afterLogin;
  assert.ok(catalogue.topics.length > 0);
  await shot('05-ui-login-direct-curriculum');
  const topic = catalogue.topics.findIndex((t) => t.title === 'Toán cơ bản – Hành trình 5 bài');
  assert.ok(topic >= 0 && topic < 6);
  await perform('/topics/' + catalogue.topics[topic].id + '/units', () =>
    click(337 + (topic % 2) * 600, 310 + Math.floor(topic / 2) * 176),
  );
  await shot('06-learning-path-retained');
  await perform('/topics', () => click(650, 56));
  await page.setViewportSize({ width: 1280, height: 720 });
  const short = response('/topics');
  await page.reload();
  await page.waitForFunction(() => typeof game !== 'undefined' && game, null, { timeout: 180000 });
  await short;
  await page.waitForTimeout(1200);
  await shot('07-short-direct-curriculum');
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    path.join(folder, 'result.json'),
    JSON.stringify(
      {
        passed: true,
        observedAt: new Date().toISOString(),
        origin,
        authenticatedBootstrapDirectCurriculum: true,
        uiLoginDirectCurriculum: true,
        headerReturnsCurriculum: true,
        classesHistoryAccountReachable: true,
        shortViewport: true,
        errors,
      },
      null,
      2,
    ),
  );
  console.log('DIRECT_CURRICULUM_NAVIGATION_PASS');
} catch (e) {
  await page
    ?.screenshot({ path: path.join(folder, 'failure.png'), fullPage: true })
    .catch(() => {});
  throw e;
} finally {
  try {
    csrf = (await context.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json()))
      .csrfToken;
    await api('/auth/logout', {});
  } catch {}
  await browser.close();
}
