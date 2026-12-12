import '../src/config.js';
import fs from 'node:fs';
import { PrismaClient } from '@prisma/client';
// Local QA only: expire the designated learner's real PostgreSQL session.
// No application endpoint, bypass, or authentication change is introduced.
const db = new PrismaClient();
try {
  const log = process.argv[2];
  if (log && log !== '--now') {
    const deadline = Date.now() + 180000;
    while (
      !fs.existsSync(log) ||
      !fs.readFileSync(log, 'utf8').includes('LP_AUTH_READY_FOR_EXPIRY')
    ) {
      if (Date.now() > deadline) throw new Error('Player did not reach expiry checkpoint.');
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  const local = JSON.parse(fs.readFileSync(process.argv[3] || '.runtime/config.json', 'utf8'));
  const user = await db.user.findUniqueOrThrow({ where: { username: local.DEMO_USERNAME } });
  const changed = await db.authSession.updateMany({
    where: { sess: { path: ['userId'], equals: user.id } },
    data: { expire: new Date(Date.now() - 1000) },
  });
  if (!changed.count) throw new Error('No authenticated session found to expire.');
  console.log(
    JSON.stringify({
      expiredSessions: changed.count,
      fixture: 'PostgreSQL idle expiry',
      secretsLogged: false,
    }),
  );
} finally {
  await db.$disconnect();
}
