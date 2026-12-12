import React, { useEffect, useState } from 'react';
import { questionIssues } from './setReadiness';
import { CurriculumPlacement } from './CurriculumPlacement';
import { confirmQuizSetRemoval, quizSetRemovedNotice } from './quizSetRemoval';

type Question = { id: string; type: string; content: any; answerKey: any };
export type SetData = {
  id: string;
  title: string;
  hash: string;
  status: string;
  dedicated: boolean;
  topicId: string;
  distribution: string;
  publishedRevisionId: string | null;
  sharedClassIds: string[];
  questions: Question[];
  publishedQuestions?: Omit<Question, 'id'>[];
};
type Api = (route: string, body?: unknown) => Promise<any>;
type Class = { id: string; name: string; isActive: boolean };

function blank(type = 'MULTIPLE_CHOICE'): Question {
  const count = type === 'TRUE_FALSE' ? 2 : type === 'MATCHING' ? 3 : 4;
  const options = Array.from({ length: count }, (_, i) => ({
    id: type === 'TRUE_FALSE' ? ['true', 'false'][i] : String.fromCharCode(97 + i),
    text: type === 'TRUE_FALSE' ? ['Đúng', 'Sai'][i] : '',
  }));
  return type === 'MATCHING'
    ? {
        id: crypto.randomUUID(),
        type,
        content: {
          text: '',
          explanation: '',
          left: options.map((_, i) => ({ id: 'l' + i, text: '' })),
          right: options.map((_, i) => ({ id: 'r' + i, text: '' })),
        },
        answerKey: { pairs: options.map((_, i) => ({ leftId: 'l' + i, rightId: 'r' + i })) },
      }
    : {
        id: crypto.randomUUID(),
        type,
        content: { text: '', explanation: '', options },
        answerKey: { optionId: options[0].id },
      };
}

function payload(q: Question) {
  return {
    id: q.id,
    value: {
      type: q.type,
      ...q.content,
      explanation: q.content.explanation ?? '',
      ...(q.type === 'MATCHING'
        ? { pairs: q.answerKey.pairs }
        : { correctOptionId: q.answerKey.optionId }),
    },
  };
}

