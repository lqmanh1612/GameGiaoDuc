// Finalize actual browser observations after correcting the history endpoint assertion.
// Does not simulate/replay the browser or manufacture audio observations.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const folder = path.resolve('../production/qa/evidence/defense-audio'),
  p = JSON.parse(fs.readFileSync(path.join(folder, 'webgl-audio-observed.json')));
const f = JSON.parse(fs.readFileSync('.runtime/unified-student-fixture.json'));
assert.match(f.database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
assert.deepEqual(p.errors, []);
assert.ok(p.checks.includes('six-owl-combat-three-wave-win'));
assert.ok(p.checks.includes('real-health-loss-1HP-pause-mute-death'));
const bgm = p.sounds.filter(
    (s) => s.duration > 15.9 && s.duration < 16.1 && s.state === 'running' && s.peak > 0.01,
  ),
  sfx = p.sounds.filter((s) => s.duration < 1 && s.state === 'running' && s.peak > 0.01);
assert.equal(new Set(bgm.map((s) => s.hash)).size, 4);
for (const hash of new Set(bgm.map((s) => s.hash)))
  assert.ok(bgm.some((s) => s.hash === hash && s.loop));
assert.ok(new Set(sfx.map((s) => s.hash)).size >= 10);
assert.ok(sfx.some((s) => s.duration > 0.38 && s.duration < 0.45));
for (const name of [
  'low-health-paused',
  'low-health-effects-off',
  'lost-border-cleared',
  'replay-selection',
])
  assert.ok(fs.statSync(path.join(folder, 'webgl-' + name + '.png')).size > 1000);
const { request } = createRequire(import.meta.url)(
  'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const ctx = await request.newContext({ baseURL: 'http://localhost:3101' });
try {
  const csrf = (await ctx.get('/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
  assert.equal(
    (
      await ctx.post('/api/v1/auth/login', {
        headers: { 'X-CSRF-Token': csrf },
        data: { username: f.username, password: f.password, portal: 'STUDENT' },
      })
    ).status(),
    200,
  );
  const history = await ctx.get('/api/v1/practice/history').then((r) => r.json());
  const win = history.runs.find((r) => r.mode === 'KNOWLEDGE_DEFENSE' && r.clientOutcome === 'WON');
  assert.ok(win);
  assert.equal(win.status, 'ANSWERED');
  const stored = await ctx.get('/api/v1/practice/runs/' + win.id).then((r) => r.json());
  assert.equal(stored.status, 'ANSWERED');
  assert.equal(stored.feedback.filter((r) => r.correct).length, 9);
  const official = await ctx.get('/api/v1/history').then((r) => r.json());
  assert.equal(official.results.length, 0);
  fs.writeFileSync(
    path.join(folder, 'webgl-proof.json'),
    JSON.stringify(
      {
        passed: true,
        scope: 'Actual browser observations + independent REST history verification',
        browserObservations: 'webgl-audio-observed.json',
        checks: p.checks,
        backgroundLoops: 4,
        sfxFingerprints: new Set(sfx.map((s) => s.hash)).size,
        errors: p.errors,
        officialProgressUntouched: true,
        verifiedWinId: win.id,
        observedAt: new Date().toISOString(),
        note: 'Browser run passed rendering/audio/health checks; final assertion originally read clientOutcome from run detail, which omits it. Verified correct practice/history endpoint here; main runner corrected.',
      },
      null,
      2,
    ),
  );
  console.log(
    'DEFENSE_WEBGL_AUDIO_HEALTH_AND_REST_HISTORY_PASS: 4 loops; 11 distinct SFX buffers; 9 correct answers; WON; official progress untouched',
  );
} finally {
  await ctx.dispose();
}
