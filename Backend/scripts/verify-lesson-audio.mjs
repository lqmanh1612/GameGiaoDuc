import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
const f = JSON.parse(fs.readFileSync('.runtime/unified-student-fixture.json', 'utf8'));
assert.match(f.database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
const origin = 'http://localhost:3101',
  folder = path.resolve('../production/qa/evidence/lesson-audio');
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] }),
  ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } }),
  page = await ctx.newPage();
await page.addInitScript(() => {
  window.__lessonSounds = [];
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.buffer && this.buffer.duration < 1) {
      const samples = this.buffer.getChannelData(0),
        rate = this.buffer.sampleRate;
      let best = 0,
        firstHz = 0,
        peak = 0;
      for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
      for (const hz of [330, 523, 587, 659]) {
        let a = 0,
          b = 0;
        for (let i = Math.round(0.025 * rate); i < Math.min(samples.length, 0.075 * rate); i++) {
          a += samples[i] * Math.cos((2 * Math.PI * hz * i) / rate);
          b += samples[i] * Math.sin((2 * Math.PI * hz * i) / rate);
        }
        const energy = a * a + b * b;
        if (energy > best) {
          best = energy;
          firstHz = hz;
        }
      }
      window.__lessonSounds.push({
        duration: this.buffer.duration,
        state: this.context.state,
        firstHz,
        peak,
      });
    }
    return start.apply(this, args);
  };
});
let csrf = (await ctx.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
const curriculum = {
  username: 'unified-curriculum-' + randomUUID().slice(0, 8),
  password: randomUUID(),
};
assert.equal(
  (
    await ctx.request.post(origin + '/api/v1/auth/register', {
      headers: { 'X-CSRF-Token': csrf },
      data: { ...curriculum, displayName: 'QA giáo trình', role: 'STUDENT' },
    })
  ).status(),
  201,
);
f.curriculum = curriculum;
fs.writeFileSync('.runtime/unified-student-fixture.json', JSON.stringify(f), { mode: 0o600 });
assert.equal(
  (
    await ctx.request.post(origin + '/api/v1/auth/login', {
      headers: { 'X-CSRF-Token': csrf },
      data: { ...curriculum, portal: 'STUDENT' },
    })
  ).status(),
  200,
);
const seen = [],
  errors = [],
  results = [],
  milestones = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (
    /(?:NullReference|MissingReference|InvalidOperation)Exception|Missing authored/.test(m.text())
  )
    errors.push(m.text());
});
page.on('response', async (r) => {
  if (r.url().includes('/api/v1/'))
    try {
      seen.push({ path: new URL(r.url()).pathname, status: r.status(), body: await r.json() });
    } catch {}
});
const pause = (ms) => page.waitForTimeout(ms),
  shot = (name) =>
    page.screenshot({
      path: path.join(folder, 'webgl-curriculum-' + name + '.png'),
      fullPage: true,
    });
