import '../src/config.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
const file = process.argv[2];
if (!file) throw new Error('Pass a player result JSON path.');
const player = JSON.parse(fs.readFileSync(file, 'utf8'));
const db = new PrismaClient();
try {
  const saved = await db.gameSession.findUniqueOrThrow({
    where: { id: player.sessionId },
    include: { items: { include: { submission: true } } },
  });
  assert.equal(saved.status, 'COMPLETED');
  assert.equal(saved.totalScore, player.score);
  assert.equal(saved.correctUnits, player.correctUnits);
  assert.equal(saved.totalUnits, player.totalUnits);
  const expectedItems =
    saved.mode === 'MATCHING_PAIRS' ? (saved.rulesSnapshot as any).count : saved.totalUnits;
  assert.equal(saved.items.filter((i) => i.submission).length, expectedItems);
  console.log(
    JSON.stringify({
      verified: true,
      sessionId: saved.id,
      score: saved.totalScore,
      correctUnits: saved.correctUnits,
      totalUnits: saved.totalUnits,
      submissions: saved.items.length,
      database: 'PostgreSQL',
    }),
  );
} finally {
  await db.$disconnect();
}
