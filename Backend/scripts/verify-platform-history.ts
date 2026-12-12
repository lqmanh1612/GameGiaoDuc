import '../src/config.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
const root = '../production/qa/evidence/learning-path-v2/';
const windows = JSON.parse(fs.readFileSync(root + 'windows-final/windows-result.json', 'utf8'));
const web = JSON.parse(fs.readFileSync(root + 'webgl-result.json', 'utf8'));
const db = new PrismaClient();
try {
  const a = await db.gameSession.findUniqueOrThrow({ where: { id: windows.sessionId } });
  const b = await db.gameSession.findUniqueOrThrow({ where: { id: web.sessionId } });
  assert.equal(a.userId, b.userId);
  const history = await db.gameSession.findMany({
    where: { userId: a.userId, status: 'COMPLETED' },
    orderBy: { finishedAt: 'desc' },
    take: 50,
  });
  assert.ok(history.some((s) => s.id === a.id) && history.some((s) => s.id === b.id));
  console.log(
    JSON.stringify({ sameAccount: true, bothResultsInHistory: true, windows: a.id, webgl: b.id }),
  );
} finally {
  await db.$disconnect();
}
