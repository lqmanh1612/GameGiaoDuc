import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { ApiError } from './errors.js';
export type Diagnostics = { startedAt: string; clientErrors: number; serverErrors: number };
type Metric = {
  attempts: number;
  learners: Set<string>;
  passed: number;
  correctUnits: number;
  totalUnits: number;
  accuracySum: number;
};
const empty = (): Metric => ({
  attempts: 0,
  learners: new Set(),
  passed: 0,
  correctUnits: 0,
  totalUnits: 0,
  accuracySum: 0,
});
function add(
  m: Metric,
  s: {
    userId: string;
    earnedStars: number;
    correctUnits: number;
    totalUnits: number;
    accuracy: number;
  },
) {
  m.attempts++;
  m.learners.add(s.userId);
  m.passed += s.earnedStars >= 1 ? 1 : 0;
  m.correctUnits += s.correctUnits;
  m.totalUnits += s.totalUnits;
  m.accuracySum += s.accuracy;
}
function result(m: Metric) {
  return {
    completedAttempts: m.attempts,
    distinctLearners: m.learners.size,
    passedAttempts: m.passed,
    meanAccuracy: m.attempts ? m.accuracySum / m.attempts : null,
    weightedAccuracy: m.totalUnits ? (100 * m.correctUnits) / m.totalUnits : null,
    correctUnits: m.correctUnits,
    totalUnits: m.totalUnits,
  };
}
export function reportingRouter(db: PrismaClient, diagnostics: Diagnostics) {
  const router = Router();
  router.get('/', async (_req, res) => {
    const actor = res.locals.user;
    if (!['TEACHER', 'ADMIN'].includes(actor.role)) throw new ApiError(403, 'REPORTS_FORBIDDEN');
    const global = actor.role === 'ADMIN',
      owner = global ? {} : { ownerUserId: actor.id },
      levelScope = global ? {} : { topic: { ownerUserId: actor.id } };
    const [sessions, topics, units, levels, sets, accounts, activeSessions] = await Promise.all([
      db.gameSession.findMany({
        where: { status: 'COMPLETED', ...(!global ? { level: levelScope } : {}) },
        select: {
          userId: true,
          levelId: true,
          mode: true,
          quizSetRevisionId: true,
          correctUnits: true,
          totalUnits: true,
          accuracy: true,
          earnedStars: true,
          level: { select: { title: true } },
          quizSetRevision: {
            select: { quizSetId: true, revisionNumber: true, quizSet: { select: { title: true } } },
          },
          items: {
            select: {
              questionRevisionId: true,
              revision: { select: { questionId: true, content: true } },
              submission: { select: { correctUnits: true, totalUnits: true } },
            },
          },
        },
      }),
      db.topic.count({ where: { ...owner, status: 'PUBLISHED' } }),
      db.unit.count({ where: { status: 'PUBLISHED', topic: owner } }),
      db.level.count({ where: { ...levelScope, status: 'PUBLISHED' } }),
      db.quizSet.count({ where: { ...owner, status: 'PUBLISHED' } }),
      global ? db.user.count() : Promise.resolve(null),
      global ? db.gameSession.count({ where: { status: 'ACTIVE' } }) : Promise.resolve(null),
    ]);
    const summary = empty(),
      modes = new Map<string, Metric>(),
      byLevel = new Map<string, { title: string; mode: string; metric: Metric }>(),
      bySet = new Map<
        string,
        {
          id: string | null;
          revisionId: string | null;
          title: string;
          revision: number | null;
          metric: Metric;
        }
      >(),
      difficulty = new Map<
        string,
        { questionId: string; text: string; attempts: number; accuracySum: number }
      >();
    for (const s of sessions) {
      add(summary, s);
      if (!modes.has(s.mode)) modes.set(s.mode, empty());
      add(modes.get(s.mode)!, s);
      const levelKey = s.levelId + ':' + s.mode;
      if (!byLevel.has(levelKey))
        byLevel.set(levelKey, { title: s.level.title, mode: s.mode, metric: empty() });
      add(byLevel.get(levelKey)!.metric, s);
      const key = s.quizSetRevisionId || 'legacy';
      if (!bySet.has(key))
        bySet.set(key, {
          id: s.quizSetRevision?.quizSetId || null,
          revisionId: s.quizSetRevisionId,
          title: s.quizSetRevision?.quizSet.title || 'Legacy snapshot',
          revision: s.quizSetRevision?.revisionNumber || null,
          metric: empty(),
        });
      add(bySet.get(key)!.metric, s);
      for (const item of s.items) {
        if (!item.submission) continue;
        let d = difficulty.get(item.questionRevisionId);
        if (!d) {
          const content = item.revision.content as { text?: string };
          d = {
            questionId: item.revision.questionId,
            text: content.text || '',
            attempts: 0,
            accuracySum: 0,
          };
          difficulty.set(item.questionRevisionId, d);
        }
        d.attempts++;
        d.accuracySum += (100 * item.submission.correctUnits) / item.submission.totalUnits;
      }
    }
    res.json({
      scope: global ? 'SYSTEM' : 'OWN_CONTENT',
      observedAt: new Date().toISOString(),
      published: { topics, units, levels, quizSets: sets },
      summary: result(summary),
      byMode: [...modes].map(([mode, m]) => ({ mode, ...result(m) })),
      byLevel: [...byLevel].map(([key, row]) => ({
        levelId: key.slice(0, key.indexOf(':')),
        title: row.title,
        mode: row.mode,
        ...result(row.metric),
      })),
      byQuizSetRevision: [...bySet.values()].map((row) => ({
        ...row,
        metric: undefined,
        ...result(row.metric),
      })),
      difficultQuestions: [...difficulty]
        .filter(([, d]) => d.attempts >= 5)
        .map(([revisionId, d]) => ({
          revisionId,
          questionId: d.questionId,
          text: d.text,
          attempts: d.attempts,
          meanAccuracy: d.accuracySum / d.attempts,
        }))
        .sort((a, b) => a.meanAccuracy - b.meanAccuracy)
        .slice(0, 10),
      difficultyMinimumAttempts: 5,
      ...(global
        ? {
            system: {
              accounts,
              activeGameSessions: activeSessions,
              completedGameSessions: sessions.length,
              apiErrors: { ...diagnostics, scope: 'PROCESS_LIFETIME' },
            },
          }
        : {}),
    });
  });
  return router;
}
