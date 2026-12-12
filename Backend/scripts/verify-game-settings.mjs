import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
const f = JSON.parse(fs.readFileSync('.runtime/unified-student-fixture.json'));
assert.match(f.database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
const origin = 'http://localhost:3101',
  folder = path.resolve('../production/qa/evidence/game-settings');
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const require = createRequire(import.meta.url),
  deps =
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/';
const { chromium } = require(deps + 'playwright'),
  sharp = require(deps + 'sharp');
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] }),
  ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } }),
  page = await ctx.newPage();
await page.addInitScript(() => {
  window.__gains = [];
  window.__gainParams = [];
  const params = new WeakSet(),
    g = Object.getOwnPropertyDescriptor(GainNode.prototype, 'gain'),
    v = Object.getOwnPropertyDescriptor(AudioParam.prototype, 'value');
  Object.defineProperty(GainNode.prototype, 'gain', {
    ...g,
    get() {
      const p = g.get.call(this);
      if (!params.has(p)) window.__gainParams.push(p);
      params.add(p);
      return p;
    },
  });
  Object.defineProperty(AudioParam.prototype, 'value', {
    ...v,
    set(value) {
      if (params.has(this)) window.__gains.push(value);
      return v.set.call(this, value);
    },
  });
});
const logs = [],
  errors = [];
let phase;
page.on('console', (m) => {
  const t = m.text().trim();
  if (t.startsWith('GAME_AUDIO')) logs.push(t);
  const match = /^(KD|MB)_PHASE (\w+)/.exec(t);
  if (match) phase = match[2];
  if (
    /(?:NullReference|MissingReference|InvalidOperation|Argument)Exception|Missing authored/.test(t)
  )
    errors.push(t);
});
page.on('pageerror', (e) => errors.push(e.message));
const wait = (ms) => page.waitForTimeout(ms),
  shot = (n) => page.screenshot({ path: path.join(folder, 'webgl-' + n + '.png') });
