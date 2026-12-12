import express from 'express';
import { studentEntry } from './student-entry.js';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { config } from './config.js';
import { rulesSchema, scoreUnits, starsFor } from './rules.js';
import { publishedPath } from './learning-path.js';
import { ApiError } from './errors.js';
import { cmsRouter } from './cms.js';
import { typeForMode, questionProblems } from './content.js';
import { boardSnapshot, canonicalPairs, evaluateBoard, type Board, type Pair } from './matching.js';
import { adminRouter } from './admin.js';
import { reportingRouter, type Diagnostics } from './reporting.js';
import { registrationRouter } from './registration.js';
import { classroomRouter, lockClass, visibleTopic } from './classrooms.js';
import { practiceRouter } from './practice.js';
import { accountRouter } from './account.js';
import { emailRecovery, type SendEmail } from './email-recovery.js';

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    csrf?: string;
    createdAt?: number;
  }
}
const token = () => randomBytes(32).toString('hex');
const uuid = z.string().uuid();
const classScope = (req: express.Request) => uuid.optional().parse(req.query.classroomId);
const json = (value: unknown) => value as Prisma.InputJsonValue;
const publicUser = (u: { id: string; displayName: string; role: string }) => ({
  id: u.id,
  displayName: u.displayName,
  role: u.role,
});
const resultDto = (s: {
  id: string;
  levelId: string;
  totalScore: number;
  correctUnits: number;
  totalUnits: number;
  accuracy: number;
  earnedStars: number;
  status: string;
}) => ({
  sessionId: s.id,
  levelId: s.levelId,
  score: s.totalScore,
  correctUnits: s.correctUnits,
  totalUnits: s.totalUnits,
  accuracy: s.accuracy,
  stars: s.earnedStars,
  status: s.status,
});

