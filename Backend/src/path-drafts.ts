import { Router } from 'express';
import { Prisma, type PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { ApiError } from './errors.js';

type Tx = Prisma.TransactionClient;
type Actor = { id: string; role: string };
type Kind = 'Topic' | 'Unit';
type Draft = { title: string; sortOrder: number; version: number };
type Parent = { id: string; title: string; sortOrder: number; status: string; draft: Draft | null };
const uuid = z.string().uuid();
const title = z.string().trim().min(1).max(160);
const order = z.number().int().min(1).max(10_000);
const version = z.number().int().positive();
const change = z.object({ title, sortOrder: z.number().int(), version }).strict();
const move = z
  .object({
    direction: z.enum(['up', 'down']),
    version,
    neighborId: uuid,
    neighborVersion: version,
  })
  .strict();

function owns(ownerId: string, actor: Actor) {
  if (actor.role !== 'ADMIN' && actor.id !== ownerId) throw new ApiError(403, 'CONTENT_FORBIDDEN');
}

function checkVersion(actual: number, expected: number) {
  if (actual !== expected) throw new ApiError(409, 'DRAFT_VERSION_CONFLICT');
}

async function lockRow(tx: Tx, kind: Kind, id: string) {
  const table = kind === 'Topic' ? Prisma.sql`"Topic"` : Prisma.sql`"Unit"`;
  await tx.$queryRaw(Prisma.sql`SELECT id FROM ${table} WHERE id = ${id}::uuid FOR UPDATE`);
}

async function authorizedParent(tx: Tx, kind: Kind, id: string, actor: Actor) {
  if (kind === 'Topic') {
    const topic = await tx.topic.findUnique({ where: { id }, include: { draft: true } });
    if (!topic) throw new ApiError(404, 'TOPIC_NOT_FOUND');
    owns(topic.ownerUserId, actor);
    return { parent: topic, topic };
  }
  const unit = await tx.unit.findUnique({ where: { id }, include: { draft: true, topic: true } });
  if (!unit) throw new ApiError(404, 'UNIT_NOT_FOUND');
  owns(unit.topic.ownerUserId, actor);
  return { parent: unit, topic: unit.topic };
}

function ensureDraft(tx: Tx, kind: Kind, parent: Parent) {
  if (parent.draft) return parent.draft;
  const metadata = { title: parent.title, sortOrder: parent.sortOrder };
  return kind === 'Topic'
    ? tx.topicDraft.create({ data: { topicId: parent.id, ...metadata } })
    : tx.unitDraft.create({ data: { unitId: parent.id, ...metadata } });
}

function updateDraft(tx: Tx, kind: Kind, id: string, metadata: Pick<Draft, 'title' | 'sortOrder'>) {
  const data = { ...metadata, version: { increment: 1 }, updatedAt: new Date() };
  return kind === 'Topic'
    ? tx.topicDraft.update({ where: { topicId: id }, data })
    : tx.unitDraft.update({ where: { unitId: id }, data });
}

function checkOrder(kind: Kind, parent: Parent, position: number) {
  if (position === parent.sortOrder) return;
  if (kind === 'Unit' || parent.status !== 'DRAFT') {
    throw new ApiError(409, 'PUBLISHED_REORDER_NOT_SUPPORTED');
  }
  order.parse(position);
}

function adjacent<T extends { id: string; sortOrder: number; status: string }>(
  siblings: T[],
  id: string,
  body: z.infer<typeof move>,
): [T, T] {
  const index = siblings.findIndex((row) => row.id === id);
  const current = siblings[index];
  const neighbor = siblings[index + (body.direction === 'up' ? -1 : 1)];
  if (!current || !neighbor || neighbor.id !== body.neighborId)
    throw new ApiError(409, 'DRAFT_VERSION_CONFLICT');
  if (current.status !== 'DRAFT' || neighbor.status !== 'DRAFT')
    throw new ApiError(409, 'PUBLISHED_REORDER_NOT_SUPPORTED');
  return [current, neighbor];
}

function sparePosition(siblings: { sortOrder: number }[]) {
  const used = new Set(siblings.map((row) => row.sortOrder));
  let position = -1;
  while (used.has(position)) position--;
  return position;
}

export function pathDraftRouter(db: PrismaClient) {
  const router = Router();
  router.post('/topics', async (req, res) => {
    const metadata = z.object({ title, sortOrder: order }).strict().parse(req.body);
    const actor: Actor = res.locals.user;
    res.json(
      await db.topic.create({
        data: {
          ...metadata,
          distribution: actor.role === 'ADMIN' ? 'CURRICULUM' : 'CLASSROOM',
          ownerUserId: actor.id,
          draft: { create: metadata },
        },
      }),
    );
  });
  router.post('/units', async (req, res) => {
    const { topicId, ...metadata } = z
      .object({ topicId: uuid, title, sortOrder: order })
      .strict()
      .parse(req.body);
    res.json(
      await db.$transaction(async (tx) => {
        await lockRow(tx, 'Topic', topicId);
        await authorizedParent(tx, 'Topic', topicId, res.locals.user);
        return tx.unit.create({ data: { topicId, ...metadata, draft: { create: metadata } } });
      }),
    );
  });

  for (const [path, kind] of [
    ['/topics', 'Topic'],
    ['/units', 'Unit'],
  ] as const) {
    router.post(path + '/:id/open-draft', async (req, res) => {
      const id = uuid.parse(req.params.id);
      z.object({})
        .strict()
        .parse(req.body ?? {});
      res.json(
        await db.$transaction(async (tx) => {
          await lockRow(tx, kind, id);
          const { parent } = await authorizedParent(tx, kind, id, res.locals.user);
          return ensureDraft(tx, kind, parent);
        }),
      );
    });
    router.post(path + '/:id/draft', async (req, res) => {
      const id = uuid.parse(req.params.id);
      const { version: expected, ...metadata } = change.parse(req.body);
      res.json(
        await db.$transaction(async (tx) => {
          await lockRow(tx, kind, id);
          const { parent } = await authorizedParent(tx, kind, id, res.locals.user);
          if (!parent.draft) throw new ApiError(409, 'OPEN_DRAFT_FIRST');
          checkVersion(parent.draft.version, expected);
          checkOrder(kind, parent, metadata.sortOrder);
          return updateDraft(tx, kind, id, metadata);
        }),
      );
    });
    router.post(path + '/:id/publish', async (req, res) => {
      const id = uuid.parse(req.params.id);
      const { version: expected } = z
        .object({ version: version.optional() })
        .strict()
        .parse(req.body ?? {});
      res.json(
        await db.$transaction(async (tx) => {
          const actor: Actor = res.locals.user;
          if (kind === 'Unit') {
            const { topic } = await authorizedParent(tx, kind, id, actor);
            await lockRow(tx, 'Topic', topic.id);
          }
          await lockRow(tx, kind, id);
          const { parent, topic } = await authorizedParent(tx, kind, id, actor);
          if (kind === 'Unit' && topic.status !== 'PUBLISHED') {
            throw new ApiError(422, 'CONTENT_INVALID', ['Xuất bản chủ đề trước.']);
          }
          const draft = await ensureDraft(tx, kind, parent);
          checkVersion(draft.version, expected ?? 1);
          const metadata = { title: title.parse(draft.title), sortOrder: draft.sortOrder };
          checkOrder(kind, parent, metadata.sortOrder);
          const data = { ...metadata, status: 'PUBLISHED' };
          const published =
            kind === 'Topic'
              ? await tx.topic.update({ where: { id }, data })
              : await tx.unit.update({ where: { id }, data });
          await updateDraft(tx, kind, id, metadata);
          return published;
        }),
      );
    });
  }

  router.post('/units/:id/move-draft', async (req, res) => {
    const id = uuid.parse(req.params.id);
    const body = move.parse(req.body);
    await db.$transaction(async (tx) => {
      const { topic } = await authorizedParent(tx, 'Unit', id, res.locals.user);
      await lockRow(tx, 'Topic', topic.id);
      await tx.$queryRaw`SELECT id FROM "Unit" WHERE "topicId" = ${topic.id}::uuid ORDER BY id FOR UPDATE`;
      const siblings = await tx.unit.findMany({
        where: { topicId: topic.id },
        orderBy: { sortOrder: 'asc' },
        include: { draft: true },
      });
      const [current, neighbor] = adjacent(siblings, id, body);
      const currentDraft = await ensureDraft(tx, 'Unit', current);
      const neighborDraft = await ensureDraft(tx, 'Unit', neighbor);
      checkVersion(currentDraft.version, body.version);
      checkVersion(neighborDraft.version, body.neighborVersion);
      await tx.unit.update({ where: { id }, data: { sortOrder: sparePosition(siblings) } });
      await tx.unit.update({ where: { id: neighbor.id }, data: { sortOrder: current.sortOrder } });
      await tx.unit.update({ where: { id }, data: { sortOrder: neighbor.sortOrder } });
      await updateDraft(tx, 'Unit', id, {
        title: currentDraft.title,
        sortOrder: neighbor.sortOrder,
      });
      await updateDraft(tx, 'Unit', neighbor.id, {
        title: neighborDraft.title,
        sortOrder: current.sortOrder,
      });
    });
    res.json({ ok: true });
  });

  router.post('/levels/:id/move-draft', async (req, res) => {
    const id = uuid.parse(req.params.id);
    const body = move.parse(req.body);
    await db.$transaction(async (tx) => {
      const level = await tx.level.findUnique({ where: { id }, include: { topic: true } });
      if (!level) throw new ApiError(404, 'LEVEL_NOT_FOUND');
      owns(level.topic.ownerUserId, res.locals.user);
      await lockRow(tx, 'Unit', level.unitId);
      await tx.$queryRaw`SELECT id FROM "Level" WHERE "unitId" = ${level.unitId}::uuid ORDER BY id FOR UPDATE`;
      const siblings = await tx.level.findMany({
        where: { unitId: level.unitId },
        orderBy: { sortOrder: 'asc' },
        include: { draft: true },
      });
      const [current, neighbor] = adjacent(siblings, id, body);
      if (
        [current, neighbor].some(
          (item) =>
            item.publishedRevisionId ||
            !item.draft ||
            item.draft.unitId !== item.unitId ||
            item.draft.sortOrder !== item.sortOrder,
        )
      ) {
        throw new ApiError(409, 'DRAFT_POSITION_MISMATCH');
      }
      checkVersion(current.draft!.version, body.version);
      checkVersion(neighbor.draft!.version, body.neighborVersion);
      await tx.level.update({ where: { id }, data: { sortOrder: sparePosition(siblings) } });
      await tx.level.update({ where: { id: neighbor.id }, data: { sortOrder: current.sortOrder } });
      await tx.level.update({ where: { id }, data: { sortOrder: neighbor.sortOrder } });
      const updatedAt = new Date();
      await tx.levelDraft.update({
        where: { levelId: id },
        data: { sortOrder: neighbor.sortOrder, version: { increment: 1 }, updatedAt },
      });
      await tx.levelDraft.update({
        where: { levelId: neighbor.id },
        data: { sortOrder: current.sortOrder, version: { increment: 1 }, updatedAt },
      });
    });
    res.json({ ok: true });
  });
  return router;
}