export function MySetsPanel({
  api,
  createRequest = 0,
  curriculum = false,
  lesson,
}: {
  api: Api;
  createRequest?: number;
  curriculum?: boolean;
  lesson?: {
    set: SetData;
    location: string;
    back: () => void;
    preview: (set: SetData) => Promise<void>;
    renamed?: (name: string) => Promise<void>;
  };
}) {
  const [topics, setTopics] = useState<any[]>([]);
  const [topicId, setTopicId] = useState('');
  const [placement, setPlacement] = useState(false);
  const [sets, setSets] = useState<SetData[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [current, setCurrent] = useState<SetData>();
  const [question, setQuestion] = useState<Question>(blank);
  const [dirty, setDirty] = useState(false);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [sharing, setSharing] = useState(false);
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [createId, setCreateId] = useState(() => crypto.randomUUID());

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function refresh() {
    const [list, rooms] = await Promise.all([
      api('/cms/my-sets' + (curriculum ? '?scope=curriculum' : '')),
      api(curriculum ? '/cms/content' : '/classrooms'),
    ]);
    setSets(list.sets);
    if (curriculum)
      setTopics(
        rooms.topics.filter((t: any) => t.distribution === 'CURRICULUM' && t.status !== 'ARCHIVED'),
      );
    else setClasses(rooms.classrooms.filter((room: Class) => room.isActive));
  }
  function open(set: SetData) {
    setPlacement(false);
    setCurrent(set);
    setQuestion(set.questions[0] ?? blank());
    setDirty(false);
    setSelectedClasses(set.sharedClassIds.filter((id) => classes.some((room) => room.id === id)));
    setSharing(false);
    setName(set.title);
  }
  function leave(): boolean {
    return (
      !(dirty || (current && name !== current.title)) ||
      window.confirm('Bạn có thay đổi chưa lưu. Bạn muốn bỏ thay đổi này?')
    );
  }
  async function reloadEditor() {
    if (!current || !leave()) return;
    open(await api('/cms/my-sets/' + current.id));
  }
  async function removeSet(set: SetData) {
    if (
      !confirmQuizSetRemoval(
        set.title,
        current?.id === set.id && (dirty || name !== set.title),
        set.distribution === 'CLASSROOM',
      )
    )
      return;
    await run(async () => {
      await api('/cms/quiz-sets/' + set.id + '/archive', {});
      setSets((rows) => rows.filter((row) => row.id !== set.id));
      if (current?.id === set.id) {
        setCurrent(undefined);
        setName('');
        setDirty(false);
        setSharing(false);
        setPlacement(false);
      }
      setNotice(quizSetRemovedNotice);
      if (lesson) {
        await lesson.back();
        return;
      }
      await refresh();
    });
  }
  async function saveQuestion(next: boolean) {
    if (!current) return;
    const questions = [...current.questions];
    const index = questions.findIndex((row) => row.id === question.id);
    if (index >= 0) questions[index] = question;
    else questions.push(question);
    const saved = await api('/cms/my-sets/' + current.id + '/save', {
      title: current.title,
      expectedHash: current.hash,
      questions: questions.map(payload),
    });
    setCurrent(saved);
    setQuestion(
      next ? blank(question.type) : saved.questions[index < 0 ? saved.questions.length - 1 : index],
    );
    setDirty(false);
    setSharing(false);
    setPlacement(false);
    setNotice('Đã lưu câu vào bộ.');
  }
  async function persistRows(questions: Question[]) {
    if (!current) return;
    const saved = await api('/cms/my-sets/' + current.id + '/save', {
      title: current.title,
      expectedHash: current.hash,
      questions: questions.map(payload),
    });
    open(saved);
    setNotice('Đã lưu danh sách câu.');
  }
  function updateContent(fields: any) {
    setQuestion({ ...question, content: { ...question.content, ...fields } });
    setDirty(true);
  }
  function optionsChange(index: number, text: string, side = 'options') {
    updateContent({
      [side]: question.content[side].map((row: any, i: number) =>
        i === index ? { ...row, text } : row,
      ),
    });
  }
  useEffect(() => {
    void run(refresh);
  }, []);
  useEffect(() => {
    if (lesson) open(lesson.set);
  }, [lesson?.set.id]);
  useEffect(() => {
    if (createRequest > 0) {
      setCurrent(undefined);
      setName('');
      setDirty(false);
      setSharing(false);
      setTimeout(
        () => document.querySelector<HTMLInputElement>('.mysets-create input')?.focus(),
        0,
      );
    }
  }, [createRequest]);
  useEffect(() => {
    const unsaved = dirty || Boolean(current && name !== current.title);
    const warn = (event: BeforeUnloadEvent) => {
      if (unsaved) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    const navigate = (event: MouseEvent) => {
      if (
        !unsaved ||
        !(event.target instanceof Element) ||
        !event.target.closest(
          'nav button, header button, .teacher-create, .teacher-side-bottom button, .teacher-brand',
        )
      )
        return;
      if (!window.confirm('Bạn có thay đổi chưa lưu. Bạn muốn bỏ thay đổi này?')) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', navigate, true);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('click', navigate, true);
    };
  }, [dirty, name, current]);

  const issues = questionIssues(question);
  const incomplete = current?.questions.filter((q) => questionIssues(q).length) ?? [];
  const canPublish =
    !dirty && name === current?.title && Boolean(current?.questions.length) && !incomplete.length;
  return (
    <section
      className="my-sets"
      aria-label={curriculum ? 'Bộ câu hỏi giáo trình' : 'Bộ câu hỏi của tôi'}
    >
      {error && (
        <div role="alert" className="error">
          {error}
          <button onClick={() => void run(current ? reloadEditor : refresh)}>
            {current ? 'Tải lại bộ' : 'Tải lại danh sách'}
          </button>
        </div>
      )}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <fieldset disabled={busy}>
        {!current ? (
          <>
            <div className="mysets-heading">
              <div>
                <h2>{curriculum ? 'Bộ câu hỏi giáo trình' : 'Bộ câu hỏi của tôi'}</h2>
                <p>
                  {curriculum
                    ? 'Soạn câu hỏi, phát hành bộ rồi gắn vào bài học trong giáo trình.'
                    : 'Soạn bộ câu hỏi rồi chia sẻ cho lớp để học sinh tự chọn trò.'}
                </p>
              </div>
            </div>
            <form
              className="card mysets-create"
              onSubmit={(event) => {
                event.preventDefault();
                void run(async () => {
                  const created = await api('/cms/my-sets', {
                    id: createId,
                    title: name,
                    ...(curriculum ? { topicId } : {}),
                  });
                  setCreateId(crypto.randomUUID());
                  setName('');
                  open(created);
                });
              }}
            >
              {curriculum && (
                <label>
                  Chủ đề giáo trình
                  <select
                    aria-label="Chủ đề giáo trình"
                    required
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                  >
                    <option value="">Chọn chủ đề</option>
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                        {t.status === 'PUBLISHED' ? '' : ' (chưa xuất bản)'}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {curriculum && !topics.length && (
                <p>Tạo chủ đề giáo trình trong mục Chủ đề và bài học trước.</p>
              )}
              <label>
                Tên bộ câu hỏi
                <input
                  value={name}
                  maxLength={160}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Ví dụ: Ôn tập phân số lớp 4"
                  required
                />
              </label>
              <button>Tạo bộ</button>
            </form>
            <label>
              Tìm bộ câu hỏi
              <input value={search} onChange={(event) => setSearch(event.target.value)} />
            </label>
            <div className="mysets-grid">
              {sets
                .filter((set) =>
                  set.title.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')),
                )
                .map((set) => (
                  <article className="card" key={set.id}>
                    <div className="teacher-set-cover" aria-hidden="true">
                      ▤
                      <span>
                        {set.questions.length || set.publishedQuestions?.length || 0} câu hỏi
                      </span>
                    </div>
                    <h3>{set.title}</h3>
                    <p>
                      {set.questions.length || set.publishedQuestions?.length || 0} câu ·{' '}
                      {set.status === 'PUBLISHED' ? 'Đã phát hành' : 'Bản nháp'}
                    </p>
                    <p>
                      {curriculum
                        ? (topics.find((t) => t.id === set.topicId)?.title ?? 'Chủ đề giáo trình')
                        : set.sharedClassIds.length
                          ? 'Đang chia sẻ cho ' + set.sharedClassIds.length + ' lớp'
                          : 'Chưa chia sẻ'}
                    </p>
                    {set.dedicated ? (
                      <button
                        onClick={() =>
                          void run(async () => open(await api('/cms/my-sets/' + set.id)))
                        }
                      >
                        Mở bộ
                      </button>
                    ) : (
                      <>
                        <p>
                          Bộ này đang dùng cấu trúc chủ đề hoặc lộ trình cũ. Tạo bản riêng để soạn
                          theo cách mới.
                        </p>
                        <button
                          onClick={() =>
                            void run(async () =>
                              open(
                                await api('/cms/my-sets/' + set.id + '/copy', {
                                  id: crypto.randomUUID(),
                                  expectedHash: set.hash,
                                }),
                              ),
                            )
                          }
                        >
                          Tạo bản riêng để soạn
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className="set-delete secondary"
                      aria-label={'Xóa bộ ' + set.title}
                      onClick={() => void removeSet(set)}
                    >
                      Xóa bộ
                    </button>
                  </article>
                ))}
            </div>
            {!sets.length && <p>Bạn chưa có bộ câu hỏi nào. Tạo bộ đầu tiên ở trên.</p>}
          </>
        ) : (
          <>
            <div className="mysets-heading">
              <div>
                <button
                  className="secondary"
                  onClick={() => {
                    if (leave()) {
                      if (lesson) {
                        lesson.back();
                        return;
                      }
                      void run(async () => {
                        setCurrent(undefined);
                        setName('');
                        setDirty(false);
                        await refresh();
                      });
                    }
                  }}
                >
                  {lesson ? 'Về giáo trình' : 'Về các bộ'}
                </button>
                <h2>{current.title}</h2>
                <p>
                  {current.questions.length} câu đã lưu ·{' '}
                  {curriculum
                    ? (topics.find((t) => t.id === current.topicId)?.title ?? 'Giáo trình')
                    : current.sharedClassIds.length
                      ? 'Đã chia sẻ cho ' + current.sharedClassIds.length + ' lớp'
                      : 'Chưa chia sẻ'}
                </p>
              </div>
              {lesson ? (
                <button
                  disabled={!canPublish}
                  onClick={() => void run(() => lesson.preview(current))}
                >
                  Xem trước và xuất bản
                </button>
              ) : curriculum ? (
                <button
                  disabled={!canPublish}
                  onClick={() =>
                    void run(async () => {
                      const published = await api(
                        '/cms/my-sets/' + current.id + '/publish-curriculum',
                        { expectedHash: current.hash },
                      );
                      setCurrent(published);
                      setPlacement(true);
                      setNotice(
                        'Đã phát hành bộ. Chọn bài và xuất bản bên dưới để cập nhật giáo trình.',
                      );
                    })
                  }
                >
                  Phát hành bộ và gắn giáo trình
                </button>
              ) : (
                <button
                  disabled={!canPublish}
                  onClick={() => {
                    setSharing(!sharing);
                    setSelectedClasses(
                      current.sharedClassIds.filter((id) => classes.some((room) => room.id === id)),
                    );
                  }}
                >
                  Chia sẻ cho lớp
                </button>
              )}
              <button
                type="button"
                className="set-delete secondary"
                disabled={current.status === 'ARCHIVED'}
                onClick={() => void removeSet(current)}
              >
                {current.status === 'ARCHIVED' ? 'Đã xóa' : 'Xóa bộ'}
              </button>
            </div>
            {current.status === 'ARCHIVED' && (
              <p className="editor-save-state" role="status">
                Bộ đã bị xóa khỏi danh sách đang sử dụng. Chỉ khôi phục sau khi kiểm tra nội dung và
                xuất bản lại.
              </p>
            )}
            <section className="card editor-save-state" aria-label="Trạng thái bộ câu hỏi">
              <strong>
                {dirty || name !== current.title ? 'Có thay đổi chưa lưu' : 'Bản nháp đã lưu'}
              </strong>
              <p>
                {current.publishedRevisionId
                  ? 'Bộ đã có bản phát hành. Lưu nháp không đổi câu hỏi học sinh đang thấy; bản mới chỉ áp dụng cho lượt mới sau khi xuất bản hoặc chia sẻ lại.'
                  : 'Học sinh chưa thấy bộ này. Lưu câu hỏi rồi chọn ' +
                    (curriculum ? 'Xem trước và xuất bản.' : 'Chia sẻ cho lớp.')}
              </p>
              <p>
                {current.questions.length - incomplete.length}/{current.questions.length} câu đã lưu
                đủ nội dung.
                {dirty
                  ? ' Hãy lưu câu đang sửa trước.'
                  : incomplete.length
                    ? ' Chọn các câu có dấu ⚠ để hoàn thiện.'
                    : ' Bạn có thể xem trước hoặc chia sẻ sau khi lưu.'}
              </p>
            </section>
            {lesson && (
              <p className="editor-save-state" role="status">
                {lesson.location} ·{' '}
                {dirty || name !== current.title ? 'Có thay đổi chưa lưu' : 'Đã lưu nháp'}
              </p>
            )}
            {curriculum &&
              !current.questions.length &&
              Boolean(current.publishedQuestions?.length) && (
                <section className="card">
                  <p>
                    Bộ cũ có {current.publishedQuestions!.length} câu trong bản phát hành nhưng chưa
                    có danh sách nháp trong editor. Nạp thành bản nháp riêng để soạn; bản phát hành
                    và các bài cũ vẫn giữ nguyên.
                  </p>
                  <button
                    disabled={dirty}
                    onClick={() =>
                      void run(async () => {
                        const rows = current.publishedQuestions!.map((q) => ({
                          ...q,
                          id: crypto.randomUUID(),
                        }));
                        const saved = await api('/cms/my-sets/' + current.id + '/save', {
                          title: current.title,
                          expectedHash: current.hash,
                          questions: rows.map(payload),
                        });
                        open(saved);
                        setNotice('Đã nạp các câu đã phát hành thành nháp riêng.');
                      })
                    }
                  >
                    Nạp câu từ bản phát hành
                  </button>
                </section>
              )}
            <form
              className="mysets-title"
              onSubmit={(event) => {
                event.preventDefault();
                void run(async () => {
                  const saved = await api('/cms/my-sets/' + current.id + '/save', {
                    expectedHash: current.hash,
                    title: name,
                    questions: current.questions.map(payload),
                  });
                  setCurrent(saved);
                  setPlacement(false);
                  await lesson?.renamed?.(saved.title);
                  setNotice('Đã lưu tên bộ.');
                });
              }}
            >
              <label>
                Tên bộ
                <input
                  aria-label="Tên bộ"
                  required
                  maxLength={160}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              <button disabled={dirty || name.trim() === current.title}>Lưu tên bộ</button>
            </form>
            {!curriculum && sharing && (
              <section className="card" aria-label="Chia sẻ bộ">
                <h3>Chọn lớp được học bộ này</h3>
                <p>
                  Các câu đã lưu sẽ được phát hành cùng nhau. Học sinh thấy bản mới khi mở lượt mới.
                </p>
                {classes.map((room) => (
                  <label className="mysets-check" key={room.id}>
                    <input
                      type="checkbox"
                      checked={selectedClasses.includes(room.id)}
                      onChange={(event) =>
                        setSelectedClasses(
                          event.target.checked
                            ? [...selectedClasses, room.id]
                            : selectedClasses.filter((id) => id !== room.id),
                        )
                      }
                    />
                    {room.name}
                  </label>
                ))}
                {!classes.length && <p>Tạo một lớp trong mục Lớp học để chia sẻ cho học sinh.</p>}
                <button
                  disabled={!canPublish}
                  onClick={() =>
                    void run(async () => {
                      const shared = await api('/cms/my-sets/' + current.id + '/share', {
                        expectedHash: current.hash,
                        classroomIds: selectedClasses,
                      });
                      setCurrent(shared);
                      setSharing(false);
                      setNotice(
                        selectedClasses.length
                          ? 'Đã cập nhật bộ cho các lớp đã chọn.'
                          : 'Đã gỡ bộ khỏi các lớp.',
                      );
                    })
                  }
                >
                  Lưu và chia sẻ
                </button>
                <button className="secondary" onClick={() => setSharing(false)}>
                  Đóng
                </button>
              </section>
            )}
            {curriculum &&
              placement &&
              !dirty &&
              name === current.title &&
              current.publishedRevisionId && (
                <CurriculumPlacement
                  api={api}
                  topicId={current.topicId}
                  revisionId={current.publishedRevisionId}
                  title={current.title}
                />
              )}
            <div className="mysets-editor">
              <aside className="card">
                <h3>Câu trong bộ</h3>
                <button
                  onClick={() => {
                    if (leave()) {
                      setQuestion(blank());
                      setDirty(false);
                    }
                  }}
                >
                  Thêm câu hỏi
                </button>
                <ol>
                  {current.questions.map((item, index) => (
                    <li key={item.id}>
                      <button
                        className="mysets-question"
                        aria-label={item.content.text || 'Câu chưa có nội dung'}
                        title={questionIssues(item).join(' ') || 'Đủ nội dung'}
                        aria-pressed={question.id === item.id}
                        onClick={() => {
                          if (leave()) {
                            setQuestion(structuredClone(item));
                            setDirty(false);
                          }
                        }}
                      >
                        {questionIssues(item).length ? '⚠ ' : '✓ '}
                        {item.content.text || 'Câu chưa có nội dung'}
                      </button>
                      <div className="mysets-order">
                        <button
                          disabled={index === 0 || dirty}
                          aria-label={'Đưa câu ' + (index + 1) + ' lên'}
                          onClick={() =>
                            void run(async () => {
                              const rows = [...current.questions];
                              [rows[index - 1], rows[index]] = [rows[index], rows[index - 1]];
                              await persistRows(rows);
                            })
                          }
                        >
                          Lên
                        </button>
                        <button
                          disabled={index === current.questions.length - 1 || dirty}
                          aria-label={'Đưa câu ' + (index + 1) + ' xuống'}
                          onClick={() =>
                            void run(async () => {
                              const rows = [...current.questions];
                              [rows[index], rows[index + 1]] = [rows[index + 1], rows[index]];
                              await persistRows(rows);
                            })
                          }
                        >
                          Xuống
                        </button>
                        <button
                          disabled={dirty}
                          aria-label={'Bỏ câu ' + (index + 1) + ' khỏi bộ'}
                          onClick={() =>
                            void run(() =>
                              persistRows(current.questions.filter((row) => row.id !== item.id)),
                            )
                          }
                        >
                          Bỏ
                        </button>
                      </div>
                    </li>
                  ))}
                </ol>
              </aside>
              <form
                className="card"
                onSubmit={(event) => {
                  event.preventDefault();
                  void run(() => saveQuestion(false));
                }}
              >
                <h3>
                  {current.questions.some((row) => row.id === question.id)
                    ? 'Sửa câu hỏi'
                    : 'Câu hỏi mới'}
                </h3>
                {issues.length > 0 && (
                  <div className="editor-validation" role="status">
                    <strong>Cần hoàn thiện trước khi xuất bản</strong>
                    <ul>
                      {issues.map((issue) => (
                        <li key={issue}>{issue}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <label>
                  Loại câu hỏi
                  <select
                    aria-label="Loại câu hỏi"
                    disabled={current.questions.some((row) => row.id === question.id)}
                    value={question.type}
                    onChange={(event) => {
                      setQuestion(blank(event.target.value));
                      setDirty(true);
                    }}
                  >
                    <option value="MULTIPLE_CHOICE">Trắc nghiệm</option>
                    <option value="TRUE_FALSE">Đúng / Sai</option>
                    <option value="MATCHING">Ghép cặp</option>
                  </select>
                </label>
                <label>
                  Nội dung câu hỏi
                  <textarea
                    aria-label="Nội dung câu hỏi"
                    required
                    maxLength={4000}
                    value={question.content.text}
                    onChange={(event) => updateContent({ text: event.target.value })}
                  />
                </label>
                {question.type === 'MATCHING' ? (
                  <>
                    <label>
                      Số cặp
                      <select
                        aria-label="Số cặp"
                        value={question.content.left.length}
                        onChange={(event) => {
                          const count = +event.target.value;
                          const left = Array.from(
                            { length: count },
                            (_, i) => question.content.left[i] ?? { id: 'l' + i, text: '' },
                          );
                          const right = Array.from(
                            { length: count },
                            (_, i) => question.content.right[i] ?? { id: 'r' + i, text: '' },
                          );
                          setQuestion({
                            ...question,
                            content: { ...question.content, left, right },
                            answerKey: {
                              pairs: left.map((row, i) => ({
                                leftId: row.id,
                                rightId: right[i].id,
                              })),
                            },
                          });
                          setDirty(true);
                        }}
                      >
                        {[3, 4, 5, 6].map((count) => (
                          <option key={count}>{count}</option>
                        ))}
                      </select>
                    </label>
                    <p>Mỗi hàng là một cặp đúng.</p>
                    {question.content.left.map((left: any, index: number) => (
                      <div className="matching-row" key={left.id}>
                        <label>
                          Cặp {index + 1} bên trái
                          <input
                            required
                            value={left.text}
                            maxLength={600}
                            onChange={(event) => optionsChange(index, event.target.value, 'left')}
                          />
                        </label>
                        <label>
                          Cặp {index + 1} bên phải
                          <input
                            required
                            value={question.content.right[index].text}
                            maxLength={600}
                            onChange={(event) => optionsChange(index, event.target.value, 'right')}
                          />
                        </label>
                      </div>
                    ))}
                  </>
                ) : (
                  <>
                    {question.type === 'MULTIPLE_CHOICE' && (
                      <label>
                        Số đáp án
                        <select
                          aria-label="Số đáp án"
                          value={question.content.options.length}
                          onChange={(event) => {
                            const options = Array.from(
                              { length: +event.target.value },
                              (_, i) =>
                                question.content.options[i] ?? {
                                  id: String.fromCharCode(97 + i),
                                  text: '',
                                },
                            );
                            setQuestion({
                              ...question,
                              content: { ...question.content, options },
                              answerKey: {
                                optionId: options.some(
                                  (row) => row.id === question.answerKey.optionId,
                                )
                                  ? question.answerKey.optionId
                                  : options[0].id,
                              },
                            });
                            setDirty(true);
                          }}
                        >
                          {[2, 3, 4].map((count) => (
                            <option key={count}>{count}</option>
                          ))}
                        </select>
                      </label>
                    )}
                    {question.content.options.map((option: any, index: number) => (
                      <div className="mysets-answer" key={option.id}>
                        <label>
                          <input
                            type="radio"
                            name="correct-answer"
                            aria-label={'Chọn đáp án ' + String.fromCharCode(65 + index) + ' đúng'}
                            checked={question.answerKey.optionId === option.id}
                            onChange={() => {
                              setQuestion({ ...question, answerKey: { optionId: option.id } });
                              setDirty(true);
                            }}
                          />
                          Đúng
                        </label>
                        <label>
                          Đáp án {String.fromCharCode(65 + index)}
                          <input
                            required
                            readOnly={question.type === 'TRUE_FALSE'}
                            maxLength={600}
                            value={option.text}
                            onChange={(event) => optionsChange(index, event.target.value)}
                          />
                        </label>
                      </div>
                    ))}
                  </>
                )}
                <details>
                  <summary>Giải thích (tùy chọn)</summary>
                  <label>
                    Giải thích
                    <textarea
                      aria-label="Giải thích (tùy chọn)"
                      value={question.content.explanation ?? ''}
                      maxLength={4000}
                      onChange={(event) => updateContent({ explanation: event.target.value })}
                    />
                  </label>
                </details>
                <button
                  type="button"
                  disabled={dirty || !current.questions.some((q) => q.id === question.id)}
                  onClick={() => {
                    setQuestion({ ...structuredClone(question), id: crypto.randomUUID() });
                    setDirty(true);
                  }}
                >
                  Nhân bản câu
                </button>
                <div className="actions">
                  <button>Lưu câu</button>
                  <button
                    type="button"
                    onClick={(event) => {
                      const form = event.currentTarget.form;
                      if (form?.reportValidity()) void run(() => saveQuestion(true));
                    }}
                  >
                    Lưu và thêm tiếp
                  </button>
                </div>
              </form>
            </div>
          </>
        )}
      </fieldset>
    </section>
  );
}
