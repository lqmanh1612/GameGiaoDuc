import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const f = JSON.parse(fs.readFileSync('.runtime/unified-student-fixture.json', 'utf8'));
assert.match(f.database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
const origin = 'http://localhost:3101',
  folder = path.resolve('../production/qa/evidence/defense-audio');
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const require = createRequire(import.meta.url),
  deps =
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/';
const { chromium } = require(deps + 'playwright'),
  sharp = require(deps + 'sharp');
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] }),
  ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } }),
  page = await ctx.newPage();
await page.addInitScript(() => {
  window.__defenseAudio = [];
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.buffer) {
      const b = this.buffer,
        s = b.getChannelData(0);
      let peak = 0,
        hash = 0;
      for (let i = 0; i < s.length; i += 37) {
        peak = Math.max(peak, Math.abs(s[i]));
        if (i < 16000) hash = (Math.imul(hash, 31) + Math.round(s[i] * 10000)) | 0;
      }
      const event = {
        duration: b.duration,
        loop: this.loop,
        state: this.context.state,
        peak,
        hash,
      };
      window.__defenseAudio.push(event);
      setTimeout(() => {
        event.loop = this.loop;
      }, 25);
    }
    return start.apply(this, args);
  };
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
const logs = [],
  errors = [],
  runs = [],
  checks = [],
  observed = [];
let phaseNow,
  lowHealth = false;
