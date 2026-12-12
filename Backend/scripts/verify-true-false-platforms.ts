import '../src/config.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
const folder = '../production/qa/evidence/true-false',
  windows = JSON.parse(fs.readFileSync(folder + '/windows/windows-result.json', 'utf8')),
  auth = JSON.parse(fs.readFileSync(folder + '/windows/windows-auth.json', 'utf8')),
  web = JSON.parse(fs.readFileSync(folder + '/webgl-result.json', 'utf8'));
const db = new PrismaClient();
try {
  const a = await db.gameSession.findUniqueOrThrow({
      where: { id: windows.sessionId },
      include: {
        items: { include: { submission: true, revision: { include: { question: true } } } },
      },
    }),
    b = await db.gameSession.findUniqueOrThrow({
      where: { id: web.sessionId },
      include: {
        items: { include: { submission: true, revision: { include: { question: true } } } },
      },
    });
  assert.equal(a.userId, b.userId);
  assert.equal(a.levelId, b.levelId);
  assert.equal(a.correctUnits, 10);
  assert.equal(b.correctUnits, 8);
  assert.equal(a.totalScore, windows.score);
  assert.equal(b.totalScore, web.score);
  for (const session of [a, b]) {
    assert.equal(session.mode, 'TRUE_FALSE');
    assert.equal(session.status, 'COMPLETED');
    assert.equal(session.items.length, 10);
    assert.ok(
      session.items.every((i) => i.submission && i.revision.question.type === 'TRUE_FALSE'),
    );
  }
  for (const flag of ['login', 'authenticated', 'expired', 'relogin', 'logout'])
    assert.equal(auth[flag], true);
  const progress = await db.userLevelProgress.findUniqueOrThrow({
    where: { userId_levelId: { userId: a.userId, levelId: a.levelId } },
  });
  assert.equal(progress.bestStars, 3);
  const best = await db.userModeBest.findUniqueOrThrow({
    where: { userId_levelId_mode: { userId: a.userId, levelId: a.levelId, mode: 'TRUE_FALSE' } },
  });
  assert.ok(best.bestScore >= Math.max(a.totalScore, b.totalScore));
  const history = await db.gameSession.findMany({
    where: { userId: a.userId, status: 'COMPLETED' },
    orderBy: { finishedAt: 'desc' },
    take: 50,
  });
  assert.ok(history.some((s) => s.id === a.id) && history.some((s) => s.id === b.id));
  const proof = {
    passed: true,
    observedAt: new Date().toISOString(),
    sameAccount: true,
    sameLevel: true,
    bothInHistory: true,
    bestStarsPreservedAfterLowerReplay: true,
    bestStars: progress.bestStars,
    windowsSession: a.id,
    webglSession: b.id,
    windowsCorrect: a.correctUnits,
    webglCorrect: b.correctUnits,
    windowsScore: a.totalScore,
    webglScore: b.totalScore,
    storedSubmissionsPerSession: 10,
    auth,
  };
  fs.writeFileSync(folder + '/platform-proof.json', JSON.stringify(proof, null, 2));
  console.log('TF_PLATFORM_HISTORY_PASS');
} finally {
  await db.$disconnect();
}
