// Explicit migration entrypoint; never falls back to the workstation database.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const backend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const link = JSON.parse(fs.readFileSync(path.resolve(backend, '../.neon'), 'utf8'));
assert.equal(link.projectId, 'tiny-surf-44690112');
assert.equal(link.branch, 'production');
assert.equal(
  process.env.NEON_BRANCH_ID,
  'br-misty-cherry-big3wq6c',
  'Refresh Neon env for the selected production branch first',
);
const url = new URL(process.env.DATABASE_URL_UNPOOLED || '');
assert.ok(url.hostname.endsWith('.neon.tech') && !url.hostname.includes('-pooler.'));
assert.ok(['require', 'verify-full'].includes(url.searchParams.get('sslmode')));
const result = spawnSync(
  process.execPath,
  ['node_modules/prisma/build/index.js', 'migrate', 'deploy'],
  {
    cwd: backend,
    env: { ...process.env, DATABASE_URL: url.href },
    stdio: 'inherit',
  },
);
process.exitCode = result.status ?? 1;
