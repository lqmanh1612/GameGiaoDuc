import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import type { PrismaClient, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import nodemailer from 'nodemailer';
import { ApiError } from './errors.js';
import { config } from './config.js';
import { rateLimit } from './registration.js';

export type EmailMessage = { to: string; subject: string; text: string };
export type SendEmail = (message: EmailMessage) => Promise<void>;
export const emailAddress = z.string().trim().toLowerCase().email().max(254);
export const passwordSchema = z
  .string()
  .min(12)
  .max(72)
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72);
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const roles = ['STUDENT', 'TEACHER'];

export const smtpSend: SendEmail = async (message) => {
  const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASSWORD: pass, SMTP_FROM: from } = process.env;
  const port = Number(process.env.SMTP_PORT || '587');
  if (!host || !user || !pass || !from || !Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error('SMTP_NOT_CONFIGURED');
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: true,
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    logger: false,
    debug: false,
    disableFileAccess: true,
    disableUrlAccess: true,
    tls: { minVersion: 'TLSv1.2' },
  });
  try {
    await transporter.sendMail({ from, ...message });
  } finally {
    transporter.close();
  }
};

export async function revokeEmailTokens(tx: Prisma.TransactionClient, userId: string) {
  await tx.emailToken.updateMany({
    where: { userId, consumedAt: null, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export function emailRecovery(db: PrismaClient, send: SendEmail = smtpSend) {
  const requestIP = rateLimit(3, 15 * 60_000, 'EMAIL_RATE_LIMIT'),
    requestIdentity = rateLimit(3, 15 * 60_000, 'EMAIL_RATE_LIMIT');
  const redeemIP = rateLimit(10, 15 * 60_000, 'EMAIL_RATE_LIMIT');
  function rate(ip: string, identity: string, scope = 'verify') {
    requestIP(scope + ':' + ip);
    requestIdentity(scope + ':' + digest(identity.toLowerCase()));
  }
  async function issue(
    userId: string,
    purpose: 'VERIFY_EMAIL' | 'RESET_PASSWORD',
    targetEmail: string,
    expectedHash?: string,
    background = false,
  ) {
    const token = randomBytes(32).toString('hex'),
      tokenHash = digest(token);
    const created = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id=${userId}::uuid FOR UPDATE`;
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (
        !user?.isActive ||
        !roles.includes(user.role) ||
        (expectedHash && expectedHash !== user.passwordHash)
      )
        return null;
      if (purpose === 'RESET_PASSWORD' && user.verifiedEmail !== targetEmail) return null;
      const prior = await tx.emailToken.findFirst({
        where: { userId, purpose },
        orderBy: { createdAt: 'desc' },
      });
      if (prior && Date.now() - prior.createdAt.getTime() < 60000)
        throw new ApiError(429, 'EMAIL_RATE_LIMIT');
      await tx.emailToken.updateMany({
        where: { userId, purpose, consumedAt: null, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return tx.emailToken.create({
        data: {
          userId,
          purpose,
          targetEmail,
          tokenHash,
          expiresAt: new Date(
            Date.now() + (purpose === 'VERIFY_EMAIL' ? 24 * 3600_000 : 15 * 60_000),
          ),
        },
      });
    });
    if (!created) return false;
    const action = purpose === 'VERIFY_EMAIL' ? 'verify' : 'reset';
    const deliver = async () => {
      try {
        await send({
          to: targetEmail,
          subject:
            purpose === 'VERIFY_EMAIL' ? 'Xác minh email Tri thức' : 'Đặt lại mật khẩu Tri thức',
          text:
            (purpose === 'VERIFY_EMAIL'
              ? 'Xác nhận địa chỉ email trong 24 giờ: '
              : 'Đặt lại mật khẩu trong 15 phút: ') +
            config.origin +
            '/cms/#email/' +
            action +
            '/' +
            token +
            '\nNếu không yêu cầu, hãy bỏ qua thư này.',
        });
      } catch {
        await db.emailToken.updateMany({
          where: { id: created.id, consumedAt: null },
          data: { revokedAt: new Date() },
        });
        // No transport exception/body/address/token is included in operational logs.
        console.error('EMAIL_DELIVERY_FAILED');
        throw new ApiError(503, 'EMAIL_UNAVAILABLE');
      }
    };
    if (background) {
      void deliver().catch(() => {});
    } else await deliver();
    return true;
  }
  async function requestVerification(userId: string, email: string, password: string, ip: string) {
    rate(ip, userId);
    const current = await db.user.findUniqueOrThrow({ where: { id: userId } });
    if (!(await bcrypt.compare(password, current.passwordHash)))
      throw new ApiError(400, 'CURRENT_PASSWORD_INVALID');
    if (!(await issue(userId, 'VERIFY_EMAIL', emailAddress.parse(email), current.passwordHash)))
      throw new ApiError(409, 'ACCOUNT_CHANGED');
  }
  async function registrationVerification(userId: string, email: string, hash: string, ip: string) {
    try {
      rate(ip, userId);
      return await issue(userId, 'VERIFY_EMAIL', emailAddress.parse(email), hash);
    } catch {
      return false;
    }
  }
  async function redeem(
    token: string,
    purpose: 'VERIFY_EMAIL' | 'RESET_PASSWORD',
    passwordHash?: string,
  ) {
    const found = await db.emailToken.findUnique({ where: { tokenHash: digest(token) } });
    if (!found) throw new ApiError(400, 'EMAIL_LINK_INVALID');
    try {
      return await db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id=${found.userId}::uuid FOR UPDATE`;
        const user = await tx.user.findUniqueOrThrow({ where: { id: found.userId } }),
          current = await tx.emailToken.findUniqueOrThrow({ where: { id: found.id } });
        if (
          !user.isActive ||
          !roles.includes(user.role) ||
          current.purpose !== purpose ||
          current.consumedAt ||
          current.revokedAt ||
          current.expiresAt.getTime() <= Date.now() ||
          (purpose === 'RESET_PASSWORD' && current.targetEmail !== user.verifiedEmail)
        )
          throw new ApiError(400, 'EMAIL_LINK_INVALID');
        await tx.user.update({
          where: { id: user.id },
          data:
            purpose === 'VERIFY_EMAIL'
              ? { verifiedEmail: current.targetEmail, emailVerifiedAt: new Date() }
              : { passwordHash: passwordHash! },
        });
        await tx.emailToken.update({ where: { id: current.id }, data: { consumedAt: new Date() } });
        await revokeEmailTokens(tx, user.id);
        await tx.$executeRaw`DELETE FROM auth_sessions WHERE sess->>'userId'=${user.id}`;
      });
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if ((error as any)?.code === 'P2002') throw new ApiError(400, 'EMAIL_LINK_INVALID');
      throw error;
    }
  }
  const router = Router();
  router.post('/password-reset/request', async (req, res) => {
    const started = Date.now();
    const { identifier } = z
      .object({ identifier: z.string().trim().min(1).max(254) })
      .strict()
      .parse(req.body);
    rate(req.ip || 'unknown', identifier, 'reset');
    const user = await db.user.findFirst({
      where: {
        isActive: true,
        role: { in: roles },
        OR: [{ username: identifier }, { verifiedEmail: identifier.toLowerCase() }],
      },
    });
    if (user?.verifiedEmail) {
      try {
        await issue(user.id, 'RESET_PASSWORD', user.verifiedEmail, undefined, true);
      } catch (error) {
        if (!(
          error instanceof ApiError &&
          ['EMAIL_UNAVAILABLE', 'EMAIL_RATE_LIMIT'].includes(error.code)
        ))
          throw error;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, 150 - (Date.now() - started))));
    res.json({
      ok: true,
      message:
        'Nếu tài khoản có email đã xác minh, hướng dẫn khôi phục sẽ được gửi. Hãy kiểm tra cả thư rác.',
    });
  });
  router.post('/password-reset/complete', async (req, res) => {
    redeemIP(req.ip || 'unknown');
    const b = z
      .object({
        token: z.string().regex(/^[a-f0-9]{64}$/),
        newPassword: passwordSchema,
        confirmation: z.string().max(200),
      })
      .strict()
      .refine((v) => v.newPassword === v.confirmation)
      .parse(req.body);
    await redeem(b.token, 'RESET_PASSWORD', await bcrypt.hash(b.newPassword, 12));
    res.json({ ok: true });
  });
  router.post('/email/verify', async (req, res) => {
    redeemIP(req.ip || 'unknown');
    const { token } = z
      .object({ token: z.string().regex(/^[a-f0-9]{64}$/) })
      .strict()
      .parse(req.body);
    await redeem(token, 'VERIFY_EMAIL');
    res.json({ ok: true });
  });
  return { router, requestVerification, registrationVerification };
}
