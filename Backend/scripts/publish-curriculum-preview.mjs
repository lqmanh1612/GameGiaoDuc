// Explicit additive authoring through the existing Admin CMS API. Never a migration.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { client, local } from './curriculum-preview-client.mjs';
import { curriculum, questionsFor } from '../../design/content/curriculum-five-lessons.mjs';
assert.ok(
  process.argv.includes('--apply'),
  'Pass --apply for the user-authorized content addition.',
);
const folder = path.resolve('../production/qa/evidence/curriculum-five-levels');
fs.mkdirSync(folder, { recursive: true });
const registry = path.join(folder, 'content-manifest.json');
const plan = fs.existsSync(registry)
  ? JSON.parse(fs.readFileSync(registry, 'utf8'))
  : {
      title: curriculum.title,
      sets: curriculum.lessons.map((l) => ({
        id: randomUUID(),
        title: l.title,
        questionIds: l.questions.map(() => randomUUID()),
      })),
    };
const save = () => fs.writeFileSync(registry, JSON.stringify(plan, null, 2));
save();
const sorted = (value) =>
  Array.isArray(value)
    ? value.map(sorted)
    : value && typeof value === 'object'
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((k) => [k, sorted(value[k])]),
        )
      : value;
const hash = (value) =>
  createHash('sha256')
    .update(JSON.stringify(sorted(value)))
    .digest('hex');
