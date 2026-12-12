// Only the disposable database created by verify-completion may be used here.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
assert.match(
  new URL(process.env.ENTRY_QA_DATABASE_URL).pathname,
  /^\/gameduc_adr0011_ui_[a-f0-9]{32}$/,
);
const db = new PrismaClient({ datasourceUrl: process.env.ENTRY_QA_DATABASE_URL });
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
const folder = path.resolve('../production/qa/evidence/student-web-unity/player');
mkdirSync(folder, { recursive: true });
writeFileSync(
  path.join(folder, 'result.json'),
  JSON.stringify({ passed: false, status: 'running' }),
);
const origin = 'http://localhost:3101',
  errors = [];
function client(request) {
  let csrf;
  return async (route, data, expected = 200) => {
    if (!csrf)
      csrf = (await request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
    const r =
      data === undefined
        ? await request.get(origin + '/api/v1' + route)
        : await request.post(origin + '/api/v1' + route, {
            headers: { 'X-CSRF-Token': csrf },
            data,
          });
    const body = await r.json();
    if (Array.isArray(expected)) {
      assert.ok(expected.includes(r.status()));
      return { status: r.status(), body };
    }
    assert.equal(r.status(), expected, route + ' ' + JSON.stringify(body.error ?? ''));
    if (body.csrfToken) csrf = body.csrfToken;
    return body;
  };
}
async function actor(role) {
  const ctx = await browser.newContext(),
    api = client(ctx.request);
  const credentials = {
    username: 'curriculum-' + randomUUID().slice(0, 15),
    password: randomUUID(),
  };
  const u = await db.user.create({
    data: {
      ...credentials,
      password: undefined,
      passwordHash: await bcrypt.hash(credentials.password, 4),
      role,
      displayName: 'QA ' + role,
    },
  });
  await api('/auth/login', credentials);
  return { ctx, api, u, credentials };
}

let page;
try {
  const student = await actor('STUDENT');
  page = await student.ctx.newPage();
  await page.setViewportSize({ width: 1280, height: 900 });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (message) => {
    if (
      /(?:NullReference|MissingReference|InvalidOperation)Exception|Missing authored|Missing LearningScene/.test(
        message.text(),
      )
    )
      errors.push(message.text());
  });
  const me = page.waitForResponse((r) => r.url().endsWith('/api/v1/auth/me') && r.status() === 200);
  await page.goto(origin + '/game/');
  await page.waitForFunction(() => typeof game !== 'undefined' && game, null, { timeout: 180000 });
  await me;
  await page.waitForTimeout(1800);
  await page.screenshot({ path: path.join(folder, 'webgl-home.png'), fullPage: true });
  async function click(x, y) {
    const box = await page.locator('canvas').boundingBox();
    await page.mouse.click(box.x + (x * box.width) / 1280, box.y + (y * box.height) / 720);
    await page.waitForTimeout(1200);
  }
  const topics = page.waitForResponse(
    (r) => r.url().endsWith('/api/v1/topics') && r.status() === 200,
  );
  await click(327, 555);
  await topics;
  await page.screenshot({ path: path.join(folder, 'webgl-curriculum.png'), fullPage: true });
  await click(805, 50);
  const rooms = page.waitForResponse(
    (r) => r.url().endsWith('/api/v1/classrooms') && r.status() === 200,
  );
  await click(919, 555);
  await rooms;
  await page.screenshot({ path: path.join(folder, 'webgl-classrooms.png'), fullPage: true });
  await click(805, 50);
  const history = page.waitForResponse(
    (r) => r.url().endsWith('/api/v1/history') && r.status() === 200,
  );
  await click(160, 650);
  await history;
  await page.screenshot({ path: path.join(folder, 'webgl-history.png'), fullPage: true });
  await click(805, 50);
  const logout = page.waitForResponse(
    (r) => r.url().endsWith('/api/v1/auth/logout') && r.status() === 200,
  );
  await click(1100, 650);
  await logout;
  await page.screenshot({ path: path.join(folder, 'webgl-login.png'), fullPage: true });
  await click(220, 280);
  await page.keyboard.type(student.credentials.username);
  await click(220, 385);
  await page.keyboard.type(student.credentials.password);
  const login = page.waitForResponse(
    (r) => r.url().endsWith('/api/v1/auth/login') && r.status() === 200,
  );
  await click(220, 465);
  await login;
  await page.screenshot({ path: path.join(folder, 'webgl-relogin-home.png'), fullPage: true });
  // Confirm the post-login Home is actionable as well as the session bootstrap Home.
  const reloginTopics = page.waitForResponse(
    (r) => r.url().endsWith('/api/v1/topics') && r.status() === 200,
  );
  await click(327, 555);
  await reloginTopics;
  for (const [route, name] of [
    ['/practice/knowledge-defense/', 'defense'],
    ['/practice/monster-brawl/', 'brawl'],
  ]) {
    await page.goto(origin + route);
    await page.locator('#status').waitFor({ state: 'hidden', timeout: 180000 });
    await page.waitForTimeout(1800);
    const before = await page.screenshot({
      path: path.join(folder, 'webgl-' + name + '.png'),
      fullPage: true,
    });
    const phase =
      name === 'brawl'
        ? page.waitForEvent('console', { predicate: (m) => m.text().includes('MB_PHASE Quiz') })
        : null;
    await click(1050, name === 'brawl' ? 590 : 625);
    if (phase) await phase;
    const after = await page.screenshot({
      path: path.join(folder, 'webgl-' + name + '-started.png'),
      fullPage: true,
    });
    assert.notDeepEqual(before, after, name + ' start must change the rendered state');
  }
  assert.deepEqual(errors, []);
  writeFileSync(
    path.join(folder, 'result.json'),
    JSON.stringify(
      {
        passed: true,
        authenticatedBootHome: true,
        homeCurriculumClassNavigation: true,
        historyLogoutUiRelogin: true,
        threeProductionWebglClients: true,
        arcadeSampleStartTransitions: true,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  console.log('STUDENT_STYLE_PLAYER_PASS');
} catch (e) {
  await page
    ?.screenshot({ path: path.join(folder, 'failure.png'), fullPage: true })
    .catch(() => {});
  throw e;
} finally {
  await browser.close();
  await db.$disconnect();
}
