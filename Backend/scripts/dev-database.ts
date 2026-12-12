import fs from 'node:fs';
import path from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import { backendRoot } from '../src/config.js';
const cfg = JSON.parse(fs.readFileSync(path.join(backendRoot, '.runtime/config.json'), 'utf8'));
const directory = path.join(backendRoot, '.runtime/postgres');
const pg = new EmbeddedPostgres({
  databaseDir: directory,
  user: 'game_slice',
  password: cfg.DB_PASSWORD,
  port: 55432,
  persistent: true,
  authMethod: 'scram-sha-256',
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  postgresFlags: ['-h', '127.0.0.1'],
  onLog: () => {},
  onError: (error: unknown) => console.error(String(error)),
});
if (!fs.existsSync(path.join(directory, 'PG_VERSION'))) await pg.initialise();
await pg.start();
const client = pg.getPgClient();
await client.connect();
const exists = await client.query("SELECT 1 FROM pg_database WHERE datname = 'gameduc'");
if (!exists.rowCount)
  await client.query(
    "CREATE DATABASE gameduc TEMPLATE template0 ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C'",
  );
await client.end();
console.log(
  'Development PostgreSQL ready on 127.0.0.1:55432. Persistent data in Backend/.runtime/postgres.',
);
let stopping = false;
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.on(signal, async () => {
    if (stopping) return;
    stopping = true;
    await pg.stop();
    process.exit(0);
  });
setInterval(() => {}, 60_000);