export function createApp(db: PrismaClient, options: { sendEmail?: SendEmail } = {}) {
  const app = express();
  const recovery = emailRecovery(db, options.sendEmail);
  if (config.production && config.trustProxyLoopback) app.set('trust proxy', 'loopback');
  const diagnostics: Diagnostics = {
    startedAt: new Date().toISOString(),
    clientErrors: 0,
    serverErrors: 0,
  };
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/'))
      res.once('finish', () => {
        if (res.statusCode >= 500) diagnostics.serverErrors++;
        else if (res.statusCode >= 400) diagnostics.clientErrors++;
      });
    next();
  });
  const pool = new pg.Pool({ connectionString: config.databaseUrl });
  const Store = connectPgSimple(session);
  const store = new Store({ pool, tableName: 'auth_sessions', createTableIfMissing: false });
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.locals.receivedAt = Date.now();
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (req.path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use('/api/v1/cms/my-sets', express.json({ limit: '2mb' })); // Up to 100 question drafts saved together.
  app.use('/api/v1/cms', express.json({ limit: '64kb' })); // Bounded Unicode board authoring; gameplay/auth limits unchanged.
  app.use('/api', express.json({ limit: '16kb' }));
  app.use('/api/v1/game-sessions', (_req, res, next) => {
    res.locals.bodyReceivedAt = Date.now();
    next();
  }); // Complete body, before session-store/authorization/row-lock waits.
  app.use(
    '/api',
    session({
      name: 'gameduc.sid',
      secret: config.secret,
      store,
      resave: false,
      saveUninitialized: false,
      rolling: true,
      cookie: {
        httpOnly: true,
        sameSite: 'strict',
        secure: config.production,
        maxAge: 30 * 60 * 1000,
      },
    }),
  );
  app.use('/api', (req, _res, next) => {
    if (req.headers.origin && req.headers.origin !== config.origin)
      return next(new ApiError(403, 'ORIGIN_DENIED'));
    if (req.method === 'POST') {
      const sent = req.get('X-CSRF-Token') || '';
      const expected = req.session.csrf || '';
      if (
        !expected ||
        !/^[a-f0-9]{64}$/.test(sent) ||
        sent.length !== expected.length ||
        !timingSafeEqual(Buffer.from(sent), Buffer.from(expected))
      )
        return next(new ApiError(403, 'CSRF_INVALID'));
    }
    next();
  });
  app.get('/api/v1/auth/csrf', (req, res) => {
    req.session.csrf ||= token();
    res.json({ csrfToken: req.session.csrf });
  });
  app.get('/api/v1/health', async (_req, res) => {
    try {
      await db.$queryRaw`SELECT 1`;
      res.json({ status: 'ok' });
    } catch {
      res.status(503).json({ status: 'unavailable' });
    }
  });
  app.use('/api/v1/auth/register', registrationRouter(db, recovery.registrationVerification));
  app.use('/api/v1/auth', recovery.router);
  const attempts = new Map<string, { count: number; until: number }>();
  app.post('/api/v1/auth/login', async (req, res) => {
    const body = z
      .object({
        username: z.string().min(1).max(80),
        password: z.string().min(1).max(128),
        portal: z.enum(['STUDENT', 'TEACHER', 'ADMIN']).optional(),
      })
      .strict()
      .parse(req.body);
    const now = Date.now();
    for (const [key, value] of attempts) if (value.until < now) attempts.delete(key);
    const key = req.ip || 'unknown';
    const attempt = attempts.get(key) || { count: 0, until: now + 600000 };
    if (++attempt.count > 30) throw new ApiError(429, 'LOGIN_RATE_LIMIT');
    attempts.set(key, attempt);
    const user = await db.user.findUnique({ where: { username: body.username } });
    if (!user || !user.isActive || !(await bcrypt.compare(body.password, user.passwordHash)))
      throw new ApiError(401, 'INVALID_CREDENTIALS');
    // Serialize session creation against password rotation/revocation on this user.
    const current = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id=${user.id}::uuid FOR UPDATE`;
      const fresh = await tx.user.findUnique({ where: { id: user.id } });
      if (!fresh?.isActive || fresh.passwordHash !== user.passwordHash)
        throw new ApiError(401, 'INVALID_CREDENTIALS');
      if (body.portal && fresh.role !== body.portal)
        throw new ApiError(403, 'LOGIN_PORTAL_MISMATCH');
      await new Promise<void>((resolve, reject) =>
        req.session.regenerate((e) => (e ? reject(e) : resolve())),
      );
      req.session.userId = fresh.id;
      req.session.createdAt = now;
      req.session.csrf = token();
      await new Promise<void>((resolve, reject) =>
        req.session.save((e) => (e ? reject(e) : resolve())),
      );
      return fresh;
    });
    res.json({ user: publicUser(current), csrfToken: req.session.csrf });
  });
  // A signed-in session that has expired or lost its account can still be discarded.
  // This route stays behind the same origin and CSRF checks as other writes.
  app.post('/api/v1/auth/logout', async (req, res) => {
    if (!req.session.userId) throw new ApiError(401, 'LOGIN_REQUIRED');
    await new Promise<void>((resolve, reject) =>
      req.session.destroy((e) => (e ? reject(e) : resolve())),
    );
    res.clearCookie('gameduc.sid', {
      httpOnly: true,
      sameSite: 'strict',
      secure: config.production,
    });
    res.json({ ok: true });
  });
  app.use('/api/v1', async (req, res, next) => {
    if (
      !req.session.userId ||
      !req.session.createdAt ||
      Date.now() - req.session.createdAt > 8 * 3600000
    )
      throw new ApiError(401, 'LOGIN_REQUIRED');
    const user = await db.user.findUnique({ where: { id: req.session.userId } });
    if (!user?.isActive) throw new ApiError(401, 'LOGIN_REQUIRED');
    res.locals.user = user;
    next();
  });
  app.use('/api/v1/account', accountRouter(db, recovery.requestVerification));
  app.get('/api/v1/auth/me', (_req, res) => res.json({ user: publicUser(res.locals.user) }));
  app.use('/api/v1/classrooms', classroomRouter(db));
  app.use('/api/v1/practice', practiceRouter(db));
  app.get(['/api/v1/levels', '/api/v1/me/progress'], async (req, res) => {
    const user = res.locals.user;
    const scope = visibleTopic(user, classScope(req));
    res.json({ schemaVersion: 2, levels: await publishedPath(db, user.id, undefined, scope) });
  });
  app.use('/api/v1/cms', cmsRouter(db));
  app.use('/api/v1/admin', adminRouter(db));
  app.use('/api/v1/reports', reportingRouter(db, diagnostics));
  app.get('/api/v1/topics', async (req, res) => {
    const classroomId = classScope(req);
    const topics = await db.topic.findMany({
      where: visibleTopic(res.locals.user, classroomId),
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        title: true,
        _count: {
          select: {
            levels: {
              where: {
                status: 'PUBLISHED',
                unit: { status: 'PUBLISHED' },
                publishedRevisionId: { not: null },
              },
            },
          },
        },
      },
    });
    res.json({
      schemaVersion: 2,
      topics: topics.map((t) => ({
        id: t.id,
        title: t.title,
        ...(classroomId && t._count.levels === 0
          ? {
              practiceUrl:
                '/practice/?classroomId=' +
                encodeURIComponent(classroomId) +
                '&topicId=' +
                encodeURIComponent(t.id),
            }
          : {}),
      })),
    });
  });
  app.get('/api/v1/topics/:id/units', async (req, res) => {
    const user = res.locals.user;
    const scope = visibleTopic(user, classScope(req));
    const topicId = uuid.parse(req.params.id);
    const { topic, units, levels } = await db.$transaction(
      async (tx) => {
        const topic = await tx.topic.findFirst({ where: { ...scope, id: topicId } });
        if (!topic) throw new ApiError(404, 'TOPIC_NOT_FOUND');
        const units = await tx.unit.findMany({
          where: { topicId, status: 'PUBLISHED' },
          orderBy: { sortOrder: 'asc' },
        });
        const levels = await publishedPath(tx, user.id, topicId, scope);
        return { topic, units, levels };
      },
      { isolationLevel: 'RepeatableRead' },
    );
    res.json({
      schemaVersion: 2,
      topic: { id: topic.id, title: topic.title },
      totalLevels: levels.length,
      completedLevels: levels.filter((l) => l.completed).length,
      units: units.map((u) => ({
        id: u.id,
        title: u.title,
        order: u.sortOrder,
        levels: levels.filter((l) => l.unitId === u.id),
      })),
    });
  });
  app.get('/api/v1/units/:id/levels', async (req, res) => {
    const user = res.locals.user;
    const scope = visibleTopic(user, classScope(req));
    const unitId = uuid.parse(req.params.id);
    const levels = await db.$transaction(
      async (tx) => {
        const unit = await tx.unit.findFirst({
          where: { id: unitId, status: 'PUBLISHED', topic: scope },
        });
        if (!unit) throw new ApiError(404, 'UNIT_NOT_FOUND');
        return (await publishedPath(tx, user.id, unit.topicId, scope)).filter(
          (l) => l.unitId === unit.id,
        );
      },
      { isolationLevel: 'RepeatableRead' },
    );
    res.json({ schemaVersion: 2, levels });
  });
  app.post('/api/v1/game-sessions', async (req, res) => {
    const b = z
      .object({ levelId: uuid, requestId: uuid, classroomId: uuid.optional() })
      .strict()
      .parse(req.body);
    const user = res.locals.user;
    const userId = user.id as string;
    const replay = async () => {
      const previous = await db.gameSession.findUnique({
        where: { userId_createKey: { userId, createKey: b.requestId } },
      });
      if (
        previous &&
        (previous.levelId !== b.levelId || previous.classroomId !== (b.classroomId ?? null))
      )
        throw new ApiError(409, 'CREATE_CONFLICT');
      return previous;
    };
    const previous = await replay();
    if (previous)
      return res.json({
        id: previous.id,
        status: previous.status,
        totalItems:
          previous.mode === 'MATCHING_PAIRS'
            ? rulesSchema.parse(previous.rulesSnapshot).count
            : previous.totalUnits,
        gameMode: previous.mode,
      });
    let created;
    try {
      created = await db.$transaction(async (tx) => {
        if (b.classroomId) {
          await lockClass(tx, b.classroomId);
          const current = await tx.user.findUnique({
            where: { id: userId },
            select: { id: true, role: true, isActive: true },
          });
          if (!current?.isActive) throw new ApiError(401, 'LOGIN_REQUIRED');
          if (current.role !== 'STUDENT') throw new ApiError(403, 'STUDENT_REQUIRED');
        }
        const scope = visibleTopic(user, b.classroomId);
        const level = await tx.level.findFirst({
          where: { id: b.levelId, topic: scope },
          select: { topicId: true },
        });
        if (!level) throw new ApiError(404, 'LEVEL_NOT_FOUND');
        const node = (await publishedPath(tx, userId, level.topicId, scope)).find(
          (l) => l.id === b.levelId,
        );
        if (!node) throw new ApiError(404, 'LEVEL_NOT_FOUND');
        if (!node.isUnlocked) throw new ApiError(403, 'LEVEL_LOCKED');
        if (!node.available) throw new ApiError(409, 'MODE_OR_CONTENT_UNAVAILABLE');
        const revision = await tx.levelRevision.findUniqueOrThrow({
          where: { id: node.levelRevisionId },
          include: {
            quizSetRevision: {
              include: {
                items: {
                  orderBy: { sortOrder: 'asc' },
                  include: { questionRevision: { include: { question: true } } },
                },
              },
            },
          },
        });
        const rules = rulesSchema.parse(revision.rules);
        const revisions = revision.quizSetRevision.items
          .map((i) => i.questionRevision)
          .filter((q) => q.question.type === typeForMode(revision.gameMode))
          .slice(0, rules.count);
        if (revisions.length !== rules.count) throw new ApiError(422, 'INSUFFICIENT_QUESTIONS');
        if (revisions.some((q) => q.question.status !== 'PUBLISHED'))
          throw new ApiError(409, 'CONTENT_ARCHIVED');
        if (
          revisions.some(
            (r) => questionProblems(r.content, r.answerKey, typeForMode(revision.gameMode)!).length,
          )
        )
          throw new ApiError(422, 'CONTENT_INVALID');
        const snapshots = revisions.map((r) =>
          revision.gameMode === 'MATCHING_PAIRS'
            ? boardSnapshot(
                r.content as unknown as Board,
                r.answerKey as unknown as { pairs: Pair[] },
              )
            : { presentation: r.content, answerKey: r.answerKey },
        );
        const totalUnits =
          revision.gameMode === 'MATCHING_PAIRS'
            ? snapshots.reduce((n, r) => n + (r.presentation as Board).left.length, 0)
            : revisions.length;
        return tx.gameSession.create({
          data: {
            userId,
            levelId: node.id,
            mode: revision.gameMode,
            createKey: b.requestId,
            classroomId: b.classroomId,
            levelRevisionId: revision.id,
            quizSetRevisionId: revision.quizSetRevisionId,
            rulesSnapshot: json(rules),
            totalUnits,
            items: {
              create: revisions.map((r, i) => ({
                questionRevisionId: r.id,
                sequence: i + 1,
                presentation: json(snapshots[i].presentation),
                answerKey: json(snapshots[i].answerKey),
              })),
            },
          },
        });
      });
    } catch (e) {
      if (!(e instanceof Prisma.PrismaClientKnownRequestError) || e.code !== 'P2002') throw e;
      created = await replay();
      if (!created) throw e;
    }
    res.json({
      id: created.id,
      status: created.status,
      totalItems:
        created.mode === 'MATCHING_PAIRS'
          ? rulesSchema.parse(created.rulesSnapshot).count
          : created.totalUnits,
      gameMode: created.mode,
    });
  });
  async function locked(tx: Prisma.TransactionClient, id: string, userId: string) {
    uuid.parse(id);
    await tx.$queryRaw`SELECT id FROM "GameSession" WHERE id = ${id}::uuid AND "userId" = ${userId}::uuid FOR UPDATE`;
    const s = await tx.gameSession.findFirst({
      where: { id, userId },
      include: { items: { orderBy: { sequence: 'asc' }, include: { submission: true } } },
    });
    if (!s) throw new ApiError(404, 'SESSION_NOT_FOUND');
    return s;
  }
  app.get('/api/v1/game-sessions/:id', async (req, res) => {
    const s = await db.gameSession.findFirst({
      where: { id: uuid.parse(req.params.id), userId: res.locals.user.id },
      include: {
        items: {
          where: { submission: { isNot: null } },
          orderBy: { sequence: 'desc' },
          take: 1,
          include: { submission: true },
        },
      },
    });
    if (!s) throw new ApiError(404, 'SESSION_NOT_FOUND');
    const last = s.items[0];
    res.json({
      ...resultDto(s),
      gameMode: s.mode,
      lastItemId: last?.id || '',
      feedback: last?.submission?.feedback || null,
    });
  });
  app.post('/api/v1/game-sessions/:id/abandon', async (req, res) => {
    const state = await db.$transaction(async (tx) => {
      const s = await locked(tx, req.params.id as string, res.locals.user.id);
      if (s.status === 'ACTIVE')
        await tx.gameSession.update({ where: { id: s.id }, data: { status: 'ABANDONED' } });
      return { status: s.status === 'ACTIVE' ? 'ABANDONED' : s.status };
    });
    res.json(state);
  });
  app.get('/api/v1/game-sessions/:id/current-item', async (req, res) => {
    const data = await db.$transaction(async (tx) => {
      const s = await locked(tx, req.params.id as string, res.locals.user.id);
      if (s.status !== 'ACTIVE') return { status: s.status };
      let item = s.items.find((i) => !i.submission);
      if (!item) return { status: 'READY_TO_FINISH' };
      const now = new Date();
      if (!item.startedAt)
        item = {
          ...item,
          ...(await tx.sessionItem.update({
            where: { id: item.id },
            data: {
              startedAt: now,
              deadlineAt: new Date(
                now.getTime() + rulesSchema.parse(s.rulesSnapshot).seconds * 1000,
              ),
            },
          })),
        };
      if (s.mode === 'MATCHING_PAIRS') {
        const board = item.presentation as unknown as Board;
        return {
          status: 'BOARD',
          id: item.id,
          sequence: item.sequence,
          totalItems: s.items.length,
          totalPairs: board.left.length,
          text: board.text,
          left: board.left,
          right: board.right,
          totalScore: s.totalScore,
          streak: s.streak,
          allowedSeconds: rulesSchema.parse(s.rulesSnapshot).seconds,
          deadlineAt: item.deadlineAt!.toISOString(),
          serverTime: now.toISOString(),
        };
      }
      const content = item.presentation as {
        text: string;
        options: { id: string; text: string }[];
      };
      return {
        status: 'QUESTION',
        id: item.id,
        sequence: item.sequence,
        totalItems: s.totalUnits,
        text: content.text,
        options: content.options,
        totalScore: s.totalScore,
        streak: s.streak,
        allowedSeconds: rulesSchema.parse(s.rulesSnapshot).seconds,
        deadlineAt: item.deadlineAt!.toISOString(),
        serverTime: now.toISOString(),
      };
    });
    res.json(data);
  });
  app.post('/api/v1/game-sessions/:id/submissions', async (req, res) => {
    const receivedBodyAt = res.locals.bodyReceivedAt as number; // Matching only; option modes retain receivedAt.
    const b = z
      .union([
        z.object({ itemId: uuid, selectedOptionId: z.string().max(80).nullable() }).strict(),
        z
          .object({
            itemId: uuid,
            pairs: z
              .array(
                z
                  .object({ leftId: z.string().min(1).max(80), rightId: z.string().min(1).max(80) })
                  .strict(),
              )
              .max(6),
          })
          .strict(),
      ])
      .parse(req.body);
    const feedback = await db.$transaction(async (tx) => {
      const s = await locked(tx, req.params.id as string, res.locals.user.id);
      const item = s.items.find((i) => i.id === b.itemId);
      if (!item) throw new ApiError(404, 'ITEM_NOT_FOUND');
      if (s.mode === 'MATCHING_PAIRS') {
        if (!('pairs' in b)) throw new ApiError(400, 'INVALID_PAIRS');
        const board = item.presentation as unknown as Board;
        const answer = { pairs: canonicalPairs(b.pairs, board) };
        if (item.submission) {
          if (JSON.stringify(item.submission.answer) !== JSON.stringify(answer))
            throw new ApiError(409, 'SUBMISSION_CONFLICT');
          return item.submission.feedback;
        }
        if (
          s.status !== 'ACTIVE' ||
          s.items.find((i) => !i.submission)?.id !== item.id ||
          !item.deadlineAt
        )
          throw new ApiError(409, 'ITEM_NOT_ACTIVE');
        const evaluated = evaluateBoard(
          board,
          item.answerKey as unknown as { pairs: Pair[] },
          answer.pairs,
          s.streak,
          item.deadlineAt.getTime() - receivedBodyAt,
          rulesSchema.parse(s.rulesSnapshot),
        );
        const feedback = { ...evaluated, totalScore: s.totalScore + evaluated.awardedScore };
        await tx.submission.create({
          data: {
            itemId: item.id,
            answer: json(answer),
            correctUnits: evaluated.correctPairs,
            totalUnits: evaluated.totalPairs,
            awardedScore: evaluated.awardedScore,
            feedback: json(feedback),
            submittedAt: new Date(receivedBodyAt),
          },
        });
        await tx.gameSession.update({
          where: { id: s.id },
          data: {
            totalScore: feedback.totalScore,
            streak: evaluated.streak,
            correctUnits: s.correctUnits + evaluated.correctPairs,
          },
        });
        return feedback;
      }
      if (!('selectedOptionId' in b)) throw new ApiError(400, 'INVALID_OPTION');
      if (item.submission) {
        if (
          JSON.stringify(item.submission.answer) !==
          JSON.stringify({ selectedOptionId: b.selectedOptionId })
        )
          throw new ApiError(409, 'SUBMISSION_CONFLICT');
        return item.submission.feedback;
      }
      if (
        s.status !== 'ACTIVE' ||
        s.items.find((i) => !i.submission)?.id !== item.id ||
        !item.deadlineAt
      )
        throw new ApiError(409, 'ITEM_NOT_ACTIVE');
      const presentation = item.presentation as {
        options: { id: string; text: string }[];
        explanation?: string;
      };
      if (
        b.selectedOptionId !== null &&
        !presentation.options.some((o) => o.id === b.selectedOptionId)
      )
        throw new ApiError(400, 'INVALID_OPTION');
      const remaining = item.deadlineAt.getTime() - res.locals.receivedAt;
      const timedOut = remaining < 0;
      const correct =
        !timedOut && b.selectedOptionId === (item.answerKey as { optionId: string }).optionId;
      const scored = scoreUnits(
        correct ? 1 : 0,
        1,
        s.streak,
        remaining,
        rulesSchema.parse(s.rulesSnapshot),
      );
      const feedback = {
        correct,
        timedOut,
        awardedScore: scored.score,
        speedBonus: correct ? scored.speed : 0,
        comboBonus: correct ? scored.combo : 0,
        totalScore: s.totalScore + scored.score,
        streak: scored.streak,
        correctAnswer:
          presentation.options.find(
            (o) => o.id === (item.answerKey as { optionId: string }).optionId,
          )?.text || '',
        explanation: presentation.explanation || '',
      };
      await tx.submission.create({
        data: {
          itemId: item.id,
          answer: { selectedOptionId: b.selectedOptionId },
          correctUnits: correct ? 1 : 0,
          totalUnits: 1,
          awardedScore: scored.score,
          feedback,
          submittedAt: new Date(res.locals.receivedAt),
        },
      });
      await tx.gameSession.update({
        where: { id: s.id },
        data: {
          totalScore: feedback.totalScore,
          streak: scored.streak,
          correctUnits: s.correctUnits + (correct ? 1 : 0),
        },
      });
      return feedback;
    });
    res.json(feedback);
  });
  app.post('/api/v1/game-sessions/:id/finish', async (req, res) => {
    z.object({}).strict().parse(req.body);
    const result = await db.$transaction(async (tx) => {
      const s = await locked(tx, req.params.id as string, res.locals.user.id);
      if (s.status === 'COMPLETED') return resultDto(s);
      if (s.status !== 'ACTIVE' || s.items.some((i) => !i.submission))
        throw new ApiError(409, 'SESSION_INCOMPLETE');
      const rules = rulesSchema.parse(s.rulesSnapshot);
      const accuracy = (100 * s.correctUnits) / s.totalUnits;
      const stars = starsFor(accuracy, rules);
      const finished = await tx.gameSession.update({
        where: { id: s.id },
        data: { status: 'COMPLETED', finishedAt: new Date(), accuracy, earnedStars: stars },
      });
      // Serialize concurrent finishes from different sessions belonging to the same learner.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${s.userId}::uuid FOR UPDATE`;
      const key = { userId: s.userId, levelId: s.levelId };
      const prior = await tx.userLevelProgress.findUnique({ where: { userId_levelId: key } });
      await tx.userLevelProgress.upsert({
        where: { userId_levelId: key },
        create: {
          ...key,
          bestStars: stars,
          isUnlocked: true,
          lastCompletedAt: finished.finishedAt,
        },
        update: {
          bestStars: Math.max(stars, prior?.bestStars || 0),
          lastCompletedAt: finished.finishedAt,
        },
      });
      const modeKey = { ...key, mode: s.mode };
      const best = await tx.userModeBest.findUnique({ where: { userId_levelId_mode: modeKey } });
      await tx.userModeBest.upsert({
        where: { userId_levelId_mode: modeKey },
        create: { ...modeKey, bestScore: s.totalScore },
        update: { bestScore: Math.max(s.totalScore, best?.bestScore || 0) },
      });
      if (accuracy >= rules.pass) {
        const level = await tx.level.findUniqueOrThrow({ where: { id: s.levelId } });
        const path = await publishedPath(tx, s.userId, level.topicId);
        const index = path.findIndex((l) => l.id === level.id);
        const next = index < 0 ? undefined : path[index + 1];
        if (next)
          await tx.userLevelProgress.upsert({
            where: { userId_levelId: { userId: s.userId, levelId: next.id } },
            create: { userId: s.userId, levelId: next.id, isUnlocked: true },
            update: { isUnlocked: true },
          });
      }
      return resultDto(finished);
    });
    res.json(result);
  });
  app.get('/api/v1/history', async (_req, res) => {
    const sessions = await db.gameSession.findMany({
      where: { userId: res.locals.user.id, status: 'COMPLETED' },
      orderBy: { finishedAt: 'desc' },
      take: 50,
    });
    res.json({ results: sessions.map(resultDto) });
  });
  app.use('/api', (_req, _res, next) => next(new ApiError(404, 'NOT_FOUND')));
  app.use('/game', express.static(config.webRoot));
  app.get(
    [
      '/practice',
      '/practice/index.html',
      '/practice/knowledge-defense',
      '/practice/knowledge-defense/index.html',
      '/practice/monster-brawl',
      '/practice/monster-brawl/index.html',
    ],
    (req, res) => res.redirect(studentEntry(req.query)),
  );
  app.use('/practice/knowledge-defense', express.static(config.defenseRoot));
  app.use('/practice/monster-brawl', express.static(config.brawlRoot));
  app.use('/practice', express.static(config.practiceRoot));
  app.use('/cms', express.static(config.cmsRoot));
  app.get('/', (_req, res) => res.redirect('/game/?student=entry'));
  app.use(
    (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      if (err instanceof ApiError)
        return res
          .status(err.status)
          .json({ error: { code: err.code, ...(err.details ? { details: err.details } : {}) } });
      if ((err as { type?: string })?.type === 'entity.too.large')
        return res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE' } });
      if (err instanceof z.ZodError || err instanceof SyntaxError)
        return res.status(400).json({ error: { code: 'INVALID_REQUEST' } });
      console.error(
        'API request failed',
        err instanceof Prisma.PrismaClientKnownRequestError ? err.code : 'INTERNAL',
      );
      res.status(500).json({ error: { code: 'INTERNAL_ERROR' } });
    },
  );
  return {
    app,
    close: async () => {
      store.close();
      await pool.end();
    },
  };
}
