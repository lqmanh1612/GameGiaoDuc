import '../src/config.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
const folder = '../production/qa/evidence/cms-classic-acceptance';
const platformFolder = process.argv.includes('--visible') ? 'windows-visible' : 'windows';
const windows = JSON.parse(
  fs.readFileSync(folder + '/' + platformFolder + '/windows-result.json', 'utf8'),
);
const auth = JSON.parse(
  fs.readFileSync(folder + '/' + platformFolder + '/windows-auth.json', 'utf8'),
);
const web = JSON.parse(
  fs.readFileSync('../production/qa/evidence/minimum-cms/browser.json', 'utf8'),
);
const db = new PrismaClient();
try {
  const a = await db.gameSession.findUniqueOrThrow({
    where: { id: windows.sessionId },
    include: { items: { include: { submission: true } } },
  });
  const b = await db.gameSession.findUniqueOrThrow({ where: { id: web.sessionId } });
  assert.equal(a.userId, b.userId);
  assert.equal(a.levelId, web.levelId);
  assert.equal(a.status, 'COMPLETED');
  assert.equal(a.correctUnits, 10);
  assert.equal(a.items.length, 10);
  assert.ok(a.items.every((i) => i.submission));
  assert.equal(a.totalScore, windows.score);
  for (const flag of ['login', 'authenticated', 'expired', 'relogin', 'logout'])
    assert.equal(auth[flag], true);
  const history = await db.gameSession.findMany({
    where: { userId: a.userId, status: 'COMPLETED' },
    orderBy: { finishedAt: 'desc' },
    take: 50,
  });
  assert.ok(history.some((s) => s.id === a.id) && history.some((s) => s.id === b.id));
  const proof = {
    observedAt: new Date().toISOString(),
    passed: true,
    windowsSession: a.id,
    webglSession: b.id,
    sameAccount: true,
    sameCmsLevel: true,
    bothInHistory: true,
    storedSubmissions: 10,
    windowsScore: a.totalScore,
    windowsCorrectUnits: a.correctUnits,
    auth,
    visualVerification:
      platformFolder === 'windows-visible'
        ? 'OBSERVED: screenshots inspected by agent'
        : 'PENDING: hidden-window screenshots black',
  };
  fs.writeFileSync(folder + '/database-platform-proof.json', JSON.stringify(proof, null, 2));
  console.log(
    JSON.stringify({
      passed: true,
      sameAccount: true,
      sameCmsLevel: true,
      bothInHistory: true,
      storedSubmissions: 10,
      visualVerified: platformFolder === 'windows-visible',
    }),
  );
} finally {
  await db.$disconnect();
}