page.on('console', (m) => {
  const t = m.text().trim();
  if (/^KD_/.test(t)) {
    logs.push(t);
    const match = /KD_PHASE (\w+)/.exec(t);
    if (match) phaseNow = match[1];
    if (/KD_HEALTH_LOSS 2->1/.test(t)) lowHealth = true;
  }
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
  await page.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.width) / 1280);
  await wait(180);
}
async function phase(wanted, timeout = 120000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (phaseNow === wanted) return;
    await wait(50);
  }
  throw Error('Expected ' + wanted + ' got ' + phaseNow);
}
async function choose(map = 0, relaxed = false) {
  if (page.url() !== 'about:blank')
    observed.push(...(await page.evaluate(() => window.__defenseAudio || [])));
  phaseNow = null;
  lowHealth = false;
  await page.setViewportSize({ width: 1280, height: 1000 });
  const ready = page.waitForResponse(
    (r) => r.url().includes('/api/v1/practice/quiz-sets') && r.status() === 200,
  );
  await page.goto(
    origin + '/game/?student=classes&classroomId=' + f.classroomId + '&quizSetId=' + f.quizSetId,
  );
  await page.waitForFunction(() => typeof game !== 'undefined' && game, null, { timeout: 240000 });
  await ready;
  await wait(650);
  await click(635, 340);
  const made = page.waitForResponse(
    (r) => r.url().endsWith('/api/v1/practice/runs') && r.request().method() === 'POST',
  );
  await click(1054, 660);
  const id = (await (await made).json()).id;
  const run = await api('/practice/runs/' + id);
  runs.push(id);
  await phase('Welcome');
  await page.setViewportSize({ width: 1280, height: 720 });
  await wait(300);
  if (map) await click((26 + 495 * map + 230) * 0.8 + 54 * 0.8, (133 + 150) * 0.8);
  if (relaxed) await click(139, 490);
  await shot('map-' + map + '-selection');
  await click(1081, 592);
  await phase('Quiz');
  return { id, run };
}
async function group(state, wave) {
  for (let n = (wave - 1) * 3; n < wave * 3; n++) {
    await phase('Quiz');
    const i = state.run.questions[n].options.findIndex((o) => o.text === '4');
    assert.ok(i >= 0);
    const response = page.waitForResponse((r) =>
      r.url().endsWith('/practice/runs/' + state.id + '/answers'),
    );
    await click(1094, 249 + 36.8 * i);
    assert.equal((await response).status(), 200);
    await phase('Feedback');
    await click(1094, 632);
  }
  await phase('Build');
}
async function pixel() {
  const b = await page.locator('canvas').boundingBox(),
    png = await page.screenshot();
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const x = Math.round(b.x + (500 * b.width) / 1280),
    y = Math.round(b.y + (157 * b.height) / 720),
    i = (y * info.width + x) * info.channels;
  return Array.from(data.subarray(i, i + 3));
}
try {
  await api('/auth/login', { username: f.username, password: f.password, portal: 'STUDENT' });
  await api('/classrooms/join', { code: f.classCode });
  const data = JSON.parse(
    fs.readFileSync('../Assets/_Game/Resources/KnowledgeDefenseV2.json', 'utf8'),
  );
  const allRoles = fs
    .readFileSync('../production/qa/evidence/defense-terrain-vfx/all-roles-plan.txt', 'utf8')
    .split('plan=')[1]
    .trim()
    .split(';');
  const win = await choose(0, true);
  for (let wave = 1; wave <= 3; wave++) {
    await group(win, wave);
    for (const command of allRoles.filter((a) => a.startsWith('wave' + wave + ' '))) {
      const m = /wave\d+ (\w+) pad(\d+)/.exec(command);
      const p = data.maps[0].pads[+m[2]],
        type = data.towers.findIndex((t) => t.id === m[1]);
      await click(
        (1154 + 26 + (type % 2) * 194 + 90) * 0.8,
        (133 + 108 + Math.floor(type / 2) * 65 + 28) * 0.8,
      );
      await click((34 + p.x) * 0.8, (194 + p.y) * 0.8);
    }
    await click(1094, 632);
    await phase('Wave');
    if (wave === 1) await click(1172, 550);
    await wait(1000);
    await shot('combat-six-owls-' + wave);
    await phase(wave === 3 ? 'Won' : 'Quiz');
  }
  assert.ok(logs.some((t) => /^KD_RESULT won correct=9 answered=9/.test(t)));
  await shot('won');
  checks.push('six-owl-combat-three-wave-win');
  console.log('DEFENSE_SIX_OWL_WIN');
  // All map BGM must be decoded/started while their own map is selected.
  for (const map of [1, 2]) {
    await choose(map);
    await wait(350);
    assert.ok(logs.some((t) => t === 'KD_BGM bgm-' + data.maps[map].id));
    console.log('DEFENSE_MAP_BGM ' + data.maps[map].id);
  }
  const loss = await choose(0);
  await group(loss, 1);
  await click(1094, 632);
  await phase('Wave');
  const deadline = Date.now() + 120000;
  while (!lowHealth && Date.now() < deadline) await wait(40);
  assert.ok(lowHealth, 'Must reach living1HP');
  await click(1016, 550);
  assert.equal(phaseNow, 'Wave');
  await shot('low-health-paused');
  console.log('DEFENSE_1HP_PAUSED');
  const border = pixel();
  const a = await border;
  await wait(350);
  const b = await pixel();
  assert.deepEqual(a, b, 'Paused warning must be static');
  const beforeMute = (await page.evaluate(() => window.__defenseAudio)).length;
  await click(684, 43);
  await wait(250);
  assert.equal(
    (await page.evaluate(() => window.__defenseAudio)).length,
    beforeMute,
    'Muted pause starts no audio',
  );
  await shot('low-health-effects-off');
  await click(1016, 550);
  assert.equal(
    (await page.evaluate(() => window.__defenseAudio)).length,
    beforeMute,
    'Effects off keeps music silent when unpausing',
  );
  await phase('Lost');
  await shot('lost-border-cleared');
  await click(684, 43);
  checks.push('real-health-loss-1HP-pause-mute-death');
  // Replay returns to map selection, without carrying over the danger border.
  const replay = page.waitForResponse(
    (r) => r.url().endsWith('/api/v1/practice/runs') && r.request().method() === 'POST',
  );
  await click(1094, 632);
  await replay;
  await phase('Welcome');
  await shot('replay-selection');
  const sounds = observed.concat(await page.evaluate(() => window.__defenseAudio));
  fs.writeFileSync(
    path.join(folder, 'webgl-audio-observed.json'),
    JSON.stringify({ sounds, logs, checks, errors }, null, 2),
  );
  const bgm = sounds.filter(
    (s) => s.duration > 15.9 && s.duration < 16.1 && s.state === 'running' && s.peak > 0.01,
  );
  assert.equal(new Set(bgm.map((s) => s.hash)).size, 4, 'Four distinct BGM loops');
  for (const hash of new Set(bgm.map((s) => s.hash)))
    assert.ok(
      bgm.some((s) => s.hash === hash && s.loop),
      'Each BGM must have an actual looping voice',
    );
  const sfx = sounds.filter((s) => s.duration < 1 && s.state === 'running' && s.peak > 0.01);
  assert.ok(new Set(sfx.map((s) => s.hash)).size >= 10, 'Combat has distinct owl cues');
  assert.ok(
    sfx.some((s) => s.duration > 0.38 && s.duration < 0.45),
    'Health loss cue played',
  );
  assert.deepEqual(errors, []);
  const stored = await api('/practice/runs/' + win.id);
  assert.equal(stored.status, 'ANSWERED');
  assert.equal(
    (await api('/practice/history')).runs.find((r) => r.id === win.id).clientOutcome,
    'WON',
  );
  assert.equal((await api('/history')).results.length, 0);
  fs.writeFileSync(
    path.join(folder, 'webgl-proof.json'),
    JSON.stringify(
      {
        passed: true,
        checks,
        backgroundLoops: 4,
        sfxFingerprints: new Set(sfx.map((s) => s.hash)).size,
        pausedBorderPixel: a,
        sounds,
        logs,
        errors,
        runs,
        officialProgressUntouched: true,
      },
      null,
      2,
    ),
  );
  console.log('DEFENSE_WEBGL_AUDIO_HEALTH_PASS');
} catch (e) {
  await shot('failure').catch(() => {});
  fs.writeFileSync(
    path.join(folder, 'webgl-failure.json'),
    JSON.stringify({ error: String(e), phaseNow, lowHealth, logs, errors }, null, 2),
  );
  throw e;
} finally {
  await ctx.close();
  await browser.close();
}
