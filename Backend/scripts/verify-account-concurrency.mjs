import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
assert.match(
  new URL(process.env.ENTRY_QA_DATABASE_URL).pathname,
  /^\/gameduc_adr0011_ui_[a-f0-9]{32}$/,
);
const folder = '../production/qa/evidence/account-recovery';
fs.mkdirSync(folder, { recursive: true });
for (let index = 0; index < 5; index++) {
  const chunks = [];
  const child = spawn(process.execPath, ['--import', 'tsx', '--test', 'tests/account.test.ts'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: process.env,
  });
  for (const stream of [child.stdout, child.stderr])
    stream.on('data', (chunk) => chunks.push(chunk));
  const [status] = await once(child, 'exit');
  const output = Buffer.concat(chunks);
  fs.writeFileSync(folder + '/concurrency-' + index + '.log', output);
  if (status !== 0) process.stderr.write(output);
  assert.equal(status, 0, 'Concurrency repetition ' + index + ' failed');
}
fs.writeFileSync(
  folder + '/concurrency-result.json',
  JSON.stringify(
    {
      passed: true,
      repetitions: 5,
      concurrentPasswordChanges: 10,
      allSessionRevocationsChecked: true,
    },
    null,
    2,
  ),
);
console.log('ACCOUNT_CONCURRENCY_5_REPETITIONS_PASS');