async function click(x, y) {
  const b = await page.locator('canvas').boundingBox();
  await page.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.width) / 1280, { delay: 120 });
  await wait(300);
}
async function card(x, y) {
  const b = await page.locator('canvas').boundingBox(),
    s = Math.sqrt(((b.width / 1280) * b.height) / 720);
  await page.mouse.click(b.x + b.width / 2 + (x - 320) * s, b.y + b.height / 2 + (y - 265) * s, {
    delay: 120,
  });
  await wait(400);
}
async function ready() {
  await page.waitForFunction(() => typeof game !== 'undefined' && game, null, { timeout: 240000 });
  await wait(2200);
}
async function until(wanted) {
  const end = Date.now() + 20000;
  while (Date.now() < end) {
    if (phase === wanted) return;
    await wait(80);
  }
  throw Error('Missing ' + wanted + ' got ' + phase);
}
let csrf = (await ctx.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
async function api(route, data) {
  const r =
    data === undefined
      ? await ctx.request.get(origin + '/api/v1' + route)
      : await ctx.request.post(origin + '/api/v1' + route, {
          headers: { 'X-CSRF-Token': csrf },
          data,
        });
  const b = await r.json();
  assert.equal(r.status(), 200, route);
  if (b.csrfToken) csrf = b.csrfToken;
  return b;
}
async function chooser(family) {
  phase = null;
  await page.setViewportSize({ width: 1280, height: 1000 });
  const loaded = page.waitForResponse(
    (r) => r.url().includes('/practice/quiz-sets') && r.status() === 200,
  );
  await page.goto(
    origin + '/game/?student=classes&classroomId=' + f.classroomId + '&quizSetId=' + f.quizSetId,
  );
  await ready();
  await loaded;
  await click(family === 1 ? 635 : 1037, 340);
  const made = page.waitForResponse(
    (r) => r.url().endsWith('/practice/runs') && r.request().method() === 'POST',
  );
  await click(1054, 660);
  const id = (await (await made).json()).id;
  await until('Welcome');
  await page.setViewportSize({ width: 1280, height: 720 });
  await wait(300);
  return { id, run: await api('/practice/runs/' + id) };
}
const gains = () => page.evaluate(() => window.__gains);
async function mapHash() {
  return createHash('sha256')
    .update(
      await sharp(await page.screenshot())
        .extract({ left: 30, top: 160, width: 250, height: 350 })
        .raw()
        .toBuffer(),
    )
    .digest('hex');
}
try {
  await page.goto(origin + '/game/');
  await ready();
  await click(760, 55);
  await card(264, 183);
  await card(180, 263);
  await card(376, 343);
  assert.ok(logs.includes('GAME_AUDIO audio.master=40'));
  assert.ok(logs.includes('GAME_AUDIO audio.music=25'));
  assert.ok(logs.includes('GAME_AUDIO audio.sfx=60'));
  await shot('main-settings');
  await card(530, 477);
  await page.reload();
  await ready();
  await click(760, 55);
  const mark = logs.length;
  await page.keyboard.press('ArrowRight', { delay: 120 });
  await wait(350);
  assert.ok(
    logs.slice(mark).includes('GAME_AUDIO audio.master=50'),
    'Master40 persisted across reload',
  );
  await page.keyboard.press('ArrowLeft', { delay: 120 });
  await wait(300);
  await shot('settings-after-reload');
  await card(530, 477);
  await api('/auth/login', { username: f.username, password: f.password, portal: 'STUDENT' });
  await api('/classrooms/join', { code: f.classCode });
  const defense = await chooser(1);
  await click(1081, 592);
  await until('Quiz');
  for (let i = 0; i < 3; i++) {
    const n = defense.run.questions[i].options.findIndex((o) => o.text === '4');
    const response = page.waitForResponse((r) =>
      r.url().endsWith('/practice/runs/' + defense.id + '/answers'),
    );
    await click(1094, 249 + 36.8 * n);
    assert.equal((await response).status(), 200);
    await until('Feedback');
    await click(1094, 632);
  }
  await until('Build');
  const data = JSON.parse(fs.readFileSync('../Assets/_Game/Resources/KnowledgeDefenseV2.json'));
  const pad = data.maps[0].pads[0];
  await click((34 + pad.x) * 0.8, (194 + pad.y) * 0.8);
  await click(1094, 632);
  await until('Wave');
  await click(684, 43);
  await wait(300);
  const before = await mapHash();
  await wait(700);
  assert.equal(await mapHash(), before, 'Combat freezes behind settings');
  const beforeGains = await page.evaluate(() => window.__gainParams.map((p) => p.value));
  await card(320, 263);
  const afterGains = await page.evaluate(() => window.__gainParams.map((p) => p.value));
  const musicIndex = beforeGains.findIndex(
    (v, i) => v > 0 && Math.abs(afterGains[i] / v - 2) < 0.05,
  );
  assert.ok(musicIndex >= 0, 'Music gain changes live');
  const base = beforeGains[musicIndex],
    doubled = afterGains[musicIndex];
  await card(40, 263);
  assert.ok(
    (await gains()).slice(-8).some((v) => v === 0),
    'Music slider mutes channel',
  );
  await card(180, 263);
  const masterMark = logs.length,
    beforeMute = await page.evaluate(() => window.__gainParams.map((p) => p.value));
  await card(465, 405);
  assert.ok(logs.slice(masterMark).includes('GAME_AUDIO audio.master=0'));
  const mutedGains = await page.evaluate(() => window.__gainParams.map((p) => p.value)),
    masterIndex = beforeMute.findIndex((v, i) => v > 0 && mutedGains[i] === 0);
  assert.ok(masterIndex >= 0, 'Master mute reaches WebAudio gain');
  await card(465, 405);
  assert.ok(logs.includes('GAME_AUDIO audio.master=40'));
  const restoredGains = await page.evaluate(() => window.__gainParams.map((p) => p.value));
  assert.ok(
    Math.abs(restoredGains[masterIndex] - beforeMute[masterIndex]) < 0.001,
    'Master WebAudio gain restored',
  );
  await card(170, 405);
  assert.ok(logs.at(-1).includes('audio.master=40'), 'Motion toggle does not change audio');
  await shot('defense-settings');
  await page.keyboard.press('Escape', { delay: 120 });
  await wait(300);
  assert.equal(phase, 'Wave');
  const brawl = await chooser(2);
  await click(1081, 592);
  await until('Quiz');
  const wrong = brawl.run.questions[0].options.findIndex((o) => o.text !== '4');
  const graded = page.waitForResponse((r) =>
    r.url().endsWith('/practice/runs/' + brawl.id + '/answers'),
  );
  await click(1060, 310 + 55 * wrong);
  assert.equal((await graded).status(), 200);
  await until('Feedback');
  await click(1081, 592);
  await until('Arena');
  await click(1181, 109);
  const headerHash = async () =>
    createHash('sha256')
      .update(
        await sharp(await page.screenshot())
          .extract({ left: 0, top: 0, width: 1280, height: 90 })
          .raw()
          .toBuffer(),
      )
      .digest('hex');
  const pausedHeader = await headerHash();
  await page.keyboard.down('d');
  await wait(1300);
  await page.keyboard.up('d');
  assert.equal(await headerHash(), pausedHeader, 'Brawl timer/health frozen behind settings');
  await shot('brawl-settings');
  await card(530, 477);
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    path.join(folder, 'webgl-proof.json'),
    JSON.stringify(
      {
        passed: true,
        localPersistence: true,
        masterKeyboard: true,
        liveMusicGain: { base, doubled },
        musicMute: true,
        quickMuteRestore: true,
        actualWebAudioMasterMute: true,
        motionIndependent: true,
        defensePausedDuringModal: true,
        brawlShortcut: true,
        brawlPausedDuringModal: true,
        logs,
        errors,
      },
      null,
      2,
    ),
  );
  console.log('GAME_SETTINGS_WEBGL_PASS');
} catch (e) {
  await shot('failure').catch(() => {});
  fs.writeFileSync(
    path.join(folder, 'webgl-failure.json'),
    JSON.stringify(
      { error: String(e), logs, errors, phase, gains: await gains().catch(() => []) },
      null,
      2,
    ),
  );
  throw e;
} finally {
  await ctx.close();
  await browser.close();
}
