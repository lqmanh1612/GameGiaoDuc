import { Router } from 'express';
import { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { ApiError } from './errors.js';
import { revokeEmailTokens } from './email-recovery.js';
const id = z.string().uuid(),
  role = z.enum(['STUDENT', 'TEACHER', 'ADMIN']);
const visible = {
  id: true,
  username: true,
  displayName: true,
  role: true,
  isActive: true,
} as const;
async function lockAdmins(tx: Prisma.TransactionClient, actorId: string) {
  await tx.$queryRaw`SELECT id FROM "User" WHERE role='ADMIN' AND "isActive"=true ORDER BY id FOR UPDATE`;
  const actor = await tx.user.findUnique({ where: { id: actorId } });
  if (!actor?.isActive || actor.role !== 'ADMIN') throw new ApiError(403, 'ADMIN_REQUIRED');
}
export function adminRouter(db: PrismaClient) {
  const router = Router();
  router.use((_req, res, next) => {
    if (res.locals.user.role !== 'ADMIN') throw new ApiError(403, 'ADMIN_REQUIRED');
    next();
  });
  router.get('/users', async (_req, res) =>
    res.json({
      users: await db.user.findMany({
        select: visible,
        orderBy: [{ username: 'asc' }, { id: 'asc' }],
      }),
    }),
  );
  router.post('/users', async (req, res) => {
    const b = z
      .object({
        username: z.string().trim().min(1).max(80),
        displayName: z.string().trim().min(1).max(160),
        password: z
          .string()
          .min(12)
          .refine((v) => Buffer.byteLength(v, 'utf8') <= 72, 'Password exceeds bcrypt byte bound'),
        role,
      })
      .strict()
      .parse(req.body);
    const passwordHash = await bcrypt.hash(b.password, 12);
    const user = await db.$transaction(async (tx) => {
      await lockAdmins(tx, res.locals.user.id);
      return tx.user.create({
        data: { username: b.username, displayName: b.displayName, passwordHash, role: b.role },
        select: visible,
      });
    });
    res.json({ user });
  });
  router.post('/users/:id', async (req, res) => {
    const targetId = id.parse(req.params.id),
      b = z
        .object({ role, isActive: z.boolean(), expectedRole: role, expectedActive: z.boolean() })
        .strict()
        .parse(req.body);
    if (targetId === res.locals.user.id) throw new ApiError(409, 'ADMIN_SELF_CHANGE_DENIED');
    res.json(
      await db.$transaction(async (tx) => {
        await lockAdmins(tx, res.locals.user.id);
        await tx.$queryRaw`SELECT id FROM "User" WHERE id=${targetId}::uuid FOR UPDATE`;
        const target = await tx.user.findUnique({ where: { id: targetId } });
        if (!target) throw new ApiError(404, 'USER_NOT_FOUND');
        if (target.role !== b.expectedRole || target.isActive !== b.expectedActive)
          throw new ApiError(409, 'USER_CHANGED');
        if (
          target.role === 'ADMIN' &&
          target.isActive &&
          (b.role !== 'ADMIN' || !b.isActive) &&
          (await tx.user.count({ where: { role: 'ADMIN', isActive: true } })) <= 1
        )
          throw new ApiError(409, 'LAST_ADMIN_REQUIRED');
        const changed = target.role !== b.role || target.isActive !== b.isActive;
        if (changed) await revokeEmailTokens(tx, targetId);
        const user = await tx.user.update({
          where: { id: targetId },
          data: { role: b.role, isActive: b.isActive },
          select: visible,
        });
        const revokedSessions = changed
          ? await tx.$executeRaw`DELETE FROM auth_sessions WHERE sess->>'userId'=${targetId}`
          : 0;
        return { user, revokedSessions };
      }),
    );
  });
  router.post('/moderation', async (req, res) => {
    const b = z
      .object({
        kind: z.enum(['Topic', 'Unit', 'Level', 'QuizSet', 'Question']),
        id,
        expectedStatus: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']),
      })
      .strict()
      .parse(req.body);
    res.json(
      await db.$transaction(async (tx) => {
        await lockAdmins(tx, res.locals.user.id);
        // Identifiers come only from the closed enum above; values remain parameters.
        const table = '"' + b.kind + '"';
        const rows = await tx.$queryRawUnsafe<{ id: string; status: string }[]>(
          'SELECT id,status FROM ' + table + ' WHERE id=$1::uuid FOR UPDATE',
          b.id,
        );
        const row = rows[0];
        if (!row) throw new ApiError(404, 'CONTENT_NOT_FOUND');
        if (row.status !== b.expectedStatus) throw new ApiError(409, 'CONTENT_CHANGED');
        await tx.$executeRawUnsafe(
          'UPDATE ' + table + " SET status='ARCHIVED' WHERE id=$1::uuid",
          b.id,
        );
        return { id: b.id, kind: b.kind, status: 'ARCHIVED' };
      }),
    );
  });
  router.use((err: unknown, _req: any, _res: any, next: any) => {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')
      return next(new ApiError(409, 'USERNAME_EXISTS'));
    next(err);
  });
  return router;
}
