import '../src/config.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import pg from 'pg';
import { config } from '../src/config.js';
const sha = (p: string) => createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const read = (p: string) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const previous = JSON.parse(
  fs.readFileSync('../production/qa/evidence/matching/source-sha256.json', 'utf8'),
);
assert.equal(sha('prisma/schema.prisma'), previous.schemaSha256);
assert.equal(sha('src/rules.ts'), previous.sources['src/rules.ts']);
function auth(s: string) {
  const at = s.indexOf("  app.use('/api', session(");
  return s.slice(at, s.indexOf("  app.get('/api/v1/levels'", at));
}
assert.equal(
  auth(read('src/app.ts')),
  auth(read('../production/recovery/before-matching/backend-src/app.ts')),
);
const file = '.runtime/backups/before-admin-1793527641863.json.gz',
  backup = JSON.parse(gunzipSync(fs.readFileSync(file)).toString()),
  db = new pg.Client({ connectionString: config.databaseUrl });
function stable(v: any): any {
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.map(stable);
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.keys(v)
        .sort()
        .map((k) => [k, stable(v[k])]),
    );
  return v;
}
const canonical = (rows: any[]) =>
  JSON.stringify(rows.map((r) => JSON.stringify(stable(r))).sort());
const protectedTables = [
  'GameSession',
  'SessionItem',
  'Submission',
  'UserLevelProgress',
  'UserModeBest',
];
try {
  await db.connect();
  await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  for (const t of protectedTables)
    assert.ok(
      canonical((await db.query('SELECT * FROM "' + t + '"')).rows) === canonical(backup.tables[t]),
      'Protected gameplay table changed: ' + t,
    );
  await db.query('COMMIT');
  fs.writeFileSync(
    '../production/qa/evidence/dashboard-admin/source-sha256.json',
    JSON.stringify(
      {
        passed: true,
        observedAt: new Date().toISOString(),
        schemaUnchanged: true,
        scoreRulesUnchanged: true,
        cookieCsrfTtlBlockUnchanged: true,
        protectedGameplayTablesUnchanged: protectedTables,
        beforeAdminBackupSha256: sha(file),
        gddSha256: sha('C:/GameTTS/GDD/GDD_QuizLearningPath_v2_0.md'),
        sources: Object.fromEntries(
          [
            'src/app.ts',
            'src/admin.ts',
            'src/reporting.ts',
            'src/cms.ts',
            'src/learning-path.ts',
            'prisma/schema.prisma',
            '../CMS/src.tsx',
            '../CMS/AdminPanel.tsx',
            '../CMS/ReportsPanel.tsx',
          ].map((p) => [p, sha(p)]),
        ),
      },
      null,
      2,
    ),
  );
  console.log('ADMIN_GAMEPLAY_COMPATIBILITY_PASS');
} finally {
  await db.end();
}
