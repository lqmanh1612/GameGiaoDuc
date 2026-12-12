import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import { Prisma, type PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { ApiError } from './errors.js';
import { rateLimit } from './registration.js';

const id = z.string().uuid();
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(randomBytes(10), (byte) => alphabet[byte & 31]).join('');
const codeHash = (code: string) => createHash('sha256').update(code).digest('hex');
const classSummary = { id: true, name: true, isActive: true } as const;
const activeClass = { isActive: true, owner: { isActive: true, role: 'TEACHER' } } as const;
type Principal = { id: string; role: string };

export function visibleTopic(user: Principal, classroomId?: string): Prisma.TopicWhereInput {
  if (!classroomId) return { status: 'PUBLISHED', distribution: 'CURRICULUM' };
  if (user.role !== 'STUDENT') throw new ApiError(403, 'STUDENT_REQUIRED');
  return {
    status: 'PUBLISHED',
    distribution: 'CLASSROOM',
    classTopics: {
      some: {
        classroomId,
        classroom: {
          ...activeClass,
          enrollments: { some: { studentUserId: user.id, isActive: true } },
        },
      },
    },
  };
}

export async function lockClass(tx: Prisma.TransactionClient, classroomId: string) {
  await tx.$queryRaw`SELECT id FROM "Classroom" WHERE id = ${classroomId}::uuid FOR UPDATE`;
}

async function managedClass(tx: Prisma.TransactionClient, classroomId: string, actor: Principal) {
  if (actor.role !== 'TEACHER' && actor.role !== 'ADMIN')
    throw new ApiError(403, 'CLASSROOM_FORBIDDEN');
  const classroom = await tx.classroom.findFirst({
    where: { id: classroomId, ...(actor.role === 'ADMIN' ? {} : { ownerUserId: actor.id }) },
  });
  if (!classroom) throw new ApiError(404, 'CLASSROOM_NOT_FOUND');
  return classroom;
}

async function issueCode<T>(write: (hash: string) => Promise<T>) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const joinCode = newCode();
    try {
      return { classroom: await write(codeHash(joinCode)), joinCode };
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002')
        throw error;
    }
  }
  throw new ApiError(409, 'CLASS_CODE_COLLISION');
}

