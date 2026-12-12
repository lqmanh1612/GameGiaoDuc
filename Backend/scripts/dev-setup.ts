import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { backendRoot } from '../src/config.js';
const runtime = path.join(backendRoot, '.runtime');
fs.mkdirSync(runtime, { recursive: true });
const target = path.join(runtime, 'config.json');
if (!fs.existsSync(target)) {
  const dbPassword = randomBytes(24).toString('hex');
  fs.writeFileSync(
    target,
    JSON.stringify(
      {
        DATABASE_URL: `postgresql://game_slice:${dbPassword}@127.0.0.1:55432/gameduc?schema=public`,
        DB_PASSWORD: dbPassword,
        SESSION_SECRET: randomBytes(48).toString('hex'),
        DEMO_USERNAME: 'demo',
        DEMO_PASSWORD: randomBytes(12).toString('base64url'),
      },
      null,
      2,
    ),
  );
}
console.log(
  'Local config ready: Backend/.runtime/config.json (contains demo credentials; do not commit).',
);
