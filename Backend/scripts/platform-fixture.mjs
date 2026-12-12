import { randomUUID } from 'node:crypto';
export async function account(api, role, displayName) {
  const credentials = { username: 'practice-' + randomUUID().slice(0, 16), password: randomUUID() };
  await api('/auth/register', { ...credentials, role, displayName }, 201);
  await api('/auth/login', credentials);
  return credentials;
}

export async function prepare(api) {
  await account(api, 'TEACHER', 'Giáo viên luyện tập');
  const topic = await api('/cms/topics', { title: 'Toán luyện tập', sortOrder: 1 });
  await api('/cms/topics/' + topic.id + '/publish', {});
  const { classroom, joinCode } = await api('/classrooms', { name: 'Lớp luyện tập QA' }, 201);
  const questionIds = [];
  for (const [type, count] of [
    ['MULTIPLE_CHOICE', 10],
    ['TRUE_FALSE', 10],
    ['MATCHING', 5],
  ]) {
    for (let i = 0; i < count; i++) {
      const options =
        type === 'TRUE_FALSE'
          ? [
              { id: 'true', text: 'Đúng' },
              { id: 'false', text: 'Sai' },
            ]
          : [
              { id: 'a', text: '4' },
              { id: 'b', text: '3' },
            ];
      const left = ['Một', 'Hai', 'Ba'].map((text, j) => ({ id: 'l' + j, text }));
      const right = ['1', '2', '3'].map((text, j) => ({ id: 'r' + j, text }));
      const fields =
        type === 'MATCHING'
          ? { left, right, pairs: left.map((row, j) => ({ leftId: row.id, rightId: right[j].id })) }
          : { options, correctOptionId: type === 'TRUE_FALSE' ? 'true' : 'a' };
      const question = await api('/cms/questions', {
        type,
        text:
          type === 'MATCHING'
            ? 'Nối chữ với số ' + (i + 1)
            : (type === 'TRUE_FALSE' ? '2 + 2 bằng 4. Mục ' : '2 + 2 bằng bao nhiêu? Mục ') +
              (i + 1),
        explanation: 'Giải thích luyện tập QA.',
        ...fields,
      });
      await api('/cms/questions/' + question.id + '/publish', { version: 1 });
      questionIds.push(question.id);
    }
  }
  const quizSet = await api('/cms/quiz-sets', {
    topicId: topic.id,
    title: 'Bộ câu hỏi giáo viên QA',
    questionIds,
  });
  const cms = await api('/cms/content');
  await api('/cms/quiz-sets/' + quizSet.id + '/publish', {
    expectedHash: cms.quizSets.find((row) => row.id === quizSet.id).draftHash,
  });
  await api('/classrooms/' + classroom.id + '/topics', { topicId: topic.id, enabled: true });
  return { classroom, joinCode, quizSet, topicId: topic.id };
}
