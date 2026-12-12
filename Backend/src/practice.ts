import { practiceInsights } from './practice-insights.js';
import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import type { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { visibleTopic } from './classrooms.js';
import { questionProblems } from './content.js';
import { ApiError } from './errors.js';
import {
  repeatPracticeQuestions,
  shufflePracticeQuestions as shuffle,
} from './practice-questions.js';
import { boardSnapshot, canonicalPairs, type Board, type Card, type Pair } from './matching.js';

export const practiceModes = {
  CLASSIC_QUIZ: { type: 'MULTIPLE_CHOICE', count: 10, repeat: false },
  TRUE_FALSE: { type: 'TRUE_FALSE', count: 10, repeat: false },
  MATCHING_PAIRS: { type: 'MATCHING', count: 5, repeat: false },
  KNOWLEDGE_DEFENSE: { type: 'MULTIPLE_CHOICE', count: 9, repeat: true },
  MONSTER_BRAWL: { type: 'MULTIPLE_CHOICE', count: 3, repeat: true },
} as const;

const uuid = z.string().uuid();
const mode = z.enum(Object.keys(practiceModes) as Array<keyof typeof practiceModes>);
const start = z
  .object({ classroomId: uuid, quizSetId: uuid, mode, requestId: uuid.optional() })
  .strict();
const pair = z.object({ leftId: uuid, rightId: uuid }).strict();
const submission = z
  .object({
    index: z.number().int().nonnegative(),
    optionId: z.string().min(1).max(80).optional(),
    pairs: z.array(pair).min(1).max(6).optional(),
  })
  .strict();
const json = (value: unknown) => value as Prisma.InputJsonValue;
type OptionItem = { text: string; options: Card[]; explanation: string; optionId: string };
type MatchItem = Board & { pairs: Pair[] };
type Item = OptionItem | MatchItem;
type Feedback = {
  correct: boolean;
  correctCount: number;
  total: number;
  explanation: string;
  correctOptionId?: string;
  correctPairs?: Pair[];
};

const visibleSet = (
  user: { id: string; role: string },
  classroomId: string,
): Prisma.QuizSetWhereInput => ({
  status: 'PUBLISHED',
  publishedRevisionId: { not: null },
  topic: visibleTopic(user, classroomId),
  owner: { role: 'TEACHER', isActive: true },
});

function present(item: Item) {
  const publicCards = (cards: Card[]) => cards.map(({ id, text }) => ({ id, text }));
  return 'options' in item
    ? { text: item.text, options: publicCards(item.options) }
    : { text: item.text, left: publicCards(item.left), right: publicCards(item.right) };
}

function grade(
  item: Item,
  answer: z.infer<typeof submission>,
): { key: string; feedback: Feedback } {
  if ('options' in item) {
    if (answer.pairs || !item.options.some((option) => option.id === answer.optionId))
      throw new ApiError(400, 'INVALID_REQUEST');
    const correct = item.optionId === answer.optionId;
    return {
      key: answer.optionId!,
      feedback: {
        correct,
        correctCount: Number(correct),
        total: 1,
        explanation: item.explanation,
        correctOptionId: item.optionId,
      },
    };
  }
  if (!answer.pairs || answer.optionId) throw new ApiError(400, 'INVALID_REQUEST');
  const pairs = canonicalPairs(answer.pairs, item);
  if (pairs.length !== item.left.length) throw new ApiError(400, 'INVALID_PAIRS');
  const correctCount = pairs.filter((pair) =>
    item.pairs.some(
      (expected) => expected.leftId === pair.leftId && expected.rightId === pair.rightId,
    ),
  ).length;
  return {
    key: JSON.stringify(pairs),
    feedback: {
      correct: correctCount === item.left.length,
      correctCount,
      total: item.left.length,
      explanation: item.explanation,
      correctPairs: item.pairs,
    },
  };
}

const pageQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(4900).default(0),
});
const reportQuery = pageQuery
  .extend({
    classroomId: uuid.optional(),
    quizSetId: uuid.optional(),
    studentUserId: uuid.optional(),
    mode: mode.optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
  })
  .strict();
