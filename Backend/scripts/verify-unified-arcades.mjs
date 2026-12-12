import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
const file = '.runtime/unified-student-fixture.json',
  f = JSON.parse(fs.readFileSync(file, 'utf8'));
assert.match(f.database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
const origin = 'http://localhost:3101',
  folder = path.resolve('../production/qa/evidence/unified-student-unity');
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] }),
  ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } }),
  page = await ctx.newPage();
let csrf = (await ctx.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
async function api(route, data, status = 200) {
  const r =
    data === undefined
      ? await ctx.request.get(origin + '/api/v1' + route)
      : await ctx.request.post(origin + '/api/v1' + route, {
          headers: { 'X-CSRF-Token': csrf },
          data,
        });
  const body = await r.json();
  assert.equal(r.status(), status, route + ' ' + JSON.stringify(body.error || ''));
  if (body.csrfToken) csrf = body.csrfToken;
  return body;
}
const logs = [],
  errors = [],
  checks = [];
let popupCount = 0;
const phases = {};
page.on('console', (m) => {
  const text = m.text();
  if (/^(KD_|MB_)/.test(text)) {
    logs.push(text);
    const match = /^(KD|MB)_PHASE (\w+)/.exec(text);
    if (match) phases[match[1]] = match[2];
  }
  if (
    /(?:NullReference|MissingReference|InvalidOperation|Argument)Exception|Missing authored/.test(
      text,
    )
  )
    errors.push(text);
});
page.on('pageerror', (e) => errors.push(e.message));
page.on('popup', () => popupCount++);
const pause = (ms) => page.waitForTimeout(ms),
  shot = (name) =>
    page.screenshot({ path: path.join(folder, 'webgl-arcade-' + name + '.png'), fullPage: true });
async function click(x, y) {
  const b = await page.locator('canvas').boundingBox();
  await page.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.width) / 1280);
  await pause(400);
}
async function phase(kind, wanted, timeout = 90000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (phases[kind] === wanted) return;
    await pause(200);
  }
  throw Error('Phase ' + kind + ' ' + wanted + ' missing; got ' + phases[kind]);
}
async function choose(family, mode) {
  await page.setViewportSize({ width: 1280, height: 1000 });
  const ready = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/api/v1/practice/quiz-sets' && r.status() === 200,
  );
  await page.goto(
    origin + '/game/?student=classes&classroomId=' + f.classroomId + '&quizSetId=' + f.quizSetId,
  );
  await page.waitForFunction(() => typeof game !== 'undefined' && game, null, { timeout: 240000 });
  await ready;
  await pause(900);
  await click(family === 1 ? 635 : 1037, 340);
  const made = page.waitForResponse(
    (r) => r.url().endsWith('/api/v1/practice/runs') && r.request().method() === 'POST',
  );
  await click(1054, 660);
  const runId = (await (await made).json()).id;
  const run = await api('/practice/runs/' + runId);
  assert.equal(run.mode, mode);
  return { runId, run };
}
async function grade(kind, state, index, x, y, step) {
  await phase(kind, 'Quiz');
  const option = state.run.questions[index].options.findIndex((o) => o.text === '4');
  assert.ok(option >= 0);
  const pending = page.waitForResponse(
    (r) =>
      r.url().endsWith('/practice/runs/' + state.runId + '/answers') &&
      r.request().method() === 'POST',
  );
  await click(x, y + step * option);
  assert.equal((await pending).status(), 200);
  await phase(kind, 'Feedback');
  assert.equal((await api('/practice/runs/' + state.runId)).feedback[index].correct, true);
}
try {
  if (!f.arcade) {
    f.arcade = { username: 'unified-arcade-' + randomUUID().slice(0, 8), password: randomUUID() };
    await api('/auth/register', { ...f.arcade, role: 'STUDENT', displayName: 'QA Arcade' }, 201);
    fs.writeFileSync(file, JSON.stringify(f), { mode: 0o600 });
  }
  await api('/auth/login', { ...f.arcade, portal: 'STUDENT' });
  await api('/classrooms/join', { code: f.classCode });
  const defense = await choose(1, 'KNOWLEDGE_DEFENSE');
  await phase('KD', 'Welcome');
  await shot('defense-tall');
  await page.setViewportSize({ width: 1280, height: 720 });
  await pause(500);
  await click(139, 490);
  await click(1081, 592);
  const data = JSON.parse(
    fs.readFileSync('../Assets/_Game/Resources/KnowledgeDefenseV2.json', 'utf8'),
  );
  const line = fs
    .readFileSync('../production/qa/evidence/defense-terrain-vfx/balance.txt', 'utf8')
    .split('\n')[0];
  assert.ok(line.startsWith('meadow/relaxed smart=WON'));
  const plan = line.split('plan=')[1].trim().split(';');
  for (let wave = 1; wave <= 3; wave++) {
    for (let i = (wave - 1) * 3; i < wave * 3; i++) {
      await grade('KD', defense, i, 1094, 249, 36.8);
      if (i === 0) await shot('defense-feedback');
      await click(1094, 632);
    }
    await phase('KD', 'Build');
    for (const action of plan.filter((a) => a.startsWith('wave' + wave + ' '))) {
      const match = /wave\d+ (\w+) pad(\d+)/.exec(action);
      assert.ok(match);
      const pad = data.maps[0].pads[Number(match[2])];
      if (match[1] !== 'upgrade') {
        const type = data.towers.findIndex((t) => t.id === match[1]);
        assert.ok(type >= 0);
        await click(
          (1154 + 26 + (type % 2) * 194 + 90) * 0.8,
          (133 + 108 + Math.floor(type / 2) * 65 + 28) * 0.8,
        );
        await click((34 + pad.x) * 0.8, (194 + pad.y) * 0.8);
      } else {
        await click((34 + pad.x) * 0.8, (194 + pad.y) * 0.8);
        await click(1016, 568);
      }
    }
    await shot('defense-build-' + wave);
    await click(1094, 632);
    await phase('KD', 'Wave');
    if (wave === 1) await click(1172, 550);
    await phase('KD', wave === 3 ? 'Won' : 'Quiz');
  }
  assert.ok(logs.some((s) => /^KD_RESULT won correct=9 answered=9 waves=3/.test(s)));
  await shot('defense-won');
  await click(1094, 579);
  await pause(500);
  assert.ok(page.url().includes('/game/'));
  checks.push('defense-native-9-server-answers-3-waves-win-return');
  const brawl = await choose(2, 'MONSTER_BRAWL');
  await phase('MB', 'Welcome');
  await shot('brawl-tall');
  await page.setViewportSize({ width: 1280, height: 720 });
  await pause(500);
  await click(1059, 589);
  for (let i = 0; i < 3; i++) {
    await grade('MB', brawl, i, 1059, 309, 55);
    if (i === 0) await shot('brawl-feedback');
    await click(1059, 589);
    await phase('MB', 'Upgrade');
    await click(1059, 333);
  }
  await phase('MB', 'Won');
  assert.ok(logs.some((s) => /^MB_RESULT won correct=3 answered=3/.test(s)));
  await shot('brawl-won');
  await click(1059, 531);
  await pause(500);
  assert.ok(page.url().includes('/game/'));
  checks.push('brawl-native-3-server-answers-survival-win-return');
  const history = await api('/practice/history');
  for (const id of [defense.runId, brawl.runId]) {
    const row = history.runs.find((r) => r.id === id);
    assert.equal(row.clientOutcome, 'WON');
    assert.equal(row.status, 'ANSWERED');
  }
  assert.equal((await api('/history')).results.length, 0);
  assert.equal(popupCount, 0);
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    path.join(folder, 'arcade-proof.json'),
    JSON.stringify({ passed: true, checks, popupCount, errors, logs, runs: history.runs }, null, 2),
  );
  console.log('UNIFIED_WEBGL_ARCADES_PASS');
} catch (e) {
  await shot('failure').catch(() => {});
  fs.writeFileSync(
    path.join(folder, 'arcade-failure.json'),
    JSON.stringify({ error: String(e), checks, errors, phases, logs }, null, 2),
  );
  throw e;
} finally {
  await ctx.close();
  await browser.close();
}
