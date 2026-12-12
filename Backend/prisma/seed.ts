import '../src/config.js';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { sliceRules } from '../src/rules.js';
const db = new PrismaClient();
const username = process.env.DEMO_USERNAME ?? 'demo';
const password = process.env.DEMO_PASSWORD;
if (!password || password.length < 12) throw new Error('Provide DEMO_PASSWORD (12+ characters).');
await db.user.upsert({
  where: { username },
  update: {},
  create: {
    username,
    passwordHash: await bcrypt.hash(password, 12),
    displayName: 'Người học demo',
  },
});
const topicId = '10000000-0000-4000-8000-000000000001';
const levelId = '20000000-0000-4000-8000-000000000001';
const ownerUserId = '00000000-0000-4000-8000-000000000001';
await db.user.upsert({
  where: { id: ownerUserId },
  update: {},
  create: {
    id: ownerUserId,
    username: '__content_migration_owner',
    passwordHash: '!disabled',
    displayName: 'Legacy content owner',
    role: 'TEACHER',
    isActive: false,
  },
});
await db.topic.upsert({
  where: { id: topicId },
  update: {},
  create: {
    id: topicId,
    ownerUserId,
    title: 'Khoa học cơ bản',
    distribution: 'CURRICULUM',
    status: 'PUBLISHED',
  },
});
await db.unit.upsert({
  where: { id: topicId },
  update: {},
  create: { id: topicId, topicId, title: 'Bài học nền tảng', sortOrder: 1, status: 'PUBLISHED' },
});
await db.level.upsert({
  where: { id: levelId },
  update: {},
  create: {
    id: levelId,
    topicId,
    unitId: topicId,
    title: 'Khám phá đầu tiên',
    sortOrder: 1,
    status: 'PUBLISHED',
    rules: sliceRules,
  },
});
const questions = [
  {
    text: 'Hành tinh nào được gọi là hành tinh đỏ?',
    options: ['Trái Đất', 'Sao Hỏa', 'Sao Kim', 'Sao Mộc'],
    key: 'b',
  },
  {
    text: 'Nước tinh khiết đóng băng ở nhiệt độ nào (áp suất thường)?',
    options: ['0°C', '10°C', '50°C', '100°C'],
    key: 'a',
  },
  {
    text: 'Cây xanh sử dụng khí nào trong quá trình quang hợp?',
    options: ['Oxy', 'Heli', 'Carbon dioxide', 'Hydro'],
    key: 'c',
  },
];
for (const [index, question] of questions.entries()) {
  const id = `30000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`;
  await db.question.upsert({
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
            text: question.text,
            options: question.options.map((text, i) => ({ id: String.fromCharCode(97 + i), text })),
          },
          answerKey: { optionId: question.key },
        },
      },
    },
  });
  await db.levelQuestion.upsert({
    where: { levelId_questionId: { levelId, questionId: id } },
    update: {},
    create: { levelId, questionId: id },
  });
}
await db.$disconnect();
console.log(
  'Published demo content and account seeded. Existing revisions/results left unchanged.',
);
