// Explicit local Neon profile. Keeps the existing localhost database/API untouched.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
const backend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.resolve(backend, '../.env.local');
if (!fs.existsSync(envFile)) throw Error('Run neon deploy in the project root first.');
if (process.env.NODE_ENV === 'production')
  throw Error('This is the local Neon runner, not the Render production entrypoint.');
const port = process.env.PORT || '3102';
const child = spawn(
  process.execPath,
  ['--env-file=' + envFile, '--import', 'tsx', 'src/server.ts'],
  {
    cwd: backend,
    stdio: 'inherit',
    env: {
      ...process.env,
      PORT: port,
      APP_ORIGIN: process.env.APP_ORIGIN || 'http://localhost:' + port,
    },
  },
);
child.on('exit', (code) => {
  process.exitCode = code ?? 1;
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
