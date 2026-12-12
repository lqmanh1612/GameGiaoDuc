import '../src/config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { bootstrapFirstAdmin } from '../src/bootstrap-admin.js';
test('Manual first-Admin bootstrap neither promotes existing users nor creates a second Admin', async () => {
  const db = new PrismaClient(),
    prefix = 'first-admin-' + randomUUID();
  let created: string | undefined;
  const existing = await db.user.create({
    data: {
      username: prefix + '-student',
      displayName: 'QA',
      role: 'STUDENT',
      passwordHash: 'disabled',
    },
  });
  try {
    const input = { username: prefix, displayName: 'Admin QA', password: randomUUID() };
    await assert.rejects(bootstrapFirstAdmin(db, { ...input, username: existing.username }));
    assert.equal((await db.user.findUniqueOrThrow({ where: { id: existing.id } })).role, 'STUDENT');
    const results = await Promise.allSettled([
      bootstrapFirstAdmin(db, input),
      bootstrapFirstAdmin(db, { ...input, username: prefix + '-second' }),
    ]);
    const succeeded = results.filter((r) => r.status === 'fulfilled');
    assert.equal(succeeded.length, 1);
    created = (succeeded[0] as PromiseFulfilledResult<{ id: string }>).value.id;
    await assert.rejects(bootstrapFirstAdmin(db, { ...input, username: prefix + '-third' }));
  } finally {
    if (created) await db.user.delete({ where: { id: created } });
    await db.user.delete({ where: { id: existing.id } });
    await db.$disconnect();
  }
});
