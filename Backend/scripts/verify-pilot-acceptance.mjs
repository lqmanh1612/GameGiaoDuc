import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import fs from 'node:fs';
import { config } from '../src/config.ts';
const removalOnly = process.argv.includes('--set-removal');
const terrainOnly = process.argv.includes('--defense-terrain');
const defenseOnly = process.argv.includes('--defense-v2') || terrainOnly;
if (defenseOnly)
  process.env.QA_DEFENSE_BUILD_ROOT = terrainOnly
    ? '../Builds/DefenseTerrainVfx_20261125'
    : '../Builds/DefenseV2_20261125';
const modeV2 = process.argv.includes('--mode-v2');
const modeOnly = process.argv.includes('--mode-only') || modeV2;
const entryOnly = process.argv.includes('--entry-only');
const folder = removalOnly
  ? '../production/qa/evidence/set-removal/browser'
  : terrainOnly
    ? '../production/qa/evidence/defense-terrain-vfx/browser'
    : defenseOnly
      ? '../production/qa/evidence/defense-v2/browser'
      : modeV2
        ? '../production/qa/evidence/mode-picker-v2'
        : modeOnly
          ? '../production/qa/evidence/mode-picker'
          : entryOnly
            ? '../production/qa/evidence/classroom-entry'
            : '../production/qa/evidence/pilot-ux';
fs.mkdirSync(folder, { recursive: true });
const qa = spawn(process.execPath, ['--import', 'tsx', 'scripts/run-adr0011-qa-server.ts'], {
  stdio: ['pipe', 'pipe', 'pipe'],
});
let output = '';
qa.stdout.on('data', (b) => {
  output += b;
  if (String(b).includes('ADR0011_QA_READY')) console.log('PILOT_QA_READY');
});
qa.stderr.on('data', (b) => process.stderr.write(b));
const results = [];
try {
  let match;
  const deadline = Date.now() + 180000;
  while (
    !(match = output.match(
      /ADR0011_QA_READY http:\/\/localhost:3101 (gameduc_adr0011_ui_[a-f0-9]{32})/,
    ))
  ) {
    assert.equal(qa.exitCode, null);
    assert.ok(Date.now() < deadline, 'QA readiness timeout');
    await wait(250);
  }
  const url = new URL(config.databaseUrl);
  url.pathname = '/' + match[1];
  const commands = [
    [
      '--import',
      'tsx',
      '--test',
      '--test-concurrency=1',
      ...fs
        .readdirSync('tests')
        .filter((n) => n.endsWith('.test.ts'))
        .map((n) => 'tests/' + n),
    ],
    ['scripts/verify-my-sets.mjs'],
    ['scripts/verify-pilot-ux.mjs'],
    ['scripts/verify-simple-curriculum.mjs'],
  ];
  if (process.argv.includes('--browser-only')) commands.shift();
  if (modeOnly)
    commands.splice(0, commands.length, [
      modeV2 ? 'scripts/verify-mode-picker-v2.mjs' : 'scripts/verify-mode-picker.mjs',
    ]);
  if (defenseOnly)
    commands.splice(0, commands.length, [
      terrainOnly ? 'scripts/verify-defense-terrain-vfx.mjs' : 'scripts/verify-defense-v2.mjs',
    ]);
  if (removalOnly) commands.splice(0, commands.length, ['scripts/verify-set-removal.mjs']);
  if (entryOnly) commands.splice(0, commands.length, ['scripts/verify-classroom-entry.mjs']);
  for (const [i, args] of commands.entries()) {
    const child = spawn(process.execPath, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        DATABASE_URL: url.href,
        ENTRY_QA_DATABASE_URL: url.href,
        MY_SETS_EVIDENCE_DIR: folder + '/editor',
        CURRICULUM_EVIDENCE_DIR: folder + '/admin',
      },
    });
    let log = '';
    for (const stream of [child.stdout, child.stderr])
      stream.on('data', (b) => {
        log += b;
        process.stdout.write(b);
      });
    const [status] = await once(child, 'exit');
    fs.writeFileSync(
      folder + '/' + (process.argv.includes('--browser-only') ? 'browser-' : 'check-') + i + '.log',
      log,
    );
    results.push({ command: args[0], status });
    assert.equal(status, 0, 'Pilot check failed');
  }
} finally {
  if (qa.exitCode === null) {
    qa.stdin.write('stop\n');
    assert.equal((await once(qa, 'exit'))[0], 0, 'QA cleanup failed');
    console.log('PILOT_QA_REMOVED');
  }
  fs.writeFileSync(
    folder +
      '/' +
      (process.argv.includes('--browser-only') ? 'browser-checks' : 'checks') +
      '.json',
    JSON.stringify(
      {
        results,
        qaStopped: qa.exitCode === 0,
        passed:
          results.length ===
            (removalOnly || defenseOnly || entryOnly || modeOnly
              ? 1
              : process.argv.includes('--browser-only')
                ? 3
                : 4) && results.every((r) => r.status === 0),
      },
      null,
      2,
    ),
  );
}
