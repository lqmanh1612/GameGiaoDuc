import { Router } from 'express';
import { Prisma, type PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { ApiError } from './errors.js';

export function rateLimit(limit: number, windowMs: number, error: string) {
  const windows = new Map<string, { used: number; expires: number }>();
  return (key: string) => {
    const now = Date.now();
    for (const [id, window] of windows) {
      if (window.expires <= now) windows.delete(id);
    }
    let window = windows.get(key);
    if (!window) {
      if (windows.size >= 4096) throw new ApiError(429, error);
      window = { used: 0, expires: now + windowMs };
      windows.set(key, window);
    }
    if (window.used >= limit) throw new ApiError(429, error);
    window.used++;
  };
}

const registration = z
  .object({
    username: z.string().trim().min(1).max(80),
    displayName: z.string().trim().min(1).max(160),
    password: z
      .string()
      .min(12)
      .max(72)
      .refine((value) => Buffer.byteLength(value, 'utf8') <= 72),
    role: z.enum(['STUDENT', 'TEACHER']),
    email: z.string().trim().toLowerCase().email().max(254).optional(),
  })
  .strict();

export function registrationRouter(
  db: PrismaClient,
  verify?: (id: string, email: string, hash: string, ip: string) => Promise<boolean>,
) {
  const router = Router();
  const limit = rateLimit(8, 10 * 60_000, 'REGISTRATION_RATE_LIMIT');
  router.post('/', async (req, res) => {
    if (req.session.userId) throw new ApiError(409, 'ALREADY_AUTHENTICATED');
    limit(req.ip ?? 'unknown');
    const { password, email, ...account } = registration.parse(req.body);
    const passwordHash = await bcrypt.hash(password, 12);
    try {
      const user = await db.user.create({
        data: { ...account, passwordHash },
        select: { id: true, displayName: true, role: true },
      });
      const emailVerificationSent =
        email && verify
          ? await verify(user.id, email, passwordHash, req.ip || 'unknown')
          : undefined;
      res.status(201).json({ user, ...(email ? { emailVerificationSent } : {}) });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ApiError(409, 'USERNAME_EXISTS');
      }
      throw error;
    }
  });
  return router;
}
