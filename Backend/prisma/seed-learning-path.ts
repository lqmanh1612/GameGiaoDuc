import './seed.js';
import { PrismaClient } from '@prisma/client';
import { sliceRules } from '../src/rules.js';
const db = new PrismaClient();
const ownerUserId = '00000000-0000-4000-8000-000000000001';
async function pinLevel(levelId: string, questionRevisionIds: string[]) {
  const level = await db.level.findUniqueOrThrow({ where: { id: levelId } });
  if (level.publishedRevisionId) return;
  await db.$transaction(async (tx) => {
    const set = await tx.quizSet.create({
      data: {
        id: level.id,
        topicId: level.topicId,
        ownerUserId,
        title: level.title,
        status: 'PUBLISHED',
      },
    });
    const revision = await tx.quizSetRevision.create({
      data: {
        id: level.id,
        quizSetId: set.id,
        revisionNumber: 1,
        items: {
          create: questionRevisionIds.map((questionRevisionId, i) => ({
            questionRevisionId,
            sortOrder: i + 1,
          })),
        },
      },
    });
    const version = await tx.levelRevision.create({
      data: {
        id: level.id,
        levelId: level.id,
        revisionNumber: 1,
        quizSetRevisionId: revision.id,
        gameMode: 'CLASSIC_QUIZ',
        rules: level.rules!,
      },
    });
    await tx.quizSet.update({ where: { id: set.id }, data: { publishedRevisionId: revision.id } });
    await tx.level.update({ where: { id: level.id }, data: { publishedRevisionId: version.id } });
  });
}
try {
  const legacy = await db.levelQuestion.findMany({
    where: { levelId: '20000000-0000-4000-8000-000000000001' },
    include: { question: { include: { revisions: { where: { revisionNumber: 1 } } } } },
  });
  await pinLevel(
    '20000000-0000-4000-8000-000000000001',
    legacy.map((q) => q.question.revisions[0].id),
  );
  const topicId = '11000000-0000-4000-8000-000000000001';
  const unitId = '12000000-0000-4000-8000-000000000001';
  const levelId = '21000000-0000-4000-8000-000000000001';
  await db.topic.upsert({
    where: { id: topicId },
    update: {},
    create: {
      id: topicId,
      ownerUserId,
      title: 'Khám phá phân số',
      distribution: 'CURRICULUM',
      sortOrder: -1,
      status: 'PUBLISHED',
    },
  });
  await db.unit.upsert({
    where: { id: unitId },
    update: {},
    create: {
      id: unitId,
      topicId,
      title: 'Làm quen với phân số',
      sortOrder: 1,
      status: 'PUBLISHED',
    },
  });
  await db.level.upsert({
    where: { id: levelId },
    update: {},
    create: {
      id: levelId,
      topicId,
      unitId,
      title: 'Nhận biết phân số',
      description:
        'Nhận biết tử số, mẫu số và các phần bằng nhau qua 10 câu hỏi. Đạt ít nhất 60% để hoàn thành bài.',
      sortOrder: 1,
      status: 'PUBLISHED',
      rules: { ...sliceRules, count: 10 },
    },
  });
  const content = [
    [
      'Trong phân số 3/5, tử số là số nào?',
      ['3', '5', '8', '2'],
      'a',
      'Tử số nằm phía trên dấu gạch phân số; ở đây là 3.',
    ],
    [
      'Trong phân số 2/7, mẫu số là số nào?',
      ['2', '9', '7', '5'],
      'c',
      'Mẫu số là số ở dưới dấu gạch phân số, cho biết số phần bằng nhau.',
    ],
    [
      'Một chiếc bánh chia thành 4 phần bằng nhau. Ăn 1 phần là ăn bao nhiêu chiếc bánh?',
      ['1/2', '1/4', '3/4', '4/1'],
      'b',
      'Một phần trong bốn phần bằng nhau được viết là 1/4.',
    ],
    [
      'Phân số nào biểu diễn một nửa?',
      ['1/3', '1/4', '2/3', '1/2'],
      'd',
      'Một nửa là một trong hai phần bằng nhau: 1/2.',
    ],
    [
      'Có 8 ô bằng nhau, tô màu 3 ô. Phần tô màu là phân số nào?',
      ['8/3', '3/5', '3/8', '5/8'],
      'c',
      'Tô 3 trong tổng số 8 ô nên phân số là 3/8.',
    ],
    [
      'Phân số nào bằng 1?',
      ['2/3', '4/4', '1/4', '3/4'],
      'b',
      'Khi tử số bằng mẫu số và mẫu khác 0, phân số bằng 1.',
    ],
    [
      'Phân số nào bằng 1/2?',
      ['2/4', '1/4', '3/4', '2/3'],
      'a',
      'Nhân cả tử và mẫu của 1/2 với 2 ta được 2/4.',
    ],
    [
      'Trong hai phân số 2/5 và 4/5, phân số nào lớn hơn?',
      ['2/5', 'Hai phân số bằng nhau', 'Không so sánh được', '4/5'],
      'd',
      'Cùng mẫu số dương, phân số có tử số lớn hơn sẽ lớn hơn.',
    ],
    [
      'Chia đều 1 lít nước vào 4 chai. Mỗi chai có bao nhiêu lít?',
      ['4 lít', '1/4 lít', '1/2 lít', '3/4 lít'],
      'b',
      'Một lít chia đều thành bốn phần, mỗi phần là 1/4 lít.',
    ],
    [
      'Mẫu số của một phân số có thể bằng 0 không?',
      ['Có, luôn được', 'Chỉ khi tử số bằng 0', 'Không', 'Chỉ khi tử số bằng 1'],
      'c',
      'Mẫu số phải khác 0 vì phép chia cho 0 không được xác định.',
    ],
  ] as const;
  const revisions: string[] = [];
  for (const [i, [text, options, key, explanation]] of content.entries()) {
    const id = `31000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`;
    const q = await db.question.upsert({
      where: { id },
      update: {},
      create: {
        id,
        ownerUserId,
        type: 'MULTIPLE_CHOICE',
        status: 'PUBLISHED',
        currentRevision: 1,
        revisions: {
          create: {
            revisionNumber: 1,
            content: {
              text,
              explanation,
              options: options.map((text, j) => ({ id: String.fromCharCode(97 + j), text })),
            },
            answerKey: { optionId: key },
          },
        },
      },
      include: { revisions: { where: { revisionNumber: 1 } } },
    });
    revisions.push(q.revisions[0].id);
  }
  await pinLevel(levelId, revisions);
  console.log(
    'Learning Path: one complete Classic level (10 questions), pinned revisions; prior results untouched.',
  );
} finally {
  await db.$disconnect();
}
