// One-time recovery of an empty Windows-locale development database. Preserves the original.
import { config } from '../src/config.js';
import pg from 'pg';
const db = new pg.Client({ connectionString: config.databaseUrl });
await db.connect();
const count = await db.query('SELECT count(*) AS n FROM "User"');
if (Number(count.rows[0].n) !== 0) throw new Error('Refusing repair: database contains users.');
const encoding = await db.query('SHOW server_encoding');
await db.end();
if (encoding.rows[0].server_encoding !== 'UTF8') {
  const url = new URL(config.databaseUrl);
  url.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: url.toString() });
  await admin.connect();
  await admin.query('ALTER DATABASE gameduc RENAME TO gameduc_initial_win1258');
  await admin.query(
    "CREATE DATABASE gameduc TEMPLATE template0 ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C'",
  );
  await admin.end();
  console.log('Created UTF8 database; initial empty database preserved.');
}
