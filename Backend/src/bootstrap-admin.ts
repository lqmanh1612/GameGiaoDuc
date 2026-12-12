import type { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
export async function bootstrapFirstAdmin(db: PrismaClient, input: unknown) {
  const body = z
    .object({
      username: z.string().trim().min(1).max(80),
      displayName: z.string().trim().min(1).max(160),
      password: z
        .string()
        .min(12)
        .max(72)
        .refine((v) => Buffer.byteLength(v, 'utf8') <= 72),
    })
    .strict()
    .parse(input);
  const passwordHash = await bcrypt.hash(body.password, 12);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext('GameGiaoDuc:first-admin'))::text`;
    if (await tx.user.count({ where: { role: 'ADMIN' } }))
      throw new Error('An Admin already exists; use normal Admin account management.');
    if (await tx.user.findUnique({ where: { username: body.username } }))
      throw new Error('Username already exists; refusing to overwrite or promote.');
    return tx.user.create({
      data: { username: body.username, displayName: body.displayName, passwordHash, role: 'ADMIN' },
      select: { id: true, username: true, role: true },
    });
  });
}
