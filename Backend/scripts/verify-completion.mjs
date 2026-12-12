// Run all writes against a fresh disposable QA DB; never the configured user DB.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import fs from 'node:fs';
import { config } from '../src/config.ts';
const args = process.argv.slice(2),
  folder = '../production/qa/evidence/practice-history';
fs.mkdirSync(folder, { recursive: true });
if (args.includes('--wait-builds')) {
  const deadline = Date.now() + 45 * 60_000,
    log = folder + '/unity-build.log';
  while (
    !fs.existsSync(log) ||
    !['LP_BUILD WebGL Succeeded', 'KD_BUILD Succeeded', 'MB_BUILD Succeeded'].every((marker) =>
      fs.readFileSync(log, 'utf8').includes(marker),
    )
  ) {
    assert.ok(Date.now() < deadline, 'Required WebGL builds did not finish');
    await wait(2000);
  }
  console.log('ALL_CURRENT_WEBGL_BUILDS_READY');
}
if (args.includes('--release-browser')) process.env.GAME_WEB_ROOT = '../Builds/ReleaseWebGL';
const qa = spawn(process.execPath, ['--import', 'tsx', 'scripts/run-adr0011-qa-server.ts'], {
  stdio: ['pipe', 'pipe', 'inherit'],
});
let output = '';
qa.stdout.on('data', (c) => {
  output += c;
  process.stdout.write(c);
});
try {
  let match;
  const deadline = Date.now() + 300000;
  while (
    !(match = output.match(
      /ADR0011_QA_READY http:\/\/localhost:3101 (gameduc_adr0011_ui_[a-f0-9]{32})/,
    ))
  ) {
    assert.equal(qa.exitCode, null);
    assert.ok(Date.now() < deadline, 'QA server readiness timeout');
    await wait(500);
  }
  const url = new URL(config.databaseUrl);
  url.pathname = '/' + match[1];
  const commands = args.includes('--student-ui-fidelity')
    ? [['scripts/verify-student-web-fidelity.mjs']]
    : args.includes('--student-ui-player')
      ? [['scripts/verify-student-style-players.mjs']]
      : args.includes('--student-ui-reference')
        ? [['scripts/verify-student-style-reference.mjs']]
        : args.includes('--simple-curriculum')
          ? [
              ['scripts/verify-simple-curriculum.mjs'],
              ['scripts/verify-admin-curriculum.mjs'],
              ['scripts/verify-my-sets.mjs'],
            ]
          : args.includes('--curriculum-browser')
            ? [['scripts/verify-admin-curriculum.mjs'], ['scripts/verify-my-sets.mjs']]
            : args.includes('--account-stress')
              ? [['scripts/verify-account-concurrency.mjs']]
              : args.includes('--email-browser')
                ? [['scripts/verify-email-recovery.mjs']]
                : args.includes('--student-flow')
                  ? [['scripts/verify-student-flow.mjs']]
                  : args.includes('--release-browser')
                    ? [['scripts/verify-release-webgl.mjs']]
                    : args.includes('--practice-browser')
                      ? [['scripts/verify-student-practice.mjs']]
                      : args.includes('--webgl-only')
                        ? [['scripts/verify-current-platforms.mjs', '--webgl-only']]
                        : args.includes('--platforms')
                          ? [['scripts/verify-current-platforms.mjs']]
                          : args.includes('--entry-only')
                            ? [['scripts/verify-entry-access.mjs']]
                            : args.includes('--browser')
                              ? [
                                  ['scripts/verify-entry-access.mjs'],
                                  ['scripts/verify-student-practice.mjs'],
                                ]
                              : [
                                  [
                                    '--import',
                                    'tsx',
                                    '--test',
                                    '--test-concurrency=1',
                                    ...(args.includes('--practice-only')
                                      ? ['tests/practice-history.test.ts']
                                      : fs
                                          .readdirSync('tests')
                                          .filter((name) => name.endsWith('.test.ts'))
                                          .map((name) => 'tests/' + name)),
                                  ],
                                ];
  if (args.includes('--practice-login-return'))
    commands.splice(0, commands.length, ['scripts/verify-practice-login-return.mjs']);
  if (args.includes('--with-tests'))
    commands.unshift([
      '--import',
      'tsx',
      '--test',
      '--test-concurrency=1',
      ...fs
        .readdirSync('tests')
        .filter((name) => name.endsWith('.test.ts'))
        .map((name) => 'tests/' + name),
    ]);
  for (const command of commands) {
    const log = [];
    const child = spawn(process.execPath, command, {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        DATABASE_URL: url.href,
        ENTRY_QA_DATABASE_URL: url.href,
        PRACTICE_EVIDENCE_DIR: folder,
        MY_SETS_EVIDENCE_DIR: args.includes('--simple-curriculum')
          ? '../production/qa/evidence/simple-curriculum/teacher-regression'
          : args.includes('--curriculum-browser')
            ? '../production/qa/evidence/admin-curriculum/teacher-regression'
            : process.env.MY_SETS_EVIDENCE_DIR,
      },
    });
    for (const stream of [child.stdout, child.stderr])
      stream.on('data', (c) => {
        log.push(c);
        process.stdout.write(c);
      });
    const [status] = await once(child, 'exit');
    fs.writeFileSync(
      folder +
        '/' +
        (command[0].includes('verify-')
          ? command[0].split('/').at(-1) + '.log'
          : 'backend-tests.log'),
      Buffer.concat(log),
    );
    assert.equal(status, 0, 'QA command failed');
  }
} finally {
  if (qa.exitCode === null) {
    qa.stdin.write('stop\n');
    assert.equal((await once(qa, 'exit'))[0], 0);
    console.log('QA_DATABASE_REMOVED');
  }
}
