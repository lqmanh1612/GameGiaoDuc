import { randomInt, randomUUID } from 'node:crypto';
import { ApiError } from './errors.js';
import { scoreUnits, type Rules } from './rules.js';
export type Card = { id: string; text: string };
export type Pair = { leftId: string; rightId: string };
export type Board = { text: string; explanation: string; left: Card[]; right: Card[] };
export function boardProblems(content: any, key: any) {
  const problems: string[] = [];
  const left = Array.isArray(content?.left) ? content.left : [],
    right = Array.isArray(content?.right) ? content.right : [],
    pairs = Array.isArray(key?.pairs) ? key.pairs : [];
  if (typeof content?.text !== 'string' || !content.text.trim())
    problems.push('Bảng chưa có nội dung.');
  if (left.length < 3 || left.length > 6 || right.length !== left.length)
    problems.push('Matching cần 3–6 thẻ mỗi bên và số lượng hai bên bằng nhau.');
  for (const side of [left, right]) {
    if (
      side.some(
        (c: any) =>
          typeof c?.id !== 'string' || !c.id || typeof c?.text !== 'string' || !c.text.trim(),
      )
    )
      problems.push('Thẻ phải có ID và nội dung không rỗng.');
    if (new Set(side.map((c: any) => c?.id)).size !== side.length)
      problems.push('ID thẻ trong một cột bị trùng.');
    if (
      new Set(
        side.map((c: any) =>
          String(c?.text || '')
            .normalize('NFC')
            .trim()
            .toLocaleLowerCase('vi'),
        ),
      ).size !== side.length
    )
      problems.push('Nội dung thẻ trong một cột phải khác nhau.');
  }
  if (
    pairs.length !== left.length ||
    new Set(pairs.map((p: any) => p?.leftId)).size !== pairs.length ||
    new Set(pairs.map((p: any) => p?.rightId)).size !== pairs.length ||
    pairs.some(
      (p: any) =>
        !left.some((c: any) => c?.id === p?.leftId) ||
        !right.some((c: any) => c?.id === p?.rightId),
    )
  )
    problems.push('Đáp án Matching phải ghép đầy đủ một-một giữa hai cột.');
  return problems;
}
function shuffle<T>(source: T[]) {
  const values = [...source];
  for (let i = values.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}
export function boardSnapshot(content: Board, key: { pairs: Pair[] }) {
  if (boardProblems(content, key).length)
    throw new ApiError(422, 'CONTENT_INVALID', ['Bảng Matching không hợp lệ.']);
  const left = new Map(content.left.map((c) => [c.id, randomUUID()])),
    right = new Map(content.right.map((c) => [c.id, randomUUID()]));
  return {
    presentation: {
      ...content,
      left: shuffle(content.left.map((c) => ({ ...c, id: left.get(c.id)! }))),
      right: shuffle(content.right.map((c) => ({ ...c, id: right.get(c.id)! }))),
    },
    answerKey: {
      pairs: key.pairs.map((p) => ({
        leftId: left.get(p.leftId)!,
        rightId: right.get(p.rightId)!,
      })),
    },
  };
}
export function canonicalPairs(pairs: Pair[], board: Board) {
  if (
    pairs.length > board.left.length ||
    new Set(pairs.map((p) => p.leftId)).size !== pairs.length ||
    new Set(pairs.map((p) => p.rightId)).size !== pairs.length ||
    pairs.some(
      (p) =>
        !board.left.some((c) => c.id === p.leftId) || !board.right.some((c) => c.id === p.rightId),
    )
  )
    throw new ApiError(400, 'INVALID_PAIRS');
  return pairs
    .map((p) => ({ leftId: p.leftId, rightId: p.rightId }))
    .sort((a, b) => a.leftId.localeCompare(b.leftId));
}
export function evaluateBoard(
  board: Board,
  key: { pairs: Pair[] },
  pairs: Pair[],
  streak: number,
  remainingMs: number,
  rules: Rules,
) {
  if (rules.version !== 2) throw new ApiError(409, 'MATCHING_RULES_REQUIRED');
  pairs = canonicalPairs(pairs, board);
  const accepted = remainingMs >= -rules.matchingGraceMs,
    totalPairs = board.left.length;
  const correctPairs = accepted
    ? pairs.filter((p) => key.pairs.some((k) => k.leftId === p.leftId && k.rightId === p.rightId))
        .length
    : 0;
  const scored = scoreUnits(correctPairs, totalPairs, streak, Math.max(0, remainingMs), rules);
  return {
    correct: correctPairs === totalPairs,
    timedOut: remainingMs <= 0,
    correctPairs,
    totalPairs,
    acceptedWithinGrace: accepted,
    awardedScore: scored.score,
    speedBonus: correctPairs ? scored.speed : 0,
    comboBonus: correctPairs ? scored.combo : 0,
    streak: scored.streak,
    correctMappings: key.pairs,
    correctAnswer: `${correctPairs} / ${totalPairs} cặp đúng`,
    explanation: board.explanation || '',
  };
}
