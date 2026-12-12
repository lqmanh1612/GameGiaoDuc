import '../src/config.js';
import { config } from '../src/config.js';
import pg from 'pg';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const client = new pg.Client({ connectionString: config.databaseUrl });
await client.connect();
try {
  const sessions = (
    await client.query(
      'SELECT id,"userId","levelId",mode,status,"rulesSnapshot","totalScore","correctUnits","totalUnits",accuracy,"earnedStars","finishedAt" FROM "GameSession" ORDER BY id',
    )
  ).rows;
  const submissions = (await client.query('SELECT * FROM "Submission" ORDER BY id')).rows;
  const snapshot = JSON.stringify({ sessions, submissions }, null, 2);
  const file = '../production/qa/evidence/learning-path-v2/history-before.json';
  fs.mkdirSync('../production/qa/evidence/learning-path-v2', { recursive: true });
  if (process.argv.includes('--verify')) {
    assert.equal(snapshot, fs.readFileSync(file, 'utf8'));
    console.log(
      `History unchanged: ${sessions.length} sessions, ${submissions.length} submissions.`,
    );
  } else {
    if (fs.existsSync(file)) throw new Error('Baseline already exists; refusing overwrite.');
    fs.writeFileSync(file, snapshot);
    console.log(`Baseline saved: ${sessions.length} sessions, ${submissions.length} submissions.`);
  }
} finally {
  await client.end();
}
