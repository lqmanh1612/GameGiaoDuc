import { Prisma } from '@prisma/client';
import { rulesSchema } from './rules.js';
import { typeForMode } from './content.js';

export async function publishedPath(
  db: Prisma.TransactionClient,
  userId: string,
  topicId?: string,
  scope?: Prisma.TopicWhereInput,
) {
  const levels = await db.level.findMany({
    where: {
      ...(topicId ? { topicId } : {}),
      status: 'PUBLISHED',
      topic: scope ?? { status: 'PUBLISHED' },
      unit: { status: 'PUBLISHED' },
      publishedRevisionId: { not: null },
    },
    orderBy: [
      { topic: { sortOrder: 'asc' } },
      { topicId: 'asc' },
      { unit: { sortOrder: 'asc' } },
      { sortOrder: 'asc' },
    ],
    include: {
      unit: true,
      publishedRevision: {
        include: {
          quizSetRevision: {
            include: {
              quizSet: true,
              items: {
                orderBy: { sortOrder: 'asc' },
                select: {
                  questionRevision: {
                    select: { question: { select: { type: true, status: true } } },
                  },
                },
              },
            },
          },
        },
      },
      progress: { where: { userId } },
      modeBests: { where: { userId } },
    },
  });
  const previous = new Map<string, (typeof levels)[number]>();
  return levels.map((level) => {
    const prior = previous.get(level.topicId);
    previous.set(level.topicId, level);
    const progress = level.progress[0];
    const revision = level.publishedRevision!;
    const rules = rulesSchema.parse(revision.rules);
    const isUnlocked = !prior || !!progress?.isUnlocked || (prior.progress[0]?.bestStars || 0) >= 1;
    const completed = (progress?.bestStars || 0) >= 1;
    const supported =
      typeForMode(revision.gameMode) !== null &&
      (revision.gameMode === 'MATCHING_PAIRS' ? rules.version === 2 : rules.version === 1);
    const selectedQuestions = revision.quizSetRevision.items
      .filter((i) => i.questionRevision.question.type === typeForMode(revision.gameMode))
      .slice(0, rules.count);
    const available =
      supported &&
      revision.quizSetRevision.quizSet.status === 'PUBLISHED' &&
      selectedQuestions.every((i) => i.questionRevision.question.status === 'PUBLISHED');
    return {
      id: level.id,
      topicId: level.topicId,
      unitId: level.unitId,
      title: level.title,
      description: level.description,
      order: level.sortOrder,
      gameMode: revision.gameMode,
      levelRevisionId: revision.id,
      count: rules.count,
      seconds: rules.seconds,
      passPercent: rules.pass,
      isUnlocked,
      completed,
      available,
      bestStars: progress?.bestStars || 0,
      bestScore: level.modeBests.find((b) => b.mode === revision.gameMode)?.bestScore || 0,
      state: !available ? 'DISABLED' : completed ? 'COMPLETED' : isUnlocked ? 'CURRENT' : 'LOCKED',
      reason: !supported
        ? 'Phiên bản game chưa hỗ trợ bài này.'
        : !available
          ? 'Nội dung tạm ngừng phát hành.'
          : !isUnlocked
            ? 'Hoàn thành bài trước để mở khóa.'
            : '',
    };
  });
}