function effectiveStatus(run: { status: string; expiresAt: Date }) {
  return run.status === 'ACTIVE' && run.expiresAt.getTime() <= Date.now() ? 'EXPIRED' : run.status;
}
function summary(run: any) {
  const answered = run.items.filter((item: any) => item.answer),
    correct = answered.reduce((sum: number, item: any) => sum + item.answer.correctUnits, 0),
    total = answered.reduce((sum: number, item: any) => sum + item.answer.totalUnits, 0);
  return {
    id: run.id,
    classroomId: run.classroomId,
    classroomName: run.classroom?.name,
    quizSetId: run.quizSetId,
    revisionId: run.quizSetRevisionId,
    title: run.title,
    studentUserId: run.studentUserId,
    studentName: run.student?.displayName,
    mode: run.mode,
    status: effectiveStatus(run),
    answeredPrompts: answered.length,
    totalPrompts: run.items.length,
    correctUnits: correct,
    totalUnits: total,
    accuracy: total ? (100 * correct) / total : null,
    createdAt: run.createdAt,
    lastActivityAt: run.lastActivityAt,
    finishedAt: run.finishedAt,
    clientOutcome: run.clientOutcome,
    outcomeVerified: false,
  };
}

export function practiceRouter(db: PrismaClient) {
  const router = Router();
  const lifetime = 60 * 60_000;
  const query = z.object({ classroomId: uuid }).strict();

  router.get('/quiz-sets', async (req, res) => {
    const { classroomId } = query.parse(req.query);
    const sets = await db.quizSet.findMany({
      where: visibleSet(res.locals.user, classroomId),
      orderBy: [{ title: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        title: true,
        topic: { select: { id: true, title: true } },
        owner: { select: { displayName: true } },
        publishedRevision: {
          select: {
            items: {
              where: { questionRevision: { question: { status: 'PUBLISHED' } } },
              select: { questionRevision: { select: { question: { select: { type: true } } } } },
            },
          },
        },
      },
    });
    const quizSets = sets.map(({ id, title, topic, owner, publishedRevision }) => {
      const counts = { MULTIPLE_CHOICE: 0, TRUE_FALSE: 0, MATCHING: 0 };
      for (const item of publishedRevision?.items ?? []) {
        const type = item.questionRevision.question.type;
        if (type === 'MULTIPLE_CHOICE' || type === 'TRUE_FALSE' || type === 'MATCHING')
          counts[type]++;
      }
      return { id, title, topic, teacher: owner.displayName, counts };
    });
    res.json({ quizSets, modes: practiceModes });
  });

  router.post('/runs', async (req, res) => {
    const setup = start.parse(req.body);
    const user = res.locals.user as { id: string; role: string };
    if (user.role !== 'STUDENT') throw new ApiError(403, 'STUDENT_REQUIRED');
    if (setup.requestId) {
      const existing = await db.practiceRun.findUnique({
        where: { studentUserId_requestId: { studentUserId: user.id, requestId: setup.requestId } },
      });
      if (existing) {
        if (
          existing.classroomId !== setup.classroomId ||
          existing.quizSetId !== setup.quizSetId ||
          existing.mode !== setup.mode
        )
          throw new ApiError(409, 'PRACTICE_REQUEST_CONFLICT');
        if (
          !(await db.quizSet.findFirst({
            where: { ...visibleSet(user, existing.classroomId), id: existing.quizSetId },
            select: { id: true },
          }))
        )
          throw new ApiError(403, 'PRACTICE_ACCESS_REVOKED');
        res.json({ id: existing.id });
        return;
      }
    }
    const rules = practiceModes[setup.mode];
    const set = await db.quizSet.findFirst({
      where: { ...visibleSet(user, setup.classroomId), id: setup.quizSetId },
      select: {
        ownerUserId: true,
        title: true,
        publishedRevision: {
          select: {
            id: true,
            items: {
              where: { questionRevision: { question: { type: rules.type, status: 'PUBLISHED' } } },
              orderBy: { sortOrder: 'asc' },
              select: {
                questionRevision: { select: { id: true, content: true, answerKey: true } },
              },
            },
          },
        },
      },
    });
    if (!set?.publishedRevision) throw new ApiError(404, 'QUIZ_SET_NOT_FOUND');
    const source = set.publishedRevision.items;
    const chosen = rules.repeat
      ? repeatPracticeQuestions(source, rules.count)
      : shuffle(source).slice(0, rules.count);
    if (chosen.length !== rules.count) throw new ApiError(422, 'PRACTICE_NOT_ENOUGH_QUESTIONS');
    const items = chosen.map(({ questionRevision: { content, answerKey } }): Item => {
      if (questionProblems(content, answerKey, rules.type).length)
        throw new ApiError(422, 'CONTENT_INVALID');
      if (rules.type === 'MATCHING') {
        const board = boardSnapshot(
          content as unknown as Board,
          answerKey as unknown as { pairs: Pair[] },
        );
        return { ...board.presentation, pairs: board.answerKey.pairs };
      }
      const question = content as unknown as Omit<OptionItem, 'optionId'>;
      const optionId = (answerKey as { optionId: string }).optionId;
      return {
        ...question,
        options: rules.type === 'TRUE_FALSE' ? question.options : shuffle(question.options),
        optionId,
      };
    });

    if (user.role !== 'STUDENT') throw new ApiError(403, 'STUDENT_REQUIRED');
    const requestId = setup.requestId || randomUUID();
    const created = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id=${user.id}::uuid FOR UPDATE`;
      const existing = await tx.practiceRun.findUnique({
        where: { studentUserId_requestId: { studentUserId: user.id, requestId } },
      });
      if (existing) {
        if (
          existing.classroomId !== setup.classroomId ||
          existing.quizSetId !== setup.quizSetId ||
          existing.mode !== setup.mode
        )
          throw new ApiError(409, 'PRACTICE_REQUEST_CONFLICT');
        return existing;
      }
      const now = new Date();
      await tx.practiceRun.updateMany({
        where: { studentUserId: user.id, status: 'ACTIVE', expiresAt: { lte: now } },
        data: { status: 'EXPIRED', lastActivityAt: now },
      });
      await tx.practiceRun.updateMany({
        where: { studentUserId: user.id, status: 'ACTIVE' },
        data: { status: 'ABANDONED', lastActivityAt: now },
      });
      return tx.practiceRun.create({
        data: {
          studentUserId: user.id,
          contentOwnerUserId: set.ownerUserId,
          classroomId: setup.classroomId,
          quizSetId: setup.quizSetId,
          quizSetRevisionId: set.publishedRevision!.id,
          requestId,
          mode: setup.mode,
          title: set.title,
          expiresAt: new Date(now.getTime() + lifetime),
          items: {
            create: items.map((item, index) => ({
              index,
              questionRevisionId: chosen[index].questionRevision.id,
              presentation: json(present(item)),
              answerKey: json(
                'options' in item ? { optionId: item.optionId } : { pairs: item.pairs },
              ),
              explanation: item.explanation,
            })),
          },
        },
      });
    });
    res.json({ id: created.id });
  });

  async function runFor(
    tx: Prisma.TransactionClient,
    id: unknown,
    user: { id: string; role: string },
    lock = false,
  ) {
    if (user.role !== 'STUDENT') throw new ApiError(403, 'STUDENT_REQUIRED');
    const key = uuid.parse(id);
    if (lock)
      await tx.$queryRaw`SELECT id FROM "PracticeRun" WHERE id=${key}::uuid AND "studentUserId"=${user.id}::uuid FOR UPDATE`;
    const run = await tx.practiceRun.findFirst({
      where: { id: key, studentUserId: user.id },
      include: { items: { orderBy: { index: 'asc' }, include: { answer: true } } },
    });
    if (!run) throw new ApiError(404, 'PRACTICE_RUN_NOT_FOUND');
    return run;
  }
  async function playable(
    tx: Prisma.TransactionClient,
    run: { quizSetId: string; classroomId: string },
    user: { id: string; role: string },
  ) {
    if (
      !(await tx.quizSet.findFirst({
        where: { ...visibleSet(user, run.classroomId), id: run.quizSetId },
        select: { id: true },
      }))
    )
      throw new ApiError(403, 'PRACTICE_ACCESS_REVOKED');
  }
  router.get('/runs/:id', async (req, res) => {
    const run = await db.$transaction(async (tx) => {
      const run = await runFor(tx, req.params.id, res.locals.user);
      await playable(tx, run, res.locals.user);
      return run;
    });
    res.json({
      classroomId: run.classroomId,
      quizSetId: run.quizSetId,
      mode: run.mode,
      title: run.title,
      revisionId: run.quizSetRevisionId,
      status: effectiveStatus(run),
      questions: run.items.map((item) => item.presentation),
      feedback: run.items.filter((item) => item.answer).map((item) => item.answer!.feedback),
    });
  });
  router.post('/runs/:id/answers', async (req, res) => {
    const answer = submission.parse(req.body);
    const feedback = await db.$transaction(async (tx) => {
      const run = await runFor(tx, req.params.id, res.locals.user, true);
      await playable(tx, run, res.locals.user);
      const stored = run.items[answer.index];
      if (!stored || answer.index > run.items.filter((item) => item.answer).length)
        throw new ApiError(409, 'PRACTICE_SEQUENCE');
      const item = {
        ...(stored.presentation as object),
        ...(stored.answerKey as object),
        explanation: stored.explanation,
      } as Item;
      const graded = grade(item, answer);
      if (stored.answer) {
        if (stored.answer.canonicalAnswer !== graded.key)
          throw new ApiError(409, 'PRACTICE_ALREADY_ANSWERED');
        return stored.answer.feedback;
      }
      if (effectiveStatus(run) !== 'ACTIVE') throw new ApiError(409, 'PRACTICE_NOT_ACTIVE');
      await tx.practiceAnswer.create({
        data: {
          itemId: stored.id,
          canonicalAnswer: graded.key,
          correctUnits: graded.feedback.correctCount,
          totalUnits: graded.feedback.total,
          feedback: json(graded.feedback),
        },
      });
      const complete = answer.index === run.items.length - 1;
      await tx.practiceRun.update({
        where: { id: run.id },
        data: {
          lastActivityAt: new Date(),
          ...(complete ? { status: 'ANSWERED', finishedAt: new Date() } : {}),
        },
      });
      return graded.feedback;
    });
    res.json(feedback);
  });
  router.post('/runs/:id/finish', async (req, res) => {
    const body = z
      .object({ outcome: z.enum(['WON', 'LOST', 'STOPPED']).optional() })
      .strict()
      .parse(req.body);
    const run = await db.$transaction(async (tx) => {
      const run = await runFor(tx, req.params.id, res.locals.user, true);
      await playable(tx, run, res.locals.user);
      if (body.outcome && run.clientOutcome && run.clientOutcome !== body.outcome)
        throw new ApiError(409, 'PRACTICE_FINISH_CONFLICT');
      if (run.clientOutcome) return run;
      return tx.practiceRun.update({
        where: { id: run.id },
        data: {
          ...(body.outcome ? { clientOutcome: body.outcome } : {}),
          ...(effectiveStatus(run) === 'ACTIVE' && body.outcome === 'STOPPED'
            ? { status: 'ABANDONED' }
            : {}),
          lastActivityAt: new Date(),
        },
      });
    });
    res.json({
      id: run.id,
      status: effectiveStatus(run),
      clientOutcome: run.clientOutcome,
      outcomeVerified: false,
    });
  });
  router.get('/history', async (req, res) => {
    if (res.locals.user.role !== 'STUDENT') throw new ApiError(403, 'STUDENT_REQUIRED');
    const query = pageQuery.parse(req.query);
    const where = { studentUserId: res.locals.user.id };
    const [runs, total] = await Promise.all([
      db.practiceRun.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: query.offset,
        take: query.limit,
        include: {
          items: { orderBy: { index: 'asc' }, include: { answer: true } },
          classroom: { select: { name: true } },
          student: { select: { displayName: true } },
        },
      }),
      db.practiceRun.count({ where }),
    ]);
    res.json({ runs: runs.map(summary), total, limit: query.limit, offset: query.offset });
  });
  router.get('/reports', async (req, res) => {
    const user = res.locals.user;
    if (!['TEACHER', 'ADMIN'].includes(user.role)) throw new ApiError(403, 'REPORTS_FORBIDDEN');
    const query = reportQuery.parse(req.query);
    const where: Prisma.PracticeRunWhereInput = {
      ...(user.role === 'ADMIN'
        ? {}
        : {
            contentOwnerUserId: user.id,
            quizSet: { ownerUserId: user.id },
            classroom: { ownerUserId: user.id },
          }),
      ...(query.classroomId ? { classroomId: query.classroomId } : {}),
      ...(query.quizSetId ? { quizSetId: query.quizSetId } : {}),
      ...(query.studentUserId ? { studentUserId: query.studentUserId } : {}),
      ...(query.mode ? { mode: query.mode } : {}),
      createdAt: {
        gte: query.from || new Date(Date.now() - 30 * 86400000),
        ...(query.to ? { lte: query.to } : {}),
      },
    };
    const [runs, total] = await Promise.all([
      db.practiceRun.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 5000,
        include: {
          items: { orderBy: { index: 'asc' }, include: { answer: true } },
          classroom: { select: { name: true } },
          student: { select: { displayName: true } },
        },
      }),
      db.practiceRun.count({ where }),
    ]);
    const rows = runs.map(summary),
      finished = rows.filter((row) => row.status === 'ANSWERED');
    const correct = finished.reduce((sum, row) => sum + row.correctUnits, 0),
      units = finished.reduce((sum, row) => sum + row.totalUnits, 0);
    res.json({
      runs: rows.slice(query.offset, query.offset + query.limit),
      total,
      limit: query.limit,
      offset: query.offset,
      summary: {
        observedRuns: rows.length,
        completedAnswerRuns: finished.length,
        distinctLearners: new Set(rows.map((row) => row.studentUserId)).size,
        correctUnits: correct,
        totalUnits: units,
        accuracy: units ? (100 * correct) / units : null,
      },
      insights: practiceInsights(runs),
      summaryLimit: 5000,
      truncated: total > 5000,
      scope: user.role === 'ADMIN' ? 'SYSTEM' : 'OWN_SETS_AND_CLASSES',
      observedAt: new Date().toISOString(),
    });
  });

  return router;
}