const db = new PrismaClient({ datasourceUrl: local.DATABASE_URL });
const api = await client(local.ADMIN_USERNAME, local.ADMIN_PASSWORD);
async function protectedRows() {
  const rows = await Promise.all([
    db.gameSession.findMany({ orderBy: { id: 'asc' } }),
    db.userLevelProgress.findMany({ orderBy: [{ userId: 'asc' }, { levelId: 'asc' }] }),
    db.practiceRun.findMany({ orderBy: { id: 'asc' } }),
  ]);
  return rows.map((r, i) => ({
    table: ['GameSession', 'UserLevelProgress', 'PracticeRun'][i],
    count: r.length,
    sha256: hash(r),
  }));
}
try {
  const actor = (await api('/auth/me')).user;
  assert.equal(actor.role, 'ADMIN');
  if (plan.ownerId) assert.equal(plan.ownerId, actor.id);
  plan.ownerId = actor.id;
  save();
  const before = await api('/cms/content'),
    historyBefore = await protectedRows();
  const old = Object.fromEntries(
    ['topics', 'questions', 'quizSets'].map((k) => [
      k,
      Object.fromEntries(before[k].map((r) => [r.id, hash(r)])),
    ]),
  );
  let topic = before.topics.find((t) => t.id === plan.topicId);
  if (!topic) {
    const matches = before.topics.filter((t) => t.title === curriculum.title);
    assert.ok(matches.length <= 1, 'Ambiguous existing topic');
    topic = matches[0];
    if (topic) assert.equal(topic.ownerUserId, actor.id);
    else {
      const used = new Set(before.topics.map((t) => t.sortOrder));
      let order = 1;
      while (used.has(order)) order++;
      assert.ok(order <= 10000);
      topic = await api('/cms/topics', { title: curriculum.title, sortOrder: order });
    }
    plan.topicId = topic.id;
    save();
  }
  assert.equal(topic.distribution, 'CURRICULUM');
  assert.equal(topic.ownerUserId, actor.id);
  if (topic.status !== 'PUBLISHED')
    await api('/cms/topics/' + topic.id + '/publish', { version: topic.draft?.version ?? 1 });
  let catalogue = await api('/cms/content');
  topic = catalogue.topics.find((t) => t.id === topic.id);
  let unit =
    topic.units.find((u) => u.id === plan.unitId) ||
    topic.units.find((u) => u.title === curriculum.unit && u.sortOrder === 1);
  if (!unit)
    unit = await api('/cms/units', { topicId: topic.id, title: curriculum.unit, sortOrder: 1 });
  plan.unitId = unit.id;
  save();
  if (unit.status !== 'PUBLISHED')
    await api('/cms/units/' + unit.id + '/publish', { version: unit.draft?.version ?? 1 });
  for (const [index, lesson] of curriculum.lessons.entries()) {
    const entry = plan.sets[index],
      values = questionsFor(lesson);
    assert.equal(values.length, 10);
    assert.equal(new Set(values.map((q) => q.text)).size, 10);
    for (const q of values) {
      assert.equal(new Set(q.options.map((o) => o.text)).size, 4);
      assert.ok(q.options.some((o) => o.id === q.correctOptionId));
    }
    catalogue = await api('/cms/content');
    let set = catalogue.quizSets.some((s) => s.id === entry.id)
      ? await api('/cms/my-sets/' + entry.id)
      : await api('/cms/my-sets', { id: entry.id, title: entry.title, topicId: topic.id });
    assert.equal(set.topicId, topic.id);
    assert.equal(set.distribution, 'CURRICULUM');
    if (set.questions.length) {
      assert.equal(
        hash(
          set.questions.map((q) => ({
            id: q.id,
            value: { type: q.type, ...q.content, correctOptionId: q.answerKey.optionId },
          })),
        ),
        hash(values.map((value, i) => ({ id: entry.questionIds[i], value }))),
        'Existing draft differs; will not overwrite it.',
      );
    } else
      set = await api('/cms/my-sets/' + entry.id + '/save', {
        title: entry.title,
        expectedHash: set.hash,
        questions: values.map((value, i) => ({ id: entry.questionIds[i], value })),
      });
    if (set.status !== 'PUBLISHED')
      set = await api('/cms/my-sets/' + entry.id + '/publish-curriculum', {
        expectedHash: set.hash,
      });
    assert.ok(set.publishedRevisionId);
    entry.quizSetRevisionId = set.publishedRevisionId;
    save();
    catalogue = await api('/cms/content');
    const parent = catalogue.topics
      .find((t) => t.id === topic.id)
      .units.find((u) => u.id === unit.id);
    let level =
      parent.levels.find((l) => l.id === entry.levelId) ||
      parent.levels.find((l) => l.sortOrder === index + 1);
    if (level)
      assert.equal(level.title, entry.title, 'Unexpected existing level; will not modify.');
    else
      level = await api('/cms/levels', {
        title: entry.title,
        description:
          'Bài mẫu để trải nghiệm lộ trình. ' +
          [
            'Luyện cộng trừ và so sánh các số nhỏ.',
            'Luyện phép nhân và phép chia cơ bản.',
            'Nhận biết, so sánh và tính phân số cùng mẫu.',
            'Nhận biết hình, chu vi, diện tích và đơn vị đo.',
            'Vận dụng kiến thức qua các bài toán ngắn.',
          ][index],
        unitId: unit.id,
        sortOrder: index + 1,
        quizSetRevisionId: set.publishedRevisionId,
        gameMode: 'CLASSIC_QUIZ',
      });
    entry.levelId = level.id;
    save();
    if (level.status !== 'PUBLISHED') {
      const preview = await api('/cms/levels/' + level.id + '/preview');
      assert.deepEqual(preview.problems, []);
      assert.equal(preview.requiredCount, 10);
      assert.equal(preview.availableCount, 10);
      assert.equal(preview.draft.quizSetRevisionId, set.publishedRevisionId);
      await api('/cms/levels/' + level.id + '/publish', { version: preview.draft.version });
    }
    console.log('Published ' + entry.title + ' (10 questions)');
  }
  const after = await api('/cms/content'),
    historyAfter = await protectedRows();
  const preserved = Object.fromEntries(
    Object.keys(old).map((k) => [
      k,
      Object.entries(old[k]).every(
        ([id, digest]) => hash(after[k].find((r) => r.id === id)) === digest,
      ),
    ]),
  );
  assert.ok(
    Object.values(preserved).every(Boolean),
    'An existing content record changed concurrently; inspect before proceeding.',
  );
  assert.deepEqual(
    historyAfter,
    historyBefore,
    'Existing play/progress data changed during content addition.',
  );
  const result = {
    passed: true,
    observedAt: new Date().toISOString(),
    topicId: topic.id,
    unitId: unit.id,
    title: curriculum.title,
    levels: plan.sets.map((s) => ({
      id: s.levelId,
      title: s.title,
      quizSetId: s.id,
      questions: 10,
    })),
    preexistingContentPreserved: preserved,
    playDataBefore: historyBefore,
    playDataAfter: historyAfter,
  };
  fs.writeFileSync(path.join(folder, 'addition-result.json'), JSON.stringify(result, null, 2));
  console.log('CURRICULUM_FIVE_LEVELS_PUBLISHED; existing content/results/progress unchanged.');
} finally {
  await api('/auth/logout', {});
  await db.$disconnect();
}
