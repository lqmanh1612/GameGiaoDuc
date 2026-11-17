import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import type { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { visibleTopic } from './classrooms.js';
import { questionProblems } from './content.js';
import { ApiError } from './errors.js';
import { repeatPracticeQuestions, shufflePracticeQuestions as shuffle } from './practice-questions.js';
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
const start = z.object({ classroomId: uuid, quizSetId: uuid, mode }).strict();
const pair = z.object({ leftId: uuid, rightId: uuid }).strict();
const submission = z.object({
  index: z.number().int().nonnegative(),
  optionId: z.string().min(1).max(80).optional(),
  pairs: z.array(pair).min(1).max(6).optional(),
}).strict();
type Setup = z.infer<typeof start>;
type OptionItem = { text: string; options: Card[]; explanation: string; optionId: string };
type MatchItem = Board & { pairs: Pair[] };
type Item = OptionItem | MatchItem;
type Feedback = { correct: boolean; correctCount: number; total: number; explanation: string; correctOptionId?: string; correctPairs?: Pair[] };
type Run = {
  userId: string; setup: Setup; title: string; revisionId: string; items: Item[];
  replies: Array<{ key: string; feedback: Feedback }>; expiresAt: number;
};

const visibleSet = (user: {id: string; role: string}, classroomId: string): Prisma.QuizSetWhereInput => ({
  status: 'PUBLISHED', publishedRevisionId: { not: null }, topic: visibleTopic(user, classroomId),
  owner: { role: 'TEACHER', isActive: true },
});

function present(item: Item) {
  const publicCards = (cards: Card[]) => cards.map(({ id, text }) => ({ id, text }));
  return 'options' in item ? { text: item.text, options: publicCards(item.options) } :
    { text: item.text, left: publicCards(item.left), right: publicCards(item.right) };
}

function grade(item: Item, answer: z.infer<typeof submission>): { key: string; feedback: Feedback } {
  if ('options' in item) {
    if (answer.pairs || !item.options.some(option => option.id === answer.optionId)) throw new ApiError(400, 'INVALID_REQUEST');
    const correct = item.optionId === answer.optionId;
    return { key: answer.optionId!, feedback: { correct, correctCount: Number(correct), total: 1,
      explanation: item.explanation, correctOptionId: item.optionId } };
  }
  if (!answer.pairs || answer.optionId) throw new ApiError(400, 'INVALID_REQUEST');
  const pairs = canonicalPairs(answer.pairs, item);
  if (pairs.length !== item.left.length) throw new ApiError(400, 'INVALID_PAIRS');
  const correctCount = pairs.filter(pair => item.pairs.some(expected =>
    expected.leftId === pair.leftId && expected.rightId === pair.rightId)).length;
  return { key: JSON.stringify(pairs), feedback: { correct: correctCount === item.left.length,
    correctCount, total: item.left.length, explanation: item.explanation, correctPairs: item.pairs } };
}

export function practiceRouter(db: PrismaClient) {
  const router = Router();
  const runs = new Map<string, Run>();
  const lifetime = 60 * 60_000;
  const limit = 250;
  const query = z.object({ classroomId: uuid }).strict();

  router.get('/quiz-sets', async (req, res) => {
    const { classroomId } = query.parse(req.query);
    const sets = await db.quizSet.findMany({
      where: visibleSet(res.locals.user, classroomId),
      orderBy: [{ title: 'asc' }, { id: 'asc' }],
      select: {
        id: true, title: true, topic: { select: { id: true, title: true } },
        owner: { select: { displayName: true } },
        publishedRevision: {
          select: { items: {
            where: { questionRevision: { question: { status: 'PUBLISHED' } } },
            select: { questionRevision: { select: { question: { select: { type: true } } } } }
          } }
        }
      }
    });
    const quizSets = sets.map(({ id, title, topic, owner, publishedRevision }) => {
      const counts = { MULTIPLE_CHOICE: 0, TRUE_FALSE: 0, MATCHING: 0 };
      for (const item of publishedRevision?.items ?? []) {
        const type = item.questionRevision.question.type;
        if (type === 'MULTIPLE_CHOICE' || type === 'TRUE_FALSE' || type === 'MATCHING') counts[type]++;
      }
      return { id, title, topic, teacher: owner.displayName, counts };
    });
    res.json({ quizSets, modes: practiceModes });
  });

  router.post('/runs', async (req, res) => {
    const setup = start.parse(req.body);
    const user = res.locals.user as { id: string; role: string };
    const rules = practiceModes[setup.mode];
    const set = await db.quizSet.findFirst({
      where: { ...visibleSet(user, setup.classroomId), id: setup.quizSetId },
      select: { title: true, publishedRevision: { select: { id: true, items: {
        where: { questionRevision: { question: { type: rules.type, status: 'PUBLISHED' } } },
        orderBy: { sortOrder: 'asc' },
        select: { questionRevision: { select: { content: true, answerKey: true } } }
      } } } }
    });
    if (!set?.publishedRevision) throw new ApiError(404, 'QUIZ_SET_NOT_FOUND');
    const source = set.publishedRevision.items;
    const chosen = rules.repeat ? repeatPracticeQuestions(source, rules.count) : shuffle(source).slice(0, rules.count);
    if (chosen.length !== rules.count) throw new ApiError(422, 'PRACTICE_NOT_ENOUGH_QUESTIONS');
    const items = chosen.map(({ questionRevision: { content, answerKey } }): Item => {
      if (questionProblems(content, answerKey, rules.type).length) throw new ApiError(422, 'CONTENT_INVALID');
      if (rules.type === 'MATCHING') {
        const board = boardSnapshot(content as unknown as Board, answerKey as unknown as { pairs: Pair[] });
        return { ...board.presentation, pairs: board.answerKey.pairs };
      }
      const question = content as unknown as Omit<OptionItem, 'optionId'>;
      const optionId = (answerKey as { optionId: string }).optionId;
      return { ...question, options: rules.type === 'TRUE_FALSE' ? question.options : shuffle(question.options), optionId };
    });
    const now = Date.now();
    for (const [key, run] of runs) {
      if (run.expiresAt <= now || run.userId === user.id) runs.delete(key);
    }
    if (runs.size >= limit) throw new ApiError(503, 'PRACTICE_BUSY');
    const id = randomUUID();
    runs.set(id, { userId: user.id, setup, title: set.title, revisionId: set.publishedRevision.id,
      items, replies: [], expiresAt: now + lifetime });
    res.json({ id });
  });

  function runFor(id: unknown, user: { id: string; role: string }) {
    if (user.role !== 'STUDENT') throw new ApiError(403, 'STUDENT_REQUIRED');
    const run = runs.get(uuid.parse(id));
    if (!run || run.expiresAt <= Date.now() || run.userId !== user.id) throw new ApiError(404, 'PRACTICE_RUN_NOT_FOUND');
    return run;
  }

  router.get('/runs/:id', (req, res) => {
    const run = runFor(req.params.id, res.locals.user);
    res.json({ ...run.setup, title: run.title, revisionId: run.revisionId, questions: run.items.map(present),
      feedback: run.replies.map(reply => reply.feedback) });
  });

  router.post('/runs/:id/answers', (req, res) => {
    const run = runFor(req.params.id, res.locals.user);
    const answer = submission.parse(req.body);
    const item = run.items[answer.index];
    if (!item || answer.index > run.replies.length) throw new ApiError(409, 'PRACTICE_SEQUENCE');
    const graded = grade(item, answer);
    const previous = run.replies[answer.index];
    if (previous) {
      if (previous.key !== graded.key) throw new ApiError(409, 'PRACTICE_ALREADY_ANSWERED');
      return res.json(previous.feedback);
    }
    run.replies.push(graded);
    res.json(graded.feedback);
  });

  return router;
}