export function classroomRouter(db: PrismaClient) {
  const router = Router();
  const limitIp = rateLimit(60, 10 * 60_000, 'CLASS_JOIN_RATE_LIMIT');
  const limitUser = rateLimit(12, 10 * 60_000, 'CLASS_JOIN_RATE_LIMIT');
  router.get('/', async (_req, res) => {
    const user = res.locals.user as Principal;
    const where =
      user.role === 'STUDENT'
        ? { ...activeClass, enrollments: { some: { studentUserId: user.id, isActive: true } } }
        : user.role === 'TEACHER'
          ? { ownerUserId: user.id }
          : {};
    if (!['STUDENT', 'TEACHER', 'ADMIN'].includes(user.role))
      throw new ApiError(403, 'CLASSROOM_FORBIDDEN');
    res.json({
      classrooms: await db.classroom.findMany({
        where,
        select: classSummary,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
      }),
    });
  });

  router.post('/', async (req, res) => {
    const user = res.locals.user as Principal;
    if (user.role !== 'TEACHER') throw new ApiError(403, 'TEACHER_REQUIRED');
    const { name } = z
      .object({ name: z.string().trim().min(1).max(120) })
      .strict()
      .parse(req.body);
    const result = await issueCode((joinCodeHash) =>
      db.classroom.create({
        data: { name, joinCodeHash, ownerUserId: user.id },
        select: classSummary,
      }),
    );
    res.status(201).json(result);
  });

  router.post('/join', async (req, res) => {
    const user = res.locals.user as Principal;
    if (user.role !== 'STUDENT') throw new ApiError(403, 'STUDENT_REQUIRED');
    limitIp(req.ip ?? 'unknown');
    limitUser(user.id);
    const { code } = z
      .object({
        code: z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-HJ-NP-Z2-9]{10}$/),
      })
      .strict()
      .parse(req.body);
    const joinCodeHash = codeHash(code);
    const classroom = await db.$transaction(async (tx) => {
      const found = await tx.classroom.findUnique({
        where: { joinCodeHash },
        select: { id: true },
      });
      if (!found) throw new ApiError(404, 'CLASS_CODE_INVALID');
      await lockClass(tx, found.id);
      const current = await tx.classroom.findFirst({
        where: { id: found.id, joinCodeHash, ...activeClass },
        select: classSummary,
      });
      if (!current) throw new ApiError(404, 'CLASS_CODE_INVALID');
      const key = { classroomId: current.id, studentUserId: user.id };
      const enrollment = await tx.classEnrollment.upsert({
        where: { classroomId_studentUserId: key },
        update: {},
        create: key,
      });
      if (!enrollment.isActive) throw new ApiError(403, 'CLASS_MEMBERSHIP_REMOVED');
      return current;
    });
    res.json({ classroom });
  });

  router.get('/:id', async (req, res) => {
    const classroomId = id.parse(req.params.id);
    const classroom = await managedClass(db, classroomId, res.locals.user);
    const scoped = { classroomId, status: 'COMPLETED' };
    const [enrollments, topics, summary, distinctLearners, quizSets] = await Promise.all([
      db.classEnrollment.findMany({
        where: { classroomId, isActive: true, student: { isActive: true, role: 'STUDENT' } },
        orderBy: [{ joinedAt: 'asc' }, { studentUserId: 'asc' }],
        select: { joinedAt: true, student: { select: { id: true, displayName: true } } },
      }),
      db.classTopic.findMany({
        where: { classroomId },
        select: { topic: { select: { id: true, title: true, status: true } } },
      }),
      db.gameSession.aggregate({ where: scoped, _count: { _all: true }, _avg: { accuracy: true } }),
      db.gameSession.groupBy({ by: ['userId'], where: scoped }),
      db.quizSet.findMany({
        where: {
          status: 'PUBLISHED',
          topic: { status: 'PUBLISHED', classTopics: { some: { classroomId } } },
        },
        orderBy: [{ title: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          title: true,
          publishedRevision: { select: { _count: { select: { items: true } } } },
        },
      }),
    ]);
    res.json({
      classroom: {
        id: classroom.id,
        name: classroom.name,
        ownerUserId: classroom.ownerUserId,
        isActive: classroom.isActive,
        hasJoinCode: !!classroom.joinCodeHash,
      },
      memberCount: enrollments.length,
      enrollments,
      topics: topics.map((link) => link.topic),
      quizSets: quizSets.map((set) => ({
        id: set.id,
        title: set.title,
        questionCount: set.publishedRevision?._count.items ?? 0,
      })),
      report: {
        completedAttempts: summary._count._all,
        learnersWithCompletedAttempts: distinctLearners.length,
        averageAccuracy: summary._avg.accuracy,
      },
    });
  });

  router.post('/:id/code', async (req, res) => {
    const classroomId = id.parse(req.params.id);
    const { enabled } = z.object({ enabled: z.boolean() }).strict().parse(req.body);
    const update = (joinCodeHash: string | null) =>
      db.$transaction(async (tx) => {
        await lockClass(tx, classroomId);
        const classroom = await managedClass(tx, classroomId, res.locals.user);
        if (enabled && !classroom.isActive) throw new ApiError(409, 'CLASSROOM_CLOSED');
        if (enabled && classroom.joinCodeHash === joinCodeHash)
          throw new ApiError(409, 'CLASS_CODE_COLLISION');
        return tx.classroom.update({
          where: { id: classroomId },
          data: { joinCodeHash },
          select: classSummary,
        });
      });
    res.json(enabled ? await issueCode(update) : { classroom: await update(null) });
  });

  router.post('/:id/close', async (req, res) => {
    const classroomId = id.parse(req.params.id);
    z.object({}).strict().parse(req.body);
    const classroom = await db.$transaction(async (tx) => {
      await lockClass(tx, classroomId);
      await managedClass(tx, classroomId, res.locals.user);
      return tx.classroom.update({
        where: { id: classroomId },
        data: { isActive: false, joinCodeHash: null },
        select: classSummary,
      });
    });
    res.json({ classroom });
  });

  router.post('/:id/topics', async (req, res) => {
    const classroomId = id.parse(req.params.id);
    const { topicId, enabled } = z
      .object({ topicId: id, enabled: z.boolean() })
      .strict()
      .parse(req.body);
    await db.$transaction(async (tx) => {
      await lockClass(tx, classroomId);
      const classroom = await managedClass(tx, classroomId, res.locals.user);
      const topic = await tx.topic.findFirst({
        where: { id: topicId, ownerUserId: classroom.ownerUserId, distribution: 'CLASSROOM' },
      });
      if (!topic) throw new ApiError(404, 'TOPIC_NOT_FOUND');
      const pair = { classroomId, topicId };
      if (!enabled) {
        await tx.classTopic.deleteMany({ where: pair });
        return;
      }
      if (!classroom.isActive || topic.status !== 'PUBLISHED')
        throw new ApiError(409, 'CLASS_TOPIC_UNAVAILABLE');
      await tx.classTopic.upsert({
        where: { classroomId_topicId: pair },
        update: {},
        create: pair,
      });
    });
    res.json({ ok: true });
  });

  router.post('/:id/members/:studentId/remove', async (req, res) => {
    const classroomId = id.parse(req.params.id);
    const studentUserId = id.parse(req.params.studentId);
    z.object({}).strict().parse(req.body);
    await db.$transaction(async (tx) => {
      await lockClass(tx, classroomId);
      await managedClass(tx, classroomId, res.locals.user);
      await tx.classEnrollment.updateMany({
        where: { classroomId, studentUserId },
        data: { isActive: false },
      });
    });
    res.json({ ok: true });
  });
  return router;
}
