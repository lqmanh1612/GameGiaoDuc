import fs from 'node:fs';
import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
import { config } from '../src/config.ts';
const f = JSON.parse(fs.readFileSync('.runtime/unified-student-fixture.json', 'utf8'));
assert.match(f.database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
const url = new URL(config.databaseUrl);
assert.ok(['localhost', '127.0.0.1'].includes(url.hostname));
url.pathname = '/' + f.database;
const db = new PrismaClient({ datasourceUrl: url.href });
try {
  if (process.argv[2] === 'expire') {
    const removed = await db.authSession.deleteMany({
      where: { sess: { path: ['userId'], equals: f.studentId } },
    });
    console.log('QA_STUDENT_SESSIONS_REVOKED ' + removed.count);
  } else {
    const runs = await db.practiceRun.findMany({
      where: { studentUserId: f.studentId },
      orderBy: { createdAt: 'desc' },
      include: { items: { include: { answer: true } } },
    });
    if (process.argv[2] === 'expired-fixture') {
      const expired = runs.find(
        (r) =>
          r.mode === 'TRUE_FALSE' &&
          r.expiresAt.getTime() <= Date.now() &&
          r.items.some((i) => !i.answer),
      );
      assert.ok(expired, 'A genuinely expired partial QA run is required');
      f.expiredRunId = expired.id;
      fs.writeFileSync('.runtime/unified-student-fixture.json', JSON.stringify(f), { mode: 0o600 });
    }
    const official = await db.gameSession.findMany({
      where: { userId: f.studentId },
      select: { id: true, status: true, totalScore: true, earnedStars: true },
    });
    const summary = {
      observedAt: new Date().toISOString(),
      runs: runs.map((r) => ({
        id: r.id,
        mode: r.mode,
        status: r.status,
        answers: r.items.filter((i) => i.answer).length,
        correct: r.items.reduce((s, i) => s + (i.answer?.correctUnits || 0), 0),
      })),
      official,
    };
    fs.writeFileSync(
      '../production/qa/evidence/unified-student-unity/' +
        (process.argv[2] || 'database') +
        '.json',
      JSON.stringify(summary, null, 2),
    );
    console.log('QA_DATA_SNAPSHOT_SAVED runs=' + runs.length);
  }
} finally {
  await db.$disconnect();
}
