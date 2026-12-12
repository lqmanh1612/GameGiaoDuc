import React, { useState } from 'react';

type Card = { id: string; text: string };
type Question = {
  revisionId: string;
  content: { text: string; explanation: string; options?: Card[]; left?: Card[]; right?: Card[] };
  answerKey: { optionId?: string; pairs?: { leftId: string; rightId: string }[] };
};
type Preview = {
  draft: { title: string; description: string; gameMode: string };
  problems: string[];
  availableCount: number;
  requiredCount: number;
  seconds: number;
  questions: Question[];
};

const modeNames: Record<string, string> = {
  CLASSIC_QUIZ: 'Classic Quiz',
  TRUE_FALSE: 'Đúng / Sai',
  MATCHING_PAIRS: 'Ghép cặp',
};

export function VisualLessonPreview({ preview }: { preview: Preview }) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const matching = preview.draft.gameMode === 'MATCHING_PAIRS';
  const itemName = matching ? 'bảng' : 'câu';
  const visibleIndex = Math.min(index, Math.max(0, preview.questions.length - 1));
  const question = preview.questions[visibleIndex];
  const navigate = (next: number) => {
    setIndex(next);
    setRevealed(false);
  };

  return (
    <section className="card" aria-label="Xem trước bài học">
      <h2>{preview.draft.title}</h2>
      {preview.draft.description && <p>{preview.draft.description}</p>}
      <p>
        {modeNames[preview.draft.gameMode]} · {preview.availableCount} {itemName} hợp lệ để chọn ·
        cần {preview.requiredCount} · {preview.seconds} giây/{itemName}
      </p>
      {preview.problems.length > 0 ? (
        <ul role="alert">
          {preview.problems.map((problem, i) => (
            <li key={i}>{problem}</li>
          ))}
        </ul>
      ) : (
        <p>Sẵn sàng xuất bản.</p>
      )}
      {question && (
        <div className="lesson-preview">
          <div className="lesson-preview-header">
            <strong>
              {matching ? 'Bảng' : 'Câu'} {visibleIndex + 1} / {preview.questions.length}
            </strong>
            <span>{preview.seconds} giây</span>
          </div>
          <h3>{question.content.text}</h3>
          {matching ? (
            <div className="lesson-preview-options">
              {[question.content.left ?? [], question.content.right ?? []].map((column, side) => (
                <ol key={side} aria-label={side === 0 ? 'Thẻ bên trái' : 'Thẻ bên phải'}>
                  {column.map((card) => (
                    <li key={card.id}>{card.text}</li>
                  ))}
                </ol>
              ))}
            </div>
          ) : (
            <ol className="lesson-preview-options" aria-label="Phương án">
              {(question.content.options ?? []).map((option) => (
                <li
                  key={option.id}
                  className={revealed && option.id === question.answerKey.optionId ? 'correct' : ''}
                >
                  {option.text}
                  {revealed && option.id === question.answerKey.optionId ? ' · Đáp án đúng' : ''}
                </li>
              ))}
            </ol>
          )}
          {revealed && (
            <div className="notice">
              {matching && (
                <ul>
                  {(question.answerKey.pairs ?? []).map((pair) => (
                    <li key={pair.leftId}>
                      {question.content.left?.find((card) => card.id === pair.leftId)?.text} ↔{' '}
                      {question.content.right?.find((card) => card.id === pair.rightId)?.text}
                    </li>
                  ))}
                </ul>
              )}
              {question.content.explanation && <p>{question.content.explanation}</p>}
            </div>
          )}
          <div className="actions">
            <button
              type="button"
              disabled={visibleIndex === 0}
              onClick={() => navigate(visibleIndex - 1)}
            >
              Mục trước
            </button>
            <button type="button" aria-pressed={revealed} onClick={() => setRevealed(!revealed)}>
              {revealed ? 'Ẩn đáp án' : 'Hiện đáp án'}
            </button>
            <button
              type="button"
              disabled={visibleIndex + 1 >= preview.questions.length}
              onClick={() => navigate(visibleIndex + 1)}
            >
              Mục tiếp
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
