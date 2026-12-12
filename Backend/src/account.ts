import { Router } from 'express';
import type { PrismaClient, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { ApiError } from './errors.js';
import { rateLimit } from './registration.js';
import { config } from './config.js';
import { emailAddress, revokeEmailTokens } from './email-recovery.js';
const visible = {
  id: true,
  username: true,
  displayName: true,
  role: true,
  verifiedEmail: true,
  emailVerifiedAt: true,
} as const;
async function teacher(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT id FROM "User" WHERE id=${id}::uuid FOR UPDATE`;
  const user = await tx.user.findUnique({ where: { id } });
  if (!user?.isActive || !['TEACHER', 'STUDENT'].includes(user.role))
    throw new ApiError(403, 'ACCOUNT_FORBIDDEN');
  return user;
}
export function accountRouter(
  db: PrismaClient,
  verify: (id: string, email: string, password: string, ip: string) => Promise<void>,
) {
  const router = Router();
  const limit = rateLimit(6, 10 * 60_000, 'PASSWORD_CHANGE_RATE_LIMIT');
  router.use((_req, res, next) => {
    if (!['TEACHER', 'STUDENT'].includes(res.locals.user.role))
      throw new ApiError(403, 'ACCOUNT_FORBIDDEN');
    next();
  });
  router.get('/', async (_req, res) =>
    res.json({
      user: await db.user.findUniqueOrThrow({ where: { id: res.locals.user.id }, select: visible }),
    }),
  );
  router.post('/profile', async (req, res) => {
    const { displayName } = z
      .object({ displayName: z.string().trim().min(1).max(160) })
      .strict()
      .parse(req.body);
    const user = await db.$transaction(async (tx) => {
      await teacher(tx, res.locals.user.id);
      return tx.user.update({
        where: { id: res.locals.user.id },
        data: { displayName },
        select: visible,
      });
    });
    res.json({ user });
  });
  router.post('/email', async (req, res) => {
    const b = z
      .object({ email: emailAddress, currentPassword: z.string().min(1).max(200) })
      .strict()
      .parse(req.body);
    await verify(res.locals.user.id, b.email, b.currentPassword, req.ip || 'unknown');
    res.json({
      ok: true,
      message: 'Đã gửi liên kết xác minh. Email chỉ thay đổi sau khi bạn xác nhận.',
    });
  });
  router.post('/password', async (req, res) => {
    limit(res.locals.user.id);
    const b = z
      .object({
        currentPassword: z.string().min(1).max(200),
        newPassword: z
          .string()
          .min(12)
          .max(72)
          .refine((v) => Buffer.byteLength(v, 'utf8') <= 72),
        confirmation: z.string().max(200),
      })
      .strict()
      .refine((v) => v.newPassword === v.confirmation)
      .parse(req.body);
    const before = await db.user.findUniqueOrThrow({ where: { id: res.locals.user.id } });
    if (!(await bcrypt.compare(b.currentPassword, before.passwordHash)))
      throw new ApiError(400, 'CURRENT_PASSWORD_INVALID');
    const passwordHash = await bcrypt.hash(b.newPassword, 12);
    await db.$transaction(async (tx) => {
      const current = await teacher(tx, before.id);
      if (current.passwordHash !== before.passwordHash) throw new ApiError(409, 'ACCOUNT_CHANGED');
      await tx.user.update({ where: { id: before.id }, data: { passwordHash } });
      await revokeEmailTokens(tx, before.id);
      await tx.$executeRaw`DELETE FROM auth_sessions WHERE sess->>'userId'=${before.id}`;
    });
    await new Promise<void>((resolve, reject) =>
      req.session.destroy((error) => (error ? reject(error) : resolve())),
    );
    res.clearCookie('gameduc.sid', {
      httpOnly: true,
      sameSite: 'strict',
      secure: config.production,
    });
    res.json({ ok: true });
  });
  return router;
}
