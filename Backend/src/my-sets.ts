import { createHash } from 'node:crypto';
import { Router } from 'express';
import { Prisma, type PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { ApiError } from './errors.js';
import { parseQuestion } from './cms-question.js';
import { questionProblems } from './content.js';

type Tx = Prisma.TransactionClient;
type Actor = { id: string; role: string };
const uuid = z.string().uuid();
const title = z.string().trim().min(1).max(160);
const expectedHash = z.string().length(64);
const json = (value: unknown) => value as Prisma.InputJsonValue;
const members = {
  items: {
    orderBy: { sortOrder: 'asc' as const },
    include: {
      question: {
        include: {
          draft: true,
          revisions: { orderBy: { revisionNumber: 'desc' as const }, take: 1 },
        },
      },
    },
  },
  topic: {
    include: {
      classTopics: { orderBy: { classroomId: 'asc' as const } },
      _count: { select: { quizSets: true, levels: true } },
    },
  },
  publishedRevision: {
    include: { items: { include: { questionRevision: { include: { question: true } } } } },
  },
};

function plain(value: unknown) {
  return JSON.stringify(value, (_key, current) =>
    current && typeof current === 'object' && !Array.isArray(current)
      ? Object.fromEntries(
          Object.keys(current)
            .sort()
            .map((key) => [key, current[key]]),
        )
      : current,
  );
}

async function owned(tx: Tx, id: string, user: Actor) {
  const set = await tx.quizSet.findUnique({ where: { id }, include: members });
  if (!set) throw new ApiError(404, 'QUIZ_SET_NOT_FOUND');
  if (
    set.ownerUserId !== user.id &&
    !(user.role === 'ADMIN' && set.topic.distribution === 'CURRICULUM')
  )
    throw new ApiError(403, 'CONTENT_FORBIDDEN');
  return set;
}
type SetData = Awaited<ReturnType<typeof owned>>;

function isDedicated(set: SetData) {
  return (
    set.topic.distribution === 'CLASSROOM' &&
    set.topic._count.quizSets === 1 &&
    set.topic._count.levels === 0
  );
}

function hash(set: SetData) {
  return createHash('sha256')
    .update(
      plain({
        title: set.title,
        status: set.status,
        published: set.publishedRevisionId,
        topic: set.topic.status,
        classrooms: set.topic.classTopics.map((row) => row.classroomId),
        items: set.items.map(({ questionId, question }) => ({
          id: questionId,
          draft: question.draft,
          revision: question.currentRevision,
          status: question.status,
        })),
      }),
    )
    .digest('hex');
}

function curriculum(set: SetData) {
  return set.topic.distribution === 'CURRICULUM';
}
function canEdit(set: SetData, user: Actor) {
  return isDedicated(set) || (user.role === 'ADMIN' && curriculum(set));
}
function editor(set: SetData, user: Actor) {
  const questions = set.items.map(({ question }) => {
    const current = question.draft ?? question.revisions[0];
    let content = current?.content ?? {};
    if (question.type === 'MATCHING' && current) {
      const board = current.content as unknown as {
        left: { id: string }[];
        right: { id: string }[];
      };
      const key = current.answerKey as unknown as { pairs: { leftId: string; rightId: string }[] };
      if (board.left && board.right && key.pairs) {
        content = {
          ...board,
          right: board.left.map((left, index) => {
            const pair = key.pairs.find((pair) => pair.leftId === left.id);
            return board.right.find((right) => right.id === pair?.rightId) ?? board.right[index];
          }),
        } as Prisma.JsonObject;
      }
    }
    return { id: question.id, type: question.type, content, answerKey: current?.answerKey ?? {} };
  });
  return {
    id: set.id,
    title: set.title,
    status: set.status,
    hash: hash(set),
    dedicated: canEdit(set, user),
    topicId: set.topicId,
    distribution: set.topic.distribution,
    publishedRevisionId: set.publishedRevisionId,
    sharedClassIds: set.topic.classTopics.map((row) => row.classroomId),
    questions,
    // Some legacy/seed sets only have immutable revision membership. Import is
    // explicit so intentionally empty drafts are never silently refilled.
    publishedQuestions:
      curriculum(set) && user.role === 'ADMIN' && !set.items.length
        ? [...(set.publishedRevision?.items ?? [])]
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map(({ questionRevision: q }) => ({
              type: q.question.type,
              content: q.content,
              answerKey: q.answerKey,
            }))
        : [],
  };
}

async function lock(tx: Tx, id: string) {
  await tx.$queryRaw`SELECT id FROM "QuizSet" WHERE id = ${id}::uuid FOR UPDATE`;
}

async function createSet(tx: Tx, user: Actor, name: string, id?: string) {
  const topic = await tx.topic.create({
    data: {
      title: name,
      ownerUserId: user.id,
      distribution: 'CLASSROOM',
      draft: { create: { title: name, sortOrder: 0 } },
    },
  });
  return tx.quizSet.create({ data: { id, title: name, topicId: topic.id, ownerUserId: user.id } });
}

async function publishQuestions(tx: Tx, set: SetData) {
  const id = set.id;
  if (!set.items.length)
    throw new ApiError(422, 'CONTENT_INVALID', ['Thêm ít nhất một câu hỏi trước khi phát hành.']);
  const revisions: string[] = [];
  for (const [index, { question: q }] of set.items.entries()) {
    const draft = q.draft ?? q.revisions[0];
    const problems = draft
      ? questionProblems(draft.content, draft.answerKey, q.type)
      : ['Câu hỏi chưa có nội dung.'];
    if (problems.length)
      throw new ApiError(
        422,
        'CONTENT_INVALID',
        problems.map((p) => 'Câu ' + (index + 1) + ' · ' + p),
      );
    const latest = q.revisions[0];
    let revisionId = latest?.id;
    if (
      !latest ||
      plain(latest.content) !== plain(draft.content) ||
      plain(latest.answerKey) !== plain(draft.answerKey)
    ) {
      const revision = await tx.questionRevision.create({
        data: {
          questionId: q.id,
          revisionNumber: q.currentRevision + 1,
          content: json(draft.content),
          answerKey: json(draft.answerKey),
        },
      });
      revisionId = revision.id;
      await tx.question.update({
        where: { id: q.id },
        data: { status: 'PUBLISHED', currentRevision: revision.revisionNumber },
      });
    } else await tx.question.update({ where: { id: q.id }, data: { status: 'PUBLISHED' } });
    revisions.push(revisionId!);
  }
  const published = set.publishedRevision?.items
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((item) => item.questionRevisionId);
  let publishedRevisionId = set.publishedRevisionId;
  if (plain(published) !== plain(revisions)) {
    const latest = await tx.quizSetRevision.aggregate({
      where: { quizSetId: id },
      _max: { revisionNumber: true },
    });
    const revision = await tx.quizSetRevision.create({
      data: {
        quizSetId: id,
        revisionNumber: (latest._max.revisionNumber ?? 0) + 1,
        items: {
          create: revisions.map((questionRevisionId, index) => ({
            questionRevisionId,
            sortOrder: index + 1,
          })),
        },
      },
    });
    publishedRevisionId = revision.id;
  }
  await tx.quizSet.update({ where: { id }, data: { status: 'PUBLISHED', publishedRevisionId } });
}

export function mySetsRouter(db: PrismaClient) {
  const router = Router();
  router.get('/my-sets', async (req, res) => {
    const user = res.locals.user as Actor;
    const isCurriculum = req.query.scope === 'curriculum';
    if (isCurriculum && user.role !== 'ADMIN') throw new ApiError(403, 'ADMIN_REQUIRED');
    const sets = await db.quizSet.findMany({
      where: {
        ...(isCurriculum ? { topic: { distribution: 'CURRICULUM' } } : { ownerUserId: user.id }),
        status: { not: 'ARCHIVED' },
      },
      orderBy: [{ title: 'asc' }, { id: 'asc' }],
      include: members,
    });
    res.json({ sets: sets.map((set) => editor(set, user)) });
  });

  router.post('/my-sets', async (req, res) => {
    const body = z.object({ id: uuid, title, topicId: uuid.optional() }).strict().parse(req.body);
    const user = res.locals.user as Actor;
    if (body.topicId && user.role !== 'ADMIN') throw new ApiError(403, 'ADMIN_REQUIRED');
    const result = await db.$transaction(async (tx) => {
      // Client-chosen IDs make a lost create response safe to retry.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${body.id}))`;
      const existing = await tx.quizSet.findUnique({ where: { id: body.id } });
      if (existing) {
        if (
          existing.ownerUserId !== user.id ||
          existing.title !== body.title ||
          (body.topicId && existing.topicId !== body.topicId)
        )
          throw new ApiError(409, 'DRAFT_VERSION_CONFLICT');
      } else if (body.topicId) {
        const parent = await tx.topic.findUnique({ where: { id: body.topicId } });
        if (!parent || parent.distribution !== 'CURRICULUM' || parent.status === 'ARCHIVED')
          throw new ApiError(422, 'CONTENT_INVALID', ['Chọn chủ đề giáo trình hợp lệ.']);
        await tx.quizSet.create({
          data: { id: body.id, title: body.title, topicId: parent.id, ownerUserId: user.id },
        });
      } else await createSet(tx, user, body.title, body.id);
      return editor(await owned(tx, body.id, user), user);
    });
    res.json(result);
  });

  router.get('/my-sets/:id', async (req, res) => {
    res.json(editor(await owned(db, uuid.parse(req.params.id), res.locals.user), res.locals.user));
  });

  router.post('/my-sets/:id/copy', async (req, res) => {
    const body = z.object({ id: uuid, expectedHash }).strict().parse(req.body);
    const user = res.locals.user as Actor;
    res.json(
      await db.$transaction(async (tx) => {
        await lock(tx, uuid.parse(req.params.id));
        const source = await owned(tx, req.params.id as string, user);
        if (hash(source) !== body.expectedHash) throw new ApiError(409, 'DRAFT_VERSION_CONFLICT');
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${body.id}))`;
        if (!(await tx.quizSet.findUnique({ where: { id: body.id } }))) {
          await createSet(tx, user, source.title.slice(0, 145) + ' (bản riêng)', body.id);
          for (const [index, row] of source.items.entries()) {
            const question = row.question;
            const value = question.draft ?? question.revisions[0];
            if (!value) continue;
            const q = await tx.question.create({
              data: {
                type: question.type,
                ownerUserId: user.id,
                currentRevision: 0,
                draft: {
                  create: {
                    type: question.type,
                    content: json(value.content),
                    answerKey: json(value.answerKey),
                  },
                },
              },
            });
            await tx.quizSetItem.create({
              data: { quizSetId: body.id, questionId: q.id, sortOrder: index + 1 },
            });
          }
        }
        return editor(await owned(tx, body.id, user), user);
      }),
    );
  });

  router.post('/my-sets/:id/save', async (req, res) => {
    const body = z
      .object({
        title,
        expectedHash,
        questions: z
          .array(
            z
              .object({
                id: uuid,
                value: z.unknown(),
              })
              .strict(),
          )
          .max(100),
      })
      .strict()
      .parse(req.body);
    if (new Set(body.questions.map((q) => q.id)).size !== body.questions.length)
      throw new ApiError(400, 'INVALID_REQUEST');
    const parsed = body.questions.map((q) => ({ id: q.id, ...parseQuestion(q.value) }));
    const user = res.locals.user as Actor;
    res.json(
      await db.$transaction(async (tx) => {
        const id = uuid.parse(req.params.id);
        await lock(tx, id);
        for (const questionId of parsed.map((q) => q.id).sort())
          await tx.$queryRaw`SELECT id FROM "Question" WHERE id = ${questionId}::uuid FOR UPDATE`;
        const set = await owned(tx, id, user);
        if (hash(set) !== body.expectedHash) throw new ApiError(409, 'DRAFT_VERSION_CONFLICT');
        if (!canEdit(set, user)) throw new ApiError(409, 'MY_SET_COPY_REQUIRED');
        const questionIds: string[] = [];
        for (const q of parsed) {
          const existing = set.items.find((item) => item.questionId === q.id)?.question;
          let questionId = q.id;
          if (existing) {
            if (existing.type !== q.type) throw new ApiError(409, 'QUESTION_TYPE_IMMUTABLE');
            if (existing.ownerUserId !== user.id && !(user.role === 'ADMIN' && curriculum(set)))
              throw new ApiError(403, 'CONTENT_FORBIDDEN');
            const shared = await tx.quizSetItem.count({
              where: { questionId: q.id, quizSetId: { not: id } },
            });
            const current = existing.draft ?? existing.revisions[0];
            const changed =
              plain(current?.content) !== plain(q.content) ||
              plain(current?.answerKey) !== plain(q.answerKey);
            if (changed && (shared || existing.ownerUserId !== user.id)) {
              const copy = await tx.question.create({
                data: {
                  ownerUserId: user.id,
                  type: q.type,
                  currentRevision: 0,
                  draft: { create: { type: q.type, content: q.content, answerKey: q.answerKey } },
                },
              });
              questionId = copy.id;
            } else if (changed) {
              await tx.questionDraft.upsert({
                where: { questionId },
                create: { questionId, type: q.type, content: q.content, answerKey: q.answerKey },
                update: {
                  content: q.content,
                  answerKey: q.answerKey,
                  version: { increment: 1 },
                  updatedAt: new Date(),
                },
              });
            }
          } else {
            if (await tx.question.findUnique({ where: { id: q.id } }))
              throw new ApiError(409, 'DRAFT_VERSION_CONFLICT');
            await tx.question.create({
              data: {
                id: q.id,
                ownerUserId: user.id,
                type: q.type,
                currentRevision: 0,
                draft: { create: { type: q.type, content: q.content, answerKey: q.answerKey } },
              },
            });
          }
          questionIds.push(questionId);
        }
        await tx.quizSetItem.deleteMany({ where: { quizSetId: id } });
        if (questionIds.length)
          await tx.quizSetItem.createMany({
            data: questionIds.map((questionId, index) => ({
              quizSetId: id,
              questionId,
              sortOrder: index + 1,
            })),
          });
        await tx.quizSet.update({ where: { id }, data: { title: body.title } });
        return editor(await owned(tx, id, user), user);
      }),
    );
  });

  router.post('/my-sets/:id/share', async (req, res) => {
    const body = z
      .object({ expectedHash, classroomIds: z.array(uuid).max(100) })
      .strict()
      .parse(req.body);
    const user = res.locals.user as Actor;
    res.json(
      await db.$transaction(
        async (tx) => {
          const id = uuid.parse(req.params.id);
          await lock(tx, id);
          let set = await owned(tx, id, user);
          await tx.$queryRaw`SELECT id FROM "Topic" WHERE id = ${set.topicId}::uuid FOR UPDATE`;
          for (const q of set.items.map((row) => row.questionId).sort())
            await tx.$queryRaw`SELECT id FROM "Question" WHERE id = ${q}::uuid FOR UPDATE`;
          for (const classId of [...new Set(body.classroomIds)].sort())
            await tx.$queryRaw`SELECT id FROM "Classroom" WHERE id = ${classId}::uuid FOR UPDATE`;
          set = await owned(tx, id, user);
          if (hash(set) !== body.expectedHash) throw new ApiError(409, 'DRAFT_VERSION_CONFLICT');
          if (!isDedicated(set)) throw new ApiError(409, 'MY_SET_COPY_REQUIRED');
          const ids = [...new Set(body.classroomIds)];
          const classes = await tx.classroom.count({
            where: { id: { in: ids }, ownerUserId: user.id, isActive: true },
          });
          if (classes !== ids.length) throw new ApiError(403, 'CLASSROOM_FORBIDDEN');
          await publishQuestions(tx, set);
          await tx.topic.update({
            where: { id: set.topicId },
            data: { status: 'PUBLISHED', title: set.title },
          });
          await tx.topicDraft.upsert({
            where: { topicId: set.topicId },
            create: { topicId: set.topicId, title: set.title, sortOrder: set.topic.sortOrder },
            update: { title: set.title, version: { increment: 1 }, updatedAt: new Date() },
          });
          await tx.classTopic.deleteMany({
            where: { topicId: set.topicId, classroomId: { notIn: ids } },
          });
          for (const classroomId of ids)
            await tx.classTopic.upsert({
              where: { classroomId_topicId: { classroomId, topicId: set.topicId } },
              create: { classroomId, topicId: set.topicId },
              update: {},
            });
          return editor(await owned(tx, id, user), user);
        },
        { timeout: 15000 },
      ),
    );
  });

  router.post('/my-sets/:id/publish-curriculum', async (req, res) => {
    const user = res.locals.user as Actor;
    if (user.role !== 'ADMIN') throw new ApiError(403, 'ADMIN_REQUIRED');
    const body = z.object({ expectedHash }).strict().parse(req.body);
    res.json(
      await db.$transaction(
        async (tx) => {
          const id = uuid.parse(req.params.id);
          await lock(tx, id);
          let set = await owned(tx, id, user);
          await tx.$queryRaw`SELECT id FROM "Topic" WHERE id = ${set.topicId}::uuid FOR UPDATE`;
          for (const q of set.items.map((row) => row.questionId).sort())
            await tx.$queryRaw`SELECT id FROM "Question" WHERE id = ${q}::uuid FOR UPDATE`;
          set = await owned(tx, id, user);
          if (!curriculum(set) || set.topic.status !== 'PUBLISHED')
            throw new ApiError(422, 'CONTENT_INVALID', ['Chủ đề phải là giáo trình đã xuất bản.']);
          if (hash(set) !== body.expectedHash) throw new ApiError(409, 'DRAFT_VERSION_CONFLICT');
          await publishQuestions(tx, set);
          return editor(await owned(tx, id, user), user);
        },
        { timeout: 15000 },
      ),
    );
  });
  return router;
}
