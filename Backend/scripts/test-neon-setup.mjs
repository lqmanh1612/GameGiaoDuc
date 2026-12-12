import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
const url = new URL(fs.readFileSync('.runtime/neon-qa-url.txt', 'utf8').trim());
assert.equal(url.hostname.split('.')[0], 'ep-silent-snow-biji2ixv');
assert.match(url.pathname, /^\/gameduc_tests_[a-f0-9]{32}$/);
const env = {
  ...process.env,
  NODE_ENV: 'test',
  DATABASE_URL: url.href,
  DEMO_USERNAME: 'neon-test-fixture',
  DEMO_PASSWORD: randomUUID(),
};
function run(args) {
  const p = spawnSync(process.execPath, args, { env, stdio: 'inherit', timeout: 1200000 });
  assert.equal(p.status, 0, 'Neon check failed');
}
run(['node_modules/prisma/build/index.js', 'migrate', 'deploy']);
run(['--import', 'tsx', 'prisma/seed-learning-path.ts']);
const selected = process.argv.includes('--regressions')
  ? ['bootstrap-admin.test.ts', 'email-recovery.test.ts']
  : fs.readdirSync('tests').filter((f) => f.endsWith('.test.ts'));
run([
  '--import',
  'tsx',
  '--test',
  '--test-concurrency=1',
  '--test-timeout=300000',
  ...selected.map((f) => 'tests/' + f),
]);
console.log('NEON_QA_MIGRATION_AND_API_PASS');
