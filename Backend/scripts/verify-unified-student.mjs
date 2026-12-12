// Pixel/UI acceptance of the exact release WebGL player; no debug SendMessage.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
const f = JSON.parse(fs.readFileSync('.runtime/unified-student-fixture.json', 'utf8'));
assert.match(f.database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
const origin = 'http://localhost:3101',
  folder = path.resolve('../production/qa/evidence/unified-student-unity');
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } }),
  page = await context.newPage();
const errors = [],
  calls = [],
  checks = [];
let popupCount = 0;
page.on('pageerror', (e) => errors.push(e.message));
page.on('popup', () => popupCount++);
page.on('console', (m) => {
  if (
    /(?:NullReference|MissingReference|InvalidOperation|Argument)Exception|Missing authored/.test(
      m.text(),
    )
  )
    errors.push(m.text());
});
page.on('response', (r) => {
  if (r.url().includes('/api/v1/'))
    calls.push({
      path: new URL(r.url()).pathname,
      status: r.status(),
      method: r.request().method(),
    });
});
const pause = (ms) => page.waitForTimeout(ms),
  shot = (name) =>
    page.screenshot({ path: path.join(folder, 'webgl-' + name + '.png'), fullPage: true });
async function click(x, y) {
  const b = await page.locator('canvas').boundingBox();
  await page.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.width) / 1280);
  await pause(300);
}
async function field(x, y, text) {
  await click(x, y);
  await page.keyboard.press('Control+A');
  await page.keyboard.type(text);
}
function response(suffix, method = 'GET') {
  return page.waitForResponse(
    (r) =>
      new URL(r.url()).pathname.endsWith('/api/v1' + suffix) && r.request().method() === method,
    { timeout: 30000 },
  );
}
async function act(x, y, suffix, method = 'GET', status = 200) {
  const pending = response(suffix, method);
  await click(x, y);
  const r = await pending;
  assert.equal(r.status(), status, suffix);
  const body = await r.json();
  await pause(350);
  return body;
}
async function load(query) {
  const me = response('/auth/me');
  await page.goto(origin + '/game/' + query);
  await page.waitForFunction(() => typeof game !== 'undefined' && game, null, { timeout: 240000 });
  await me;
  await pause(1000);
}
async function api(route) {
  const r = await context.request.get(origin + '/api/v1' + route);
  assert.equal(r.status(), 200, route);
  return r.json();
}
async function chooser() {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await load('?student=classes&classroomId=' + f.classroomId + '&quizSetId=' + f.quizSetId);
  await shot('chooser');
}
async function startClassic(mode) {
  await click(230, 340);
  await click([465, 745, 1025][mode], 574);
  const created = await act(1054, 660, '/practice/runs', 'POST');
  const run = await api('/practice/runs/' + created.id);
  await pause(350);
  return { id: created.id, run };
}
async function quiz(mode) {
  const { id, run } = await startClassic(mode);
  for (let i = 0; i < run.questions.length; i++) {
    const q = run.questions[i],
      pending = response('/practice/runs/' + id + '/answers', 'POST');
    if (mode === 2) {
      for (const [left, card] of q.left.entries()) {
        const right = q.right.findIndex(
          (r) => r.text === { Một: '1', Hai: '2', Ba: '3' }[card.text],
        );
        assert.ok(right >= 0);
        await click(270, 334 + 52 * left);
        await click(1000, 334 + 52 * right);
      }
      await click(1040, 661);
    } else {
      const correct = mode === 1 ? 'Đúng' : i === 0 ? '3' : '4',
        index = q.options.findIndex((o) => o.text === correct);
      assert.ok(index >= 0);
      await click(index % 2 === 0 ? 339 : 941, 508 + Math.floor(index / 2) * 86);
    }
    const r = await pending;
    assert.equal(r.status(), 200);
    await pause(550);
    if (i === 0) await shot('feedback-' + mode);
    await click(1043, 592);
    await pause(400);
  }
  const saved = await api('/practice/runs/' + id);
  assert.equal(saved.status, 'ANSWERED');
  assert.equal(saved.feedback.length, mode === 2 ? 5 : 10);
  await shot('results-' + mode);
  if (mode === 0) {
    await click(313, 702);
    await shot('wrong-review');
    await click(1125, 134);
  }
  await act(969, 702, '/practice/quiz-sets');
  assert.ok(page.url().includes('/game/'));
  checks.push('classic-' + mode + '-answers-results-return');
}
try {
  // Confirm student links use Unity and staff pages remain React CMS.
  for (const [hash, target] of [
    ['home', 'entry'],
    ['login/student', 'login'],
    ['register/student', 'register'],
    ['student/history', 'history'],
    ['student/settings', 'settings'],
  ]) {
    const p = await context.newPage();
    await p.goto(origin + '/cms/#' + hash);
    await p.waitForURL('**/game/?student=' + target, { timeout: 20000 });
    await p.close();
  }
  checks.push('legacy-student-portals-enter-Unity');
  await load('?student=login');
  await shot('login');
  await field(300, 565, f.username);
  await field(300, 661, f.password);
  await act(300, 737, '/auth/login', 'POST');
  await pause(700);
  await shot('curriculum');
  const officialBefore = await api('/history');
  await act(756, 136, '/classrooms');
  await shot('classes');
  await act(233, 538, '/practice/quiz-sets');
  await shot('chooser');
  for (let mode = 0; mode < 3; mode++) await quiz(mode);
  const history = await api('/practice/history');
  assert.ok(history.runs.filter((r) => r.status === 'ANSWERED').length >= 3);
  assert.deepEqual(await api('/history'), officialBefore);
  checks.push('practice-does-not-award-official-progress');
  // Reload an active practice run and resume at the stored prefix.
  const active = await startClassic(0);
  await act(339, 508, '/practice/runs/' + active.id + '/answers', 'POST');
  await click(1043, 592);
  await load('?run=' + active.id);
  const resumed = await api('/practice/runs/' + active.id);
  assert.equal(resumed.feedback.length, 1);
  await shot('resumed-question');
  checks.push('active-quiz-resume-after-reload');
  await chooser();
  await act(974, 56, '/account');
  await shot('account');
  assert.equal(popupCount, 0);
  assert.deepEqual(errors, []);
  const hash = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  const root = '../Builds/UnifiedStudent20261126';
  const files = [
    root + '/Windows/GameGiaoDuc.exe',
    root + '/Windows/GameGiaoDuc_Data/Managed/Assembly-CSharp.dll',
    root + '/Windows/GameGiaoDuc_Data/globalgamemanagers',
    root + '/WebGL/index.html',
    ...fs.readdirSync(root + '/WebGL/Build').map((n) => root + '/WebGL/Build/' + n),
  ];
  fs.writeFileSync(
    path.join(folder, 'webgl-proof.json'),
    JSON.stringify(
      {
        passed: true,
        checks,
        popupCount,
        errors,
        calls,
        buildHashes: files.map((file) => ({ file: file.replace('../', ''), sha256: hash(file) })),
      },
      null,
      2,
    ),
  );
  console.log('UNIFIED_WEBGL_QUIZ_PASS');
} catch (e) {
  await shot('failure').catch(() => {});
  fs.writeFileSync(
    path.join(folder, 'webgl-failure.json'),
    JSON.stringify({ error: String(e), checks, errors, calls }, null, 2),
  );
  throw e;
} finally {
  await context.close();
  await browser.close();
}
