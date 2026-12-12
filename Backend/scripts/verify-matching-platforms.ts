import '../src/config.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
const folder = '../production/qa/evidence/matching',
  windows = JSON.parse(fs.readFileSync(folder + '/windows/windows-result.json', 'utf8')),
  auth = JSON.parse(fs.readFileSync(folder + '/windows/windows-auth.json', 'utf8')),
  web = JSON.parse(fs.readFileSync(folder + '/webgl-result.json', 'utf8'));
const db = new PrismaClient();
try {
  const sessions = await Promise.all(
    [windows.sessionId, web.sessionId].map((id) =>
      db.gameSession.findUniqueOrThrow({
        where: { id },
        include: {
          items: { include: { submission: true, revision: { include: { question: true } } } },
        },
      }),
    ),
  );
  const [a, b] = sessions;
  assert.equal(a.userId, b.userId);
  assert.equal(a.levelId, b.levelId);
  assert.equal(a.correctUnits, 19);
  assert.equal(b.correctUnits, 17);
  assert.equal(a.totalScore, windows.score);
  assert.equal(b.totalScore, web.score);
  for (const s of sessions) {
    assert.equal(s.mode, 'MATCHING_PAIRS');
    assert.equal(s.status, 'COMPLETED');
    assert.equal(s.totalUnits, 20);
    assert.equal(s.items.length, 5);
    assert.ok(s.items.every((i) => i.submission && i.revision.question.type === 'MATCHING'));
    const first = s.items.find((i) => i.sequence === 1)!.submission!.feedback as any;
    assert.equal(first.timedOut, true);
    assert.equal(first.correctPairs, 3);
    assert.equal(first.speedBonus, 0);
    assert.equal(first.awardedScore, 300);
  }
  for (const flag of ['login', 'authenticated', 'expired', 'relogin', 'logout'])
    assert.equal(auth[flag], true);
  const progress = await db.userLevelProgress.findUniqueOrThrow({
    where: { userId_levelId: { userId: a.userId, levelId: a.levelId } },
  });
  assert.equal(progress.bestStars, 3);
  const best = await db.userModeBest.findUniqueOrThrow({
    where: {
      userId_levelId_mode: { userId: a.userId, levelId: a.levelId, mode: 'MATCHING_PAIRS' },
    },
  });
  assert.ok(best.bestScore >= Math.max(a.totalScore, b.totalScore));
  const history = await db.gameSession.findMany({
    where: { userId: a.userId, status: 'COMPLETED' },
    orderBy: { finishedAt: 'desc' },
    take: 50,
  });
  assert.ok(history.some((s) => s.id === a.id) && history.some((s) => s.id === b.id));
  fs.writeFileSync(
    folder + '/platform-proof.json',
    JSON.stringify(
      {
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
        storedSubmissionsPerSession: 5,
        totalPairsPerSession: 20,
        partialTimeoutBoth: true,
        auth,
      },
      null,
      2,
    ),
  );
  console.log('MATCHING_PLATFORM_HISTORY_PASS');
} finally {
  await db.$disconnect();
}
