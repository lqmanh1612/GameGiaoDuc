// Run only after observing the release Windows UI; database checks do not replace UI evidence.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { config } from '../src/config.ts';

assert.equal(process.argv[2], '--observed-windows-ui', 'Finish manual Windows UI checks first');
const root = path.resolve('..'),
  folder = path.join(root, 'production/qa/evidence/unified-student-unity');
const read = (name) => JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8'));
const fixture = JSON.parse(fs.readFileSync('.runtime/unified-student-fixture.json', 'utf8'));
assert.match(fixture.database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
const url = new URL(config.databaseUrl);
assert.ok(['localhost', '127.0.0.1'].includes(url.hostname));
url.pathname = '/' + fixture.database;
const db = new PrismaClient({ datasourceUrl: url.href });
const hash = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const launched = read('windows-launch.json');
try {
  const proofs = [
    'webgl-proof.json',
    'arcade-proof.json',
    'curriculum-proof.json',
    'staff-portals-proof.json',
  ];
  for (const name of proofs) {
    assert.equal(read(name).passed, true, name);
    assert.ok(
      fs.statSync(path.join(folder, name)).mtimeMs > new Date(launched.startedAt).getTime(),
      name + ' must cover fixed build',
    );
  }
  for (const name of ['StandaloneWindows64-build.txt', 'WebGL-build.txt'])
    assert.match(fs.readFileSync(path.join(folder, name), 'utf8'), /^Succeeded errors=0 /);
  const regression = fs.readFileSync(path.join(folder, 'expired-pending-qa.txt'), 'utf8');
  assert.ok(
    regression.includes('expired pending cleared') &&
      regression.includes('expired retry shows saved results without resubmission'),
  );
  const logs = fs.readFileSync(path.join(folder, 'windows-player-fixed.log'), 'utf8');
  assert.match(logs, /KD_RESULT won correct=9 answered=9 waves=3/);
  assert.match(logs, /MB_RESULT won correct=3 answered=3/);
  assert.doesNotMatch(
    logs,
    /(?:NullReference|MissingReference|InvalidOperation|Argument)Exception|Missing authored/,
  );
  const windowsStartedAfter = fs.statSync(path.join(folder, 'webgl-proof.json')).mtimeMs;
  const runs = await db.practiceRun.findMany({
    where: { studentUserId: fixture.studentId },
    orderBy: { createdAt: 'desc' },
    include: { items: { include: { answer: true } } },
  });
  const modes = [
    'CLASSIC_QUIZ',
    'TRUE_FALSE',
    'MATCHING_PAIRS',
    'KNOWLEDGE_DEFENSE',
    'MONSTER_BRAWL',
  ];
  const expectedAnswers = [10, 10, 5, 9, 3],
    expectedCorrect = [10, 9, 15, 9, 3];
  const checked = modes.map((mode, i) => {
    const run = runs.find((r) => r.mode === mode);
    assert.ok(run, mode);
    assert.equal(run.status, 'ANSWERED', mode);
    const answers = run.items.flatMap((item) => (item.answer ? [item.answer] : []));
    assert.equal(answers.length, expectedAnswers[i]);
    const correct = answers.reduce((sum, a) => sum + a.correctUnits, 0);
    assert.equal(correct, expectedCorrect[i]);
    const nativeAnswers = answers.filter(
      (a) => a.answeredAt.getTime() > windowsStartedAfter,
    ).length;
    assert.equal(
      nativeAnswers,
      i === 0 ? 9 : expectedAnswers[i],
      mode + ' Windows submission timestamps',
    );
    if (i > 2) assert.equal(run.clientOutcome, 'WON');
    return {
      id: run.id,
      mode,
      status: run.status,
      answers: answers.length,
      correct,
      nativeAnswers,
      clientOutcome: run.clientOutcome,
    };
  });
  const expired = runs.find((r) => r.id === fixture.expiredRunId);
  assert.ok(expired);
  assert.equal(expired.items.filter((i) => i.answer).length, 9);
  const before = read('windows-fixed-after-classic.json').official;
  const official = await db.gameSession.findMany({
    where: { userId: fixture.studentId },
    select: { id: true, status: true, totalScore: true, earnedStars: true },
  });
  const sorted = (rows) => rows.toSorted((a, b) => a.id.localeCompare(b.id));
  assert.deepEqual(sorted(official), sorted(before));
  const screenshots = [
    'shared-history',
    'classic-results',
    'wrong-feedback',
    'tf-results',
    'review',
    'matching-results',
    'defense-welcome',
    'defense-build',
    'defense-won',
    'brawl-welcome',
    'brawl-won',
    'native-return',
  ];
  for (const name of screenshots)
    assert.ok(fs.statSync(path.join(folder, 'windows-fixed-' + name + '.png')).size > 10000);
  const windows = {
    passed: true,
    observedAt: new Date().toISOString(),
    method:
      'Observed Windows release UI via Computer Use; real API and isolated database corroboration',
    runs: checked,
    officialUnchanged: true,
    expiredAnswersRetained: 9,
    screenshots: screenshots.map((n) => 'windows-fixed-' + n + '.png'),
  };
  fs.writeFileSync(path.join(folder, 'windows-proof.json'), JSON.stringify(windows, null, 2));
  const buildHashes = [];
  function walk(relative) {
    for (const entry of fs.readdirSync(path.join(root, relative), { withFileTypes: true })) {
      const file = relative + '/' + entry.name;
      assert.ok(!entry.isSymbolicLink(), 'No nested build links');
      if (entry.isDirectory()) walk(file);
      else buildHashes.push({ file, sha256: hash(path.join(root, file)) });
    }
  }
  walk('Builds/UnifiedStudent20261126/Windows');
  walk('Builds/UnifiedStudent20261126/WebGL');
  for (const entry of read('webgl-proof.json').buildHashes)
    assert.equal(hash(path.join(root, entry.file)), entry.sha256, 'Player changed since WebGL QA');
  const result = {
    passed: true,
    observedAt: new Date().toISOString(),
    proofs: [...proofs, 'windows-proof.json', 'expired-pending-qa.txt'],
    buildHashes,
  };
  fs.writeFileSync(path.join(folder, 'final-player-proof.json'), JSON.stringify(result, null, 2));
  console.log(
    'UNIFIED_FINAL_PLAYER_PROOF_PASS files=' + buildHashes.length + ' modes=' + checked.length,
  );
} finally {
  await db.$disconnect();
}
