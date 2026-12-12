import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const f = JSON.parse(fs.readFileSync('.runtime/unified-student-fixture.json'));
assert.match(f.database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
const origin = 'http://localhost:3101',
  folder = path.resolve('../production/qa/evidence/interaction-highlight');
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const require = createRequire(import.meta.url),
  deps =
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/';
const { chromium } = require(deps + 'playwright'),
  sharp = require(deps + 'sharp');
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] }),
  ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } }),
  page = await ctx.newPage();
const errors = [],
  checks = [];
let phase;
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  const t = m.text().trim();
  const match = /^KD_PHASE (\w+)/.exec(t);
  if (match) phase = match[1];
  if (
    /(?:NullReference|MissingReference|InvalidOperation|Argument)Exception|Missing authored/.test(t)
  )
    errors.push(t);
});
let csrf = (await ctx.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
async function api(route, data, status = 200) {
  const r =
    data === undefined
      ? await ctx.request.get(origin + '/api/v1' + route)
      : await ctx.request.post(origin + '/api/v1' + route, {
          headers: { 'X-CSRF-Token': csrf },
          data,
        });
  const b = await r.json();
  assert.equal(r.status(), status, route);
  if (b.csrfToken) csrf = b.csrfToken;
  return b;
}
const wait = (ms) => page.waitForTimeout(ms),
  shot = (n) => page.screenshot({ path: path.join(folder, 'webgl-' + n + '.png') });
async function move(x, y) {
  const b = await page.locator('canvas').boundingBox();
  await page.mouse.move(b.x + (x * b.width) / 1280, b.y + (y * b.width) / 1280);
  await wait(200);
}
async function click(x, y) {
  const b = await page.locator('canvas').boundingBox();
  await page.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.width) / 1280);
  await wait(250);
}
async function gold(box) {
  const b = await page.locator('canvas').boundingBox();
  const png = await page.screenshot();
  const clip = {
    left: Math.max(0, Math.round(b.x + (box[0] * b.width) / 1280)),
    top: Math.max(0, Math.round(b.y + (box[1] * b.width) / 1280)),
    width: Math.round((box[2] * b.width) / 1280),
    height: Math.round((box[3] * b.width) / 1280),
  };
  const { data, info } = await sharp(png)
    .extract(clip)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let n = 0;
  for (let i = 0; i < data.length; i += info.channels)
    if (data[i] > 210 && data[i + 1] > 145 && data[i + 1] < 245 && data[i + 2] < 195) n++;
  return n;
}
async function hover(name, x, y, box, enabled = true) {
  await move(1265, 705);
  const before = await gold(box);
  await move(x, y);
  const during = await gold(box);
  await shot(name + '-hover');
  if (enabled) assert.ok(during - before > 25, name + ' must gain a visible gold ring');
  else assert.ok(during - before < 12, name + ' disabled control must not highlight');
  await move(1265, 705);
  const after = await gold(box);
  assert.ok(Math.abs(after - before) < 12, name + ' hover must clear');
  checks.push({ name, before, during, after, enabled });
}
async function ready() {
  await page.waitForFunction(() => typeof game !== 'undefined' && game, null, { timeout: 240000 });
  await wait(700);
}
async function phaseIs(wanted) {
  const end = Date.now() + 20000;
  while (Date.now() < end) {
    if (phase === wanted) return;
    await wait(80);
  }
  throw Error('Missing phase ' + wanted + ' got ' + phase);
}
try {
  // First rendered landing screen, then API-backed dynamic student cards.
  await page.goto(origin + '/game/');
  await ready();
  await hover('entry-student', 198, 600, [45, 560, 330, 90]);
  await api('/auth/login', { username: f.username, password: f.password, portal: 'STUDENT' });
  await api('/classrooms/join', { code: f.classCode });
  const sets = page.waitForResponse(
    (r) => r.url().includes('/practice/quiz-sets') && r.status() === 200,
  );
  await page.goto(
    origin + '/game/?student=classes&classroomId=' + f.classroomId + '&quizSetId=' + f.quizSetId,
  );
  await ready();
  await sets;
  await hover('minigame-defense-card', 635, 340, [435, 260, 380, 200]);
  await click(635, 340);
  const made = page.waitForResponse(
    (r) => r.url().endsWith('/practice/runs') && r.request().method() === 'POST',
  );
  await click(1054, 660);
  const id = (await (await made).json()).id;
  const run = await api('/practice/runs/' + id);
  await phaseIs('Welcome');
  await page.setViewportSize({ width: 1280, height: 720 });
  await wait(300);
  await hover('map-choice', 220, 250, [48, 150, 370, 280]);
  await hover('difficulty', 330, 490, [240, 468, 195, 45]);
  await click(1081, 592);
  await phaseIs('Quiz');
  for (let i = 0; i < 3; i++) {
    const n = run.questions[i].options.findIndex((o) => o.text === '4');
    assert.ok(n >= 0);
    if (i === 0) await hover('answer', 1094, 249 + 36.8 * n, [940, 232 + 36.8 * n, 310, 34]);
    const grade = page.waitForResponse((r) =>
      r.url().endsWith('/practice/runs/' + id + '/answers'),
    );
    await click(1094, 249 + 36.8 * n);
    assert.equal((await grade).status(), 200);
    await phaseIs('Feedback');
    await click(1094, 632);
  }
  await phaseIs('Build');
  for (let i = 0; i < 6; i++)
    await hover(
      'owl-' + i,
      (1154 + 26 + (i % 2) * 194 + 90) * 0.8,
      (133 + 108 + Math.floor(i / 2) * 65 + 28) * 0.8,
      [
        (1154 + 26 + (i % 2) * 194) * 0.8,
        (133 + 108 + Math.floor(i / 2) * 65) * 0.8,
        181 * 0.8,
        57 * 0.8,
      ],
    );
  const data = JSON.parse(fs.readFileSync('../Assets/_Game/Resources/KnowledgeDefenseV2.json'));
  await click(1016, 216);
  const pad = data.maps[0].pads[0];
  await hover('empty-build-pad', (34 + pad.x) * 0.8, (194 + pad.y) * 0.8, [
    (34 + pad.x - 27) * 0.8,
    (194 + pad.y - 27) * 0.8,
    54 * 0.8,
    54 * 0.8,
  ]);
  for (const p of data.maps[0].pads.slice(0, 3)) await click((34 + p.x) * 0.8, (194 + p.y) * 0.8);
  await click(1016, 568);
  await hover('unaffordable-upgrade', 1016, 568, [942, 550, 145, 32], false);
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    path.join(folder, 'webgl-proof.json'),
    JSON.stringify(
      {
        passed: true,
        checks,
        errors,
        actualMouseInteractions: true,
        serverGradedAnswers: 3,
        inspectorAuthoredFrames: true,
      },
      null,
      2,
    ),
  );
  console.log('INTERACTION_HIGHLIGHT_WEBGL_PASS');
} catch (e) {
  await shot('failure').catch(() => {});
  fs.writeFileSync(
    path.join(folder, 'webgl-failure.json'),
    JSON.stringify({ error: String(e), phase, checks, errors }, null, 2),
  );
  throw e;
} finally {
  await ctx.close();
  await browser.close();
}
