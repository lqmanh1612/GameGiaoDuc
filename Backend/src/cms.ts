import { Router } from 'express';
import { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { createHash } from 'node:crypto';
import { ApiError } from './errors.js';
import { pathDraftRouter } from './path-drafts.js';
import { parseQuestion } from './cms-question.js';
import { mySetsRouter } from './my-sets.js';
import { sliceRules, rulesForMode } from './rules.js';
import { questionProblems, supportedModes, supportedTypes, typeForMode } from './content.js';
export const classicRules = { ...sliceRules, count: 10 };
const id = z.string().uuid(),
  title = z.string().trim().min(1).max(160),
  order = z.number().int().min(1).max(10000),
  version = z.number().int().positive();
const levelFields = {
  gameMode: z.enum(supportedModes).default('CLASSIC_QUIZ'),
  title,
  description: z.string().max(2000),
  unitId: id,
  sortOrder: order,
  quizSetRevisionId: id.nullable(),
};
const json = (v: unknown) => v as Prisma.InputJsonValue;

type Tx = Prisma.TransactionClient;
// Actor is derived from the authenticated database user, never a request field.
type Actor = { id: string; role: string };
function own(owner: string, user: Actor) {
  if (user.role !== 'ADMIN' && owner !== user.id) throw new ApiError(403, 'CONTENT_FORBIDDEN');
}
async function topic(tx: Tx, key: string, user: Actor) {
  const t = await tx.topic.findUnique({ where: { id: id.parse(key) } });
  if (!t) throw new ApiError(404, 'TOPIC_NOT_FOUND');
  own(t.ownerUserId, user);
  return t;
}
async function unit(tx: Tx, key: string, user: Actor) {
  const u = await tx.unit.findUnique({ where: { id: id.parse(key) }, include: { topic: true } });
  if (!u) throw new ApiError(404, 'UNIT_NOT_FOUND');
  own(u.topic.ownerUserId, user);
  return u;
}
async function question(tx: Tx, key: string, user: Actor) {
  const q = await tx.question.findUnique({
    where: { id: id.parse(key) },
    include: { draft: true },
  });
  if (!q) throw new ApiError(404, 'QUESTION_NOT_FOUND');
  own(q.ownerUserId, user);
  return q;
}
async function set(tx: Tx, key: string, user: Actor) {
  const s = await tx.quizSet.findUnique({
    where: { id: id.parse(key) },
    include: {
      items: { orderBy: { sortOrder: 'asc' } },
      publishedRevision: { include: { items: { orderBy: { sortOrder: 'asc' } } } },
    },
  });
  if (!s) throw new ApiError(404, 'QUIZ_SET_NOT_FOUND');
  own(s.ownerUserId, user);
  await topic(tx, s.topicId, user);
  return s;
}
async function level(tx: Tx, key: string, user: Actor) {
  const l = await tx.level.findUnique({
    where: { id: id.parse(key) },
    include: { topic: true, draft: true },
  });
  if (!l) throw new ApiError(404, 'LEVEL_NOT_FOUND');
  own(l.topic.ownerUserId, user);
  return l;
}
async function lock(tx: Tx, kind: 'Question' | 'QuizSet' | 'Level', key: string) {
  id.parse(key);
  if (kind === 'Question')
    await tx.$queryRaw`SELECT id FROM "Question" WHERE id=${key}::uuid FOR UPDATE`;
  else if (kind === 'QuizSet')
    await tx.$queryRaw`SELECT id FROM "QuizSet" WHERE id=${key}::uuid FOR UPDATE`;
  else await tx.$queryRaw`SELECT id FROM "Level" WHERE id=${key}::uuid FOR UPDATE`;
}
function match(actual: number, expected: number) {
  if (actual !== expected) throw new ApiError(409, 'DRAFT_VERSION_CONFLICT');
}
function draftHash(s: { title: string; items: { questionId: string }[] }) {
  return createHash('sha256')
    .update(JSON.stringify({ title: s.title, ids: s.items.map((i) => i.questionId) }))
    .digest('hex');
}
async function members(tx: Tx, ids: string[], user: Actor) {
  if (new Set(ids).size !== ids.length)
    throw new ApiError(422, 'CONTENT_INVALID', ['Danh sách câu hỏi bị trùng.']);
  const found = await tx.question.findMany({ where: { id: { in: ids } } });
  if (
    found.length !== ids.length ||
    found.some((q) => user.role !== 'ADMIN' && q.ownerUserId !== user.id)
  )
    throw new ApiError(403, 'CONTENT_FORBIDDEN');
  return found;
}
async function preview(tx: Tx, key: string, user: Actor) {
  const l = await level(tx, key, user);
  const d = l.draft;
  if (!d) throw new ApiError(409, 'OPEN_DRAFT_FIRST');
  const problems: string[] = [];
  const u = await unit(tx, d.unitId, user);
  if (u.topicId !== l.topicId) problems.push('Unit phải thuộc cùng chủ đề.');
  if (u.status !== 'PUBLISHED' || u.topic.status !== 'PUBLISHED')
    problems.push('Xuất bản chủ đề và chương trước.');
  const r = d.quizSetRevisionId
    ? await tx.quizSetRevision.findUnique({
        where: { id: d.quizSetRevisionId },
        include: {
          quizSet: true,
          items: {
            orderBy: { sortOrder: 'asc' },
            include: { questionRevision: { include: { question: true } } },
          },
        },
      })
    : null;
  const requiredRules = rulesForMode(d.gameMode),
    requiredCount = requiredRules.count;
  const type = typeForMode(d.gameMode);
  if (!type) problems.push('Mode chưa được hỗ trợ.');
  const eligible = r?.items.filter((i) => i.questionRevision.question.type === type) || [];
  if (!r) problems.push('Chọn phiên bản Quiz Set đã xuất bản.');
  else {
    own(r.quizSet.ownerUserId, user);
    if (r.quizSet.topicId !== l.topicId) problems.push('Quiz Set phải thuộc cùng chủ đề.');
    if (r.quizSet.status !== 'PUBLISHED') problems.push('Quiz Set chưa xuất bản hoặc đã archive.');
    if (eligible.length < requiredCount)
      problems.push(
        'Thiếu ' +
          (requiredCount - eligible.length) +
          ' câu hỏi đúng loại (cần ' +
          requiredCount +
          ').',
      );
    if (
      eligible.some(
        (i) =>
          questionProblems(i.questionRevision.content, i.questionRevision.answerKey, type!).length,
      )
    )
      problems.push('Quiz Set có câu hỏi không hợp lệ.');
  }
  return {
    levelId: l.id,
    quizSetId: r?.quizSetId ?? null,
    draft: d,
    problems,
    availableCount: eligible.length,
    requiredCount,
    seconds: requiredRules.seconds,
    questions: eligible.slice(0, requiredCount).map((i) => ({
      revisionId: i.questionRevision.id,
      content: i.questionRevision.content,
      answerKey: i.questionRevision.answerKey,
    })),
  };
}
export function cmsRouter(db: PrismaClient) {
  const router = Router();
  router.use((_req, res, next) => {
    if (!['TEACHER', 'ADMIN'].includes(res.locals.user.role))
      throw new ApiError(403, 'CMS_FORBIDDEN');
    next();
  });
  router.get('/content', async (_req, res) => {
    const user = res.locals.user;
    const scope = user.role === 'ADMIN' ? {} : { ownerUserId: user.id };
    const [topics, questions, sets] = await Promise.all([
      db.topic.findMany({
        where: scope,
        orderBy: { sortOrder: 'asc' },
        include: {
          draft: true,
          units: {
            orderBy: { sortOrder: 'asc' },
            include: {
              draft: true,
              levels: { orderBy: { sortOrder: 'asc' }, include: { draft: true } },
            },
          },
        },
      }),
      db.question.findMany({
        where: scope,
        include: { draft: true, revisions: { orderBy: { revisionNumber: 'desc' }, take: 1 } },
      }),
      db.quizSet.findMany({
        where: scope,
        include: {
          items: { orderBy: { sortOrder: 'asc' } },
          publishedRevision: { include: { items: true } },
        },
      }),
    ]);
    res.json({ topics, questions, quizSets: sets.map((s) => ({ ...s, draftHash: draftHash(s) })) });
  });
  router.use(mySetsRouter(db));
  router.use(pathDraftRouter(db));
  router.post('/questions', async (req, res) => {
    const b = parseQuestion(req.body);
    res.json(
      await db.question.create({
        data: {
          type: b.type,
          currentRevision: 0,
          ownerUserId: res.locals.user.id,
          draft: { create: { type: b.type, content: b.content, answerKey: b.answerKey } },
        },
        include: { draft: true },
      }),
    );
  });
  router.post('/questions/:id/open-draft', async (req, res) => {
    res.json(
      await db.$transaction(async (tx) => {
        const key = req.params.id as string;
        await lock(tx, 'Question', key);
        const q = await question(tx, key, res.locals.user);
        if (q.draft) return q.draft;
        const r = await tx.questionRevision.findUniqueOrThrow({
          where: {
            questionId_revisionNumber: { questionId: key, revisionNumber: q.currentRevision },
          },
        });
        return tx.questionDraft.create({
          data: {
            questionId: key,
            type: q.type,
            content: r.content as Prisma.InputJsonValue,
            answerKey: r.answerKey as Prisma.InputJsonValue,
          },
        });
      }),
    );
  });
  router.post('/questions/:id/draft', async (req, res) => {
    const b = parseQuestion(req.body, true);
    res.json(
      await db.$transaction(async (tx) => {
        const key = req.params.id as string;
        await lock(tx, 'Question', key);
        const q = await question(tx, key, res.locals.user);
        if (!q.draft) throw new ApiError(409, 'OPEN_DRAFT_FIRST');
        match(q.draft.version, b.version!);
        if (q.type !== b.type) throw new ApiError(409, 'QUESTION_TYPE_IMMUTABLE');
        return tx.questionDraft.update({
          where: { questionId: key },
          data: {
            content: b.content,
            answerKey: b.answerKey,
            version: { increment: 1 },
            updatedAt: new Date(),
          },
        });
      }),
    );
  });
  router.post('/questions/:id/publish', async (req, res) => {
    const b = z.object({ version }).strict().parse(req.body);
    res.json(
      await db.$transaction(async (tx) => {
        const key = req.params.id as string;
        await lock(tx, 'Question', key);
        const q = await question(tx, key, res.locals.user);
        if (!q.draft) throw new ApiError(409, 'OPEN_DRAFT_FIRST');
        match(q.draft.version, b.version);
        const problems = questionProblems(q.draft.content, q.draft.answerKey, q.type);
        if (problems.length) throw new ApiError(422, 'CONTENT_INVALID', problems);
        const r = await tx.questionRevision.create({
          data: {
            questionId: key,
            revisionNumber: q.currentRevision + 1,
            content: q.draft.content as Prisma.InputJsonValue,
            answerKey: q.draft.answerKey as Prisma.InputJsonValue,
          },
        });
        await tx.question.update({
          where: { id: key },
          data: { status: 'PUBLISHED', currentRevision: r.revisionNumber },
        });
        await tx.questionDraft.update({
          where: { questionId: key },
          data: { version: { increment: 1 }, updatedAt: new Date() },
        });
        return r;
      }),
    );
  });
  router.post('/quiz-sets', async (req, res) => {
    const b = z
      .object({ topicId: id, title, questionIds: z.array(id).max(100) })
      .strict()
      .parse(req.body);
    res.json(
      await db.$transaction(async (tx) => {
        await topic(tx, b.topicId, res.locals.user);
        await members(tx, b.questionIds, res.locals.user);
        return tx.quizSet.create({
          data: {
            topicId: b.topicId,
            title: b.title,
            ownerUserId: res.locals.user.id,
            items: {
              create: b.questionIds.map((questionId, i) => ({ questionId, sortOrder: i + 1 })),
            },
          },
        });
      }),
    );
  });
  router.post('/quiz-sets/:id/items', async (req, res) => {
    const b = z
      .object({ questionIds: z.array(id).max(100), expectedHash: z.string().length(64) })
      .strict()
      .parse(req.body);
    res.json(
      await db.$transaction(async (tx) => {
        const key = req.params.id as string;
        await lock(tx, 'QuizSet', key);
        const s = await set(tx, key, res.locals.user);
        if (draftHash(s) !== b.expectedHash) throw new ApiError(409, 'DRAFT_VERSION_CONFLICT');
        await members(tx, b.questionIds, res.locals.user);
        await tx.quizSetItem.deleteMany({ where: { quizSetId: key } });
        await tx.quizSetItem.createMany({
          data: b.questionIds.map((questionId, i) => ({
            quizSetId: key,
            questionId,
            sortOrder: i + 1,
          })),
        });
        return { saved: true };
      }),
    );
  });
  router.post('/quiz-sets/:id/publish', async (req, res) => {
    const b = z
      .object({ expectedHash: z.string().length(64) })
      .strict()
      .parse(req.body);
    res.json(
      await db.$transaction(async (tx) => {
        const key = req.params.id as string;
        await lock(tx, 'QuizSet', key);
        const s = await set(tx, key, res.locals.user);
        if (draftHash(s) !== b.expectedHash) throw new ApiError(409, 'DRAFT_VERSION_CONFLICT');
        const qs = await members(
          tx,
          s.items.map((i) => i.questionId),
          res.locals.user,
        );
        const problems: string[] = [];
        if (qs.length === 0) problems.push('Quiz Set cần ít nhất một câu hỏi đã xuất bản.');
        if (
          qs.some(
            (q) =>
              q.status !== 'PUBLISHED' ||
              !supportedTypes.includes(q.type as (typeof supportedTypes)[number]),
          )
        )
          problems.push('Mọi câu hỏi phải có loại đã hỗ trợ và đã xuất bản.');
        if (problems.length) throw new ApiError(422, 'CONTENT_INVALID', problems);
        const revisions = await Promise.all(
          s.items.map(async (i) => {
            const q = qs.find((q) => q.id === i.questionId)!;
            return tx.questionRevision.findUniqueOrThrow({
              where: {
                questionId_revisionNumber: { questionId: q.id, revisionNumber: q.currentRevision },
              },
            });
          }),
        );
        if (
          revisions.some(
            (r) =>
              questionProblems(r.content, r.answerKey, qs.find((q) => q.id === r.questionId)!.type)
                .length,
          )
        )
          throw new ApiError(422, 'CONTENT_INVALID', ['Có câu hỏi không hợp lệ.']);
        if (
          s.publishedRevision &&
          JSON.stringify(s.publishedRevision.items.map((i) => i.questionRevisionId)) ===
            JSON.stringify(revisions.map((r) => r.id))
        ) {
          await tx.quizSet.update({ where: { id: key }, data: { status: 'PUBLISHED' } });
          return s.publishedRevision;
        }
        const count = await tx.quizSetRevision.aggregate({
          where: { quizSetId: key },
          _max: { revisionNumber: true },
        });
        const revision = await tx.quizSetRevision.create({
          data: {
            quizSetId: key,
            revisionNumber: (count._max.revisionNumber || 0) + 1,
            items: {
              create: revisions.map((r, i) => ({ questionRevisionId: r.id, sortOrder: i + 1 })),
            },
          },
        });
        await tx.quizSet.update({
          where: { id: key },
          data: { status: 'PUBLISHED', publishedRevisionId: revision.id },
        });
        return revision;
      }),
    );
  });
  router.post('/quiz-sets/:id/archive', async (req, res) => {
    res.json(
      await db.$transaction(async (tx) => {
        const key = req.params.id as string;
        await lock(tx, 'QuizSet', key);
        const s = await set(tx, key, res.locals.user);
        return tx.quizSet.update({ where: { id: s.id }, data: { status: 'ARCHIVED' } });
      }),
    );
  });
  router.post('/levels', async (req, res) => {
    const b = z.object(levelFields).strict().parse(req.body);
    res.json(
      await db.$transaction(async (tx) => {
        const u = await unit(tx, b.unitId, res.locals.user);
        if (b.quizSetRevisionId) {
          const r = await tx.quizSetRevision.findUniqueOrThrow({
            where: { id: b.quizSetRevisionId },
            include: { quizSet: true },
          });
          own(r.quizSet.ownerUserId, res.locals.user);
          if (r.quizSet.topicId !== u.topicId)
            throw new ApiError(422, 'CONTENT_INVALID', ['Quiz Set phải cùng chủ đề.']);
        }
        return tx.level.create({
          data: {
            topicId: u.topicId,
            unitId: u.id,
            title: b.title,
            description: b.description,
            sortOrder: b.sortOrder,
            rules: json(rulesForMode(b.gameMode)),
            draft: { create: { ...b, rules: json(rulesForMode(b.gameMode)) } },
          },
          include: { draft: true },
        });
      }),
    );
  });
  router.post('/levels/:id/open-draft', async (req, res) => {
    res.json(
      await db.$transaction(async (tx) => {
        const key = req.params.id as string;
        await lock(tx, 'Level', key);
        const l = await level(tx, key, res.locals.user);
        if (l.draft) return l.draft;
        const r = l.publishedRevisionId
          ? await tx.levelRevision.findUniqueOrThrow({ where: { id: l.publishedRevisionId } })
          : null;
        if (r && !supportedModes.includes(r.gameMode as (typeof supportedModes)[number]))
          throw new ApiError(422, 'CONTENT_INVALID', ['Mode chưa được hỗ trợ.']);
        return tx.levelDraft.create({
          data: {
            levelId: key,
            title: l.title,
            description: l.description,
            unitId: l.unitId,
            sortOrder: l.sortOrder,
            quizSetRevisionId: r?.quizSetRevisionId || null,
            gameMode: r?.gameMode || 'CLASSIC_QUIZ',
            rules: json(rulesForMode(r?.gameMode || 'CLASSIC_QUIZ')),
          },
        });
      }),
    );
  });
  router.post('/levels/:id/draft', async (req, res) => {
    const b = z
      .object({ ...levelFields, version })
      .strict()
      .parse(req.body);
    res.json(
      await db.$transaction(async (tx) => {
        const key = req.params.id as string;
        await lock(tx, 'Level', key);
        const l = await level(tx, key, res.locals.user);
        if (!l.draft) throw new ApiError(409, 'OPEN_DRAFT_FIRST');
        match(l.draft.version, b.version);
        const u = await unit(tx, b.unitId, res.locals.user);
        if (u.topicId !== l.topicId)
          throw new ApiError(422, 'CONTENT_INVALID', ['Unit phải cùng chủ đề.']);
        if (l.publishedRevisionId && (b.unitId !== l.unitId || b.sortOrder !== l.sortOrder))
          throw new ApiError(409, 'PUBLISHED_REORDER_NOT_SUPPORTED');
        if (b.quizSetRevisionId) {
          const r = await tx.quizSetRevision.findUniqueOrThrow({
            where: { id: b.quizSetRevisionId },
            include: { quizSet: true },
          });
          own(r.quizSet.ownerUserId, res.locals.user);
          if (r.quizSet.topicId !== l.topicId)
            throw new ApiError(422, 'CONTENT_INVALID', ['Quiz Set phải cùng chủ đề.']);
        }
        const { version: _, ...fields } = b;
        return tx.levelDraft.update({
          where: { levelId: key },
          data: {
            ...fields,
            rules: json(rulesForMode(fields.gameMode)),
            version: { increment: 1 },
            updatedAt: new Date(),
          },
        });
      }),
    );
  });
  router.get('/levels/:id/preview', async (req, res) =>
    res.json(await preview(db, req.params.id as string, res.locals.user)),
  );
  router.post('/levels/:id/publish', async (req, res) => {
    const b = z.object({ version }).strict().parse(req.body);
    res.json(
      await db.$transaction(async (tx) => {
        const key = req.params.id as string;
        await lock(tx, 'Level', key);
        const p = await preview(tx, key, res.locals.user);
        match(p.draft.version, b.version);
        if (p.problems.length) throw new ApiError(422, 'CONTENT_INVALID', p.problems);
        const l = await level(tx, key, res.locals.user);
        if (
          l.publishedRevisionId &&
          (p.draft.unitId !== l.unitId || p.draft.sortOrder !== l.sortOrder)
        )
          throw new ApiError(409, 'PUBLISHED_REORDER_NOT_SUPPORTED');
        const n = await tx.levelRevision.aggregate({
          where: { levelId: key },
          _max: { revisionNumber: true },
        });
        const r = await tx.levelRevision.create({
          data: {
            levelId: key,
            revisionNumber: (n._max.revisionNumber || 0) + 1,
            quizSetRevisionId: p.draft.quizSetRevisionId!,
            gameMode: p.draft.gameMode,
            rules: json(rulesForMode(p.draft.gameMode)),
          },
        });
        await tx.level.update({
          where: { id: key },
          data: {
            title: p.draft.title,
            description: p.draft.description,
            unitId: p.draft.unitId,
            sortOrder: p.draft.sortOrder,
            status: 'PUBLISHED',
            rules: json(rulesForMode(p.draft.gameMode)),
            publishedRevisionId: r.id,
          },
        });
        await tx.levelDraft.update({
          where: { levelId: key },
          data: { version: { increment: 1 }, updatedAt: new Date() },
        });
        return r;
      }),
    );
  });
  router.use((err: unknown, _req: any, _res: any, next: any) => {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === 'P2002') return next(new ApiError(409, 'ORDER_OR_REVISION_CONFLICT'));
      if (err.code === 'P2025') return next(new ApiError(404, 'CONTENT_NOT_FOUND'));
    }
    next(err);
  });
  return router;
}
