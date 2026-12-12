import test from 'node:test';
import assert from 'node:assert/strict';
import { practiceInsights } from '../src/practice-insights.js';
import { questionIssues } from '../../CMS/setReadiness.js';

test('Practice insights weight matching pairs, require five completed samples and separate incomplete attempts', () => {
  const item = (correct: number, total: number) => ({
    questionRevisionId: 'revision',
    presentation: { text: 'Question' },
    answer: { correctUnits: correct, totalUnits: total, canonicalAnswer: 'private', feedback: {} },
  });
  const run = (id: string, status: string, items: any[]) => ({
    quizSetId: 'set',
    title: 'Set',
    studentUserId: id,
    status,
    items,
  });
  const runs = [
    ...Array.from({ length: 5 }, () => run('a', 'ANSWERED', [item(1, 3)])),
    run('b', 'ACTIVE', [item(0, 3)]),
    run('c', 'ACTIVE', []),
  ];
  const value = practiceInsights(runs);
  assert.deepEqual(value.learnerIds, ['a', 'b']);
  assert.equal(value.bySet[0].learners, 2);
  assert.equal(value.bySet[0].completed, 5);
  assert.equal(value.bySet[0].correctUnits, 5);
  assert.equal(value.bySet[0].totalUnits, 15);
  assert.equal(value.difficultQuestions[0].attempts, 5);
  assert.equal(value.difficultQuestions[0].accuracy, 100 / 3);
  assert.equal(practiceInsights(runs.slice(1)).difficultQuestions.length, 0);
  assert.ok(!JSON.stringify(value).includes('private'));
});

test('Editor catches blank and Unicode duplicate answers, missing correct key and ambiguous matching', () => {
  const q = {
    type: 'MULTIPLE_CHOICE',
    content: {
      text: 'Câu hỏi',
      options: [
        { id: 'a', text: 'Có' },
        { id: 'b', text: 'Không' },
      ],
    },
    answerKey: { optionId: 'a' },
  };
  assert.deepEqual(questionIssues(q), []);
  assert.ok(questionIssues({ ...q, content: { ...q.content, text: '' } }).length);
  assert.ok(
    questionIssues({
      ...q,
      content: {
        ...q.content,
        options: [
          { id: 'a', text: 'Có' },
          { id: 'b', text: ' CÓ ' },
        ],
      },
    }).some((s) => s.includes('khác nhau')),
  );
  assert.ok(questionIssues({ ...q, answerKey: { optionId: 'c' } }).length);
  const left = [1, 2, 3].map((i) => ({ id: 'l' + i, text: String(i) })),
    right = [1, 2, 3].map((i) => ({ id: 'r' + i, text: String(i) }));
  const match = {
    type: 'MATCHING',
    content: { text: 'Ghép', left, right },
    answerKey: { pairs: left.map((l, i) => ({ leftId: l.id, rightId: right[i].id })) },
  };
  assert.deepEqual(questionIssues(match), []);
  assert.ok(
    questionIssues({
      ...match,
      answerKey: { pairs: [...match.answerKey.pairs.slice(0, 2), match.answerKey.pairs[0]] },
    }).length,
  );
});
