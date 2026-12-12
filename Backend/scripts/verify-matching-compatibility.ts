import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const before = '../production/recovery/before-matching/backend-src/';
const read = (p: string) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const sha = (p: string) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const oldApp = read(before + 'app.ts'),
  app = read('src/app.ts');
function block(s: string, start: string, end: string) {
  const at = s.indexOf(start);
  assert.ok(at >= 0);
  const until = s.indexOf(end, at);
  assert.ok(until > at);
  return s.slice(at, until);
}
assert.equal(
  block(app, "  app.use('/api', session(", "  app.get('/api/v1/levels'"),
  block(oldApp, "  app.use('/api', session(", "  app.get('/api/v1/levels'"),
);
assert.equal(
  read('src/rules.ts').slice(read('src/rules.ts').indexOf('/** ADR-0003')),
  read(before + 'rules.ts').slice(read(before + 'rules.ts').indexOf('/** ADR-0003')),
);
const prior = JSON.parse(
  fs.readFileSync('../production/qa/evidence/true-false/source-sha256.json', 'utf8'),
);
const schemaHash = sha('prisma/schema.prisma');
// Locate the prior schema hash without depending on human report layout.
assert.ok(
  JSON.stringify(prior).toLowerCase().includes(schemaHash.toLowerCase()),
  'Prisma schema changed since True/False acceptance',
);
const result = {
  passed: true,
  observedAt: new Date().toISOString(),
  authBlockUnchanged: true,
  scoreFunctionsUnchanged: true,
  prismaSchemaUnchanged: true,
  schemaSha256: schemaHash,
  gddSha256: sha('C:/GameTTS/GDD/GDD_QuizLearningPath_v2_0.md'),
  sources: Object.fromEntries(
    [
      'src/app.ts',
      'src/matching.ts',
      'src/rules.ts',
      'src/cms.ts',
      '../CMS/src.tsx',
      '../Assets/_Game/Scripts/LearningPath/MatchingBoardView.cs',
    ].map((p) => [p, sha(p)]),
  ),
};
fs.writeFileSync(
  '../production/qa/evidence/matching/source-sha256.json',
  JSON.stringify(result, null, 2),
);
console.log('MATCHING_COMPATIBILITY_PASS');