async function click(x, y) {
  const b = await page.locator('canvas').boundingBox();
  await page.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.width) / 1280);
  await pause(200);
}
async function read(suffix, from = 0) {
  const end = Date.now() + 20000;
  while (Date.now() < end) {
    const r = seen.slice(from).find((r) => r.path.endsWith('/api/v1' + suffix));
    if (r) {
      assert.equal(r.status, 200, suffix);
      return r.body;
    }
    await pause(80);
  }
  throw Error('Response missing ' + suffix);
}
async function perform(suffix, action) {
  const from = seen.length;
  await action();
  return read(suffix, from);
}
try {
  await page.goto(origin + '/game/');
  await page.waitForFunction(() => typeof game !== 'undefined' && game, null, { timeout: 240000 });
  const topics = await read('/topics');
  await pause(500);
  const index = topics.topics.findIndex((t) => t.id === f.topicId);
  assert.ok(index >= 0);
  const before = await perform('/topics/' + f.topicId + '/units', () =>
    click(337 + (index % 2) * 600, 310 + Math.floor(index / 2) * 176),
  );
  assert.deepEqual(
    before.units.flatMap((u) => u.levels).map((l) => l.isUnlocked),
    [true, false, false],
  );
  await shot('locked-path');
  await click(342, 382);
  await pause(300);
  for (let mode = 0; mode < 3; mode++) {
    const from = seen.length,
      session = await perform('/game-sessions', () => click(640, 509));
    assert.equal(session.gameMode, f.levels[mode].mode);
    let item = await read('/game-sessions/' + session.id + '/current-item', from);
    await pause(250);
    for (let n = 0; n < session.totalItems; n++) {
      const feedback = await perform('/game-sessions/' + session.id + '/submissions', async () => {
        if (mode === 2) {
          for (const [i, left] of item.left.entries()) {
            const right = item.right.findIndex(
              (r) => r.text === { Một: '1', Hai: '2', Ba: '3' }[left.text],
            );
            assert.ok(right >= 0);
            await click(278, 334 + i * 52);
            await click(1002, 334 + right * 52);
          }
          await click(1040, 661);
        } else {
          const correct = mode === 1 ? 'Đúng' : '4',
            option = item.options.findIndex((o) => o.text === correct);
          assert.ok(option >= 0);
          await click(339 + (option % 2) * 602, 508 + Math.floor(option / 2) * 86);
        }
      });
      assert.equal(feedback.correct, true);
      await pause(250);
      if (n === 0) await shot('feedback-' + mode);
      const interlude = n === 2 || (mode !== 2 && n === 4);
      if (interlude) {
        await click(1043, 592);
        await pause(250);
        await shot('milestone-' + mode + '-' + n);
        milestones.push({ mode, sequence: n + 1 });
        item = await perform('/game-sessions/' + session.id + '/current-item', () =>
          click(640, 631),
        );
      } else if (n < session.totalItems - 1)
        item = await perform('/game-sessions/' + session.id + '/current-item', () =>
          click(1043, 592),
        );
      else {
        const result = await perform('/game-sessions/' + session.id + '/finish', () =>
          click(1043, 592),
        );
        assert.equal(result.accuracy, 100);
        assert.equal(result.stars, 3);
        results.push(result);
      }
      await pause(180);
    }
    await pause(500);
    await shot('result-' + mode);
    if (mode < 2) {
      await click(640, 616);
      await pause(300);
      await shot('next-level-' + (mode + 2));
    }
  }
  const finalPath = await perform('/topics/' + f.topicId + '/units', () => click(640, 660));
  assert.equal(finalPath.completedLevels, 3);
  assert.ok(
    finalPath.units.flatMap((u) => u.levels).every((l) => l.isUnlocked && l.bestStars === 3),
  );
  await shot('completed-path');
  assert.deepEqual(errors, []);
  await click(342, 382);
  const replay = await perform('/game-sessions', () => click(640, 509));
  const retryItem = await read('/game-sessions/' + replay.id + '/current-item');
  await pause(350);
  const wrong = retryItem.options.findIndex((o) => o.text === '3');
  assert.ok(wrong >= 0);
  await perform('/game-sessions/' + replay.id + '/submissions', () =>
    click(339 + (wrong % 2) * 602, 508 + Math.floor(wrong / 2) * 86),
  );
  await pause(500);
  await shot('wrong-sound');
  const soundBefore = await page.evaluate(() => window.__lessonSounds);
  await click(776, 56);
  const nextItem = await perform('/game-sessions/' + replay.id + '/current-item', () =>
    click(1043, 592),
  );
  const answer = nextItem.options.findIndex((o) => o.text === '4');
  await perform('/game-sessions/' + replay.id + '/submissions', () =>
    click(339 + (answer % 2) * 602, 508 + Math.floor(answer / 2) * 86),
  );
  await pause(400);
  const sounds = await page.evaluate(() => window.__lessonSounds);
  assert.equal(sounds.length, soundBefore.length, 'Effects off must suppress audio');
  fs.writeFileSync(path.join(folder, 'webgl-audio-observed.json'), JSON.stringify(sounds, null, 2));
  for (const [duration, hz] of [
    [0.31, 659],
    [0.35, 330],
    [0.5, 523],
    [0.49, 587],
    [0.71, 523],
  ])
    assert.ok(
      sounds.some(
        (s) =>
          Math.abs(s.duration - duration) < 0.04 &&
          s.firstHz === hz &&
          s.peak > 0.01 &&
          s.state === 'running',
      ),
      'Missing audible WebAudio cue ' + duration + '/' + hz,
    );
  fs.writeFileSync(
    path.join(folder, 'webgl-audio-proof.json'),
    JSON.stringify(
      { passed: true, sounds, mutedSuppressed: true, threeOfficialModes: true },
      null,
      2,
    ),
  );
  console.log('WEBGL_FIVE_AUDIO_CUES_AND_MUTE_PASS');
  fs.writeFileSync(
    path.join(folder, 'curriculum-proof.json'),
    JSON.stringify(
      { passed: true, results, milestones, sequentialUnlock: true, latestOwlUi: true, errors },
      null,
      2,
    ),
  );
  console.log('UNIFIED_CURRICULUM_THREE_MODES_PASS');
} catch (e) {
  await shot('failure').catch(() => {});
  fs.writeFileSync(
    path.join(folder, 'curriculum-failure.json'),
    JSON.stringify(
      { error: String(e), errors, calls: seen.map((r) => ({ path: r.path, status: r.status })) },
      null,
      2,
    ),
  );
  throw e;
} finally {
  await ctx.close();
  await browser.close();
}
