// Isolated UI acceptance against a production player; no development SendMessage hooks.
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
const folder = path.resolve('../production/qa/evidence/student-web-fidelity/player');
mkdirSync(folder, { recursive: true });
writeFileSync(
  path.join(folder, 'result.json'),
  JSON.stringify({ passed: false, status: 'running' }),
);
const origin = 'http://localhost:3101',
  errors = [];
let page;
try {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 1000 },
    deviceScaleFactor: 1.25,
  });
  const credentials = { username: 'web-ui-' + randomUUID().slice(0, 15), password: randomUUID() };
  await db.user.create({
    data: {
      username: credentials.username,
      passwordHash: await bcrypt.hash(credentials.password, 4),
      role: 'STUDENT',
      displayName: 'Học sinh QA',
    },
  });
  const csrf = (await ctx.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json()))
    .csrfToken;
  assert.equal(
    (
      await ctx.request.post(origin + '/api/v1/auth/login', {
        headers: { 'X-CSRF-Token': csrf },
        data: credentials,
      })
    ).status(),
    200,
  );
  page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (
      /(?:NullReference|MissingReference|InvalidOperation)Exception|Missing authored|Missing LearningScene/.test(
        m.text(),
      )
    )
      errors.push(m.text());
  });
  const response = (route) =>
    page.waitForResponse((r) => r.url().endsWith('/api/v1' + route) && r.status() === 200);
  async function click(x, y) {
    const box = await page.locator('canvas').boundingBox();
    // The new full-height canvas scales its authored1280px width, not a fixed16:9 height.
    await page.mouse.click(box.x + (x * box.width) / 1280, box.y + (y * box.width) / 1280);
    await page.waitForTimeout(700);
  }
  const capture = (name) =>
    page.screenshot({ path: path.join(folder, name + '.png'), fullPage: true });
  const me = response('/auth/me');
  await page.goto(origin + '/game/');
  await page.waitForFunction(() => typeof game !== 'undefined' && game, null, { timeout: 180000 });
  await me;
  await page.waitForTimeout(1200);
  await capture('home');
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.waitForTimeout(900);
  await capture('home-wide');
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.waitForTimeout(900);
  let pending = response('/topics');
  await click(160, 784);
  await pending;
  await capture('curriculum');
  await click(650, 55);
  pending = response('/classrooms');
  await click(770, 784);
  await pending;
  await capture('classrooms');
  await click(650, 55);
  await page.mouse.move(500, 600);
  await page.mouse.wheel(0, 1000);
  await page.waitForTimeout(1000);
  await capture('home-scroll');
  pending = response('/history');
  await click(190, 790);
  await pending;
  await capture('history');
  await click(650, 55);
  pending = response('/auth/logout');
  await click(1170, 57);
  await pending;
  await capture('login');
  await click(300, 565);
  await page.keyboard.type(credentials.username);
  await click(300, 661);
  await page.keyboard.type(credentials.password);
  pending = response('/auth/login');
  await click(300, 737);
  await pending;
  await capture('relogin-home');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(1000);
  await capture('home-short');
  await page.mouse.move(500, 500);
  await page.mouse.wheel(0, 1000);
  await page.waitForTimeout(1000);
  await capture('home-short-scroll');
  // One wheel event moves252 authored pixels on the installed Unity input system;
  // it does not jump to the bottom of the page. Click the visibly reached CTA.
  pending = response('/topics');
  await click(160, 532);
  await pending;
  assert.deepEqual(errors, []);
  writeFileSync(
    path.join(folder, 'result.json'),
    JSON.stringify(
      {
        passed: true,
        bootstrapHome: true,
        curriculumClassHistoryLogout: true,
        uiRelogin: true,
        shortViewportScrollAction: true,
        browserDeviceScaleFactor: 1.25,
        errors,
      },
      null,
      2,
    ),
  );
  console.log('STUDENT_WEB_FIDELITY_PASS');
} catch (error) {
  await page
    ?.screenshot({ path: path.join(folder, 'failure.png'), fullPage: true })
    .catch(() => {});
  throw error;
} finally {
  await browser.close();
  await db.$disconnect();
}
