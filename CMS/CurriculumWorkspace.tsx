import React, { useEffect, useState } from 'react';
import { MySetsPanel, type SetData } from './MySetsPanel';
import { VisualLessonPreview } from './VisualLessonPreview';

type Api = (route: string, body?: unknown) => Promise<any>;
type Editing = { set: SetData; topic: any; unit: any; level?: any };
export function CurriculumWorkspace({ api, advanced }: { api: Api; advanced: () => void }) {
  const [topics, setTopics] = useState<any[]>([]),
    [sets, setSets] = useState<SetData[]>([]);
  const [editing, setEditing] = useState<Editing>();
  const [creating, setCreating] = useState<{ topic: any; unit: any }>();
  const [title, setTitle] = useState(''),
    [createId, setCreateId] = useState(() => crypto.randomUUID());
  const [preview, setPreview] = useState<any>(),
    [mode, setMode] = useState('CLASSIC_QUIZ');
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  const [uncertain, setUncertain] = useState(false);
  const [resumeUnit, setResumeUnit] = useState('');
  async function load() {
    const [content, list] = await Promise.all([
      api('/cms/content'),
      api('/cms/my-sets?scope=curriculum'),
    ]);
    const rows = content.topics.filter(
      (t: any) => t.distribution === 'CURRICULUM' && t.status !== 'ARCHIVED',
    );
    setTopics(rows);
    setSets(list.sets);
    return rows;
  }
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void run(load);
  }, []);
  async function back() {
    setEditing(undefined);
    setCreating(undefined);
    setPreview(undefined);
    setUncertain(false);
    await load();
  }
  async function open(topic: any, unit: any, level: any) {
    const draft = await api('/cms/levels/' + level.id + '/open-draft', {});
    const p = await api('/cms/levels/' + level.id + '/preview');
    if (!p.quizSetId)
      throw new Error('Bài chưa gắn bộ câu hỏi. Mở Quản lý nâng cao để chọn nguồn câu hỏi.');
    const set = await api('/cms/my-sets/' + p.quizSetId);
    setEditing({ topic, unit, level: { ...level, draft }, set });
    setMode(draft.gameMode);
    setPreview(undefined);
    setNotice('');
    setUncertain(false);
  }
  // Preparing a preview publishes only the set, then saves a private Level draft.
  // The learner-visible Level is published solely by the final explicit button.
  async function prepare(set: SetData, gameMode = mode) {
    if (!editing || uncertain) return;
    setError('');
    setNotice('');
    setPreview(undefined);
    let updated = { ...editing, set };
    try {
      const published = await api('/cms/my-sets/' + set.id + '/publish-curriculum', {
        expectedHash: set.hash,
      });
      updated = { ...updated, set: published };
      setEditing(updated);
      const fields = {
        title: updated.level?.draft.title ?? published.title,
        description: updated.level?.draft.description ?? '',
        unitId: updated.unit.id,
        sortOrder:
          updated.level?.sortOrder ??
          Math.max(0, ...updated.unit.levels.map((l: any) => l.sortOrder)) + 1,
        gameMode,
        quizSetRevisionId: published.publishedRevisionId,
      };
      if (updated.level) {
        const draft = await api('/cms/levels/' + updated.level.id + '/draft', {
          ...fields,
          version: updated.level.draft.version,
        });
        updated = { ...updated, level: { ...updated.level, draft } };
      } else {
        // This endpoint has no client idempotency key: unknown responses must
        // return through the catalogue, where any committed draft can be found.
        setUncertain(true);
        const level = await api('/cms/levels', fields);
        updated = { ...updated, level };
        setUncertain(false);
      }
      setEditing(updated);
      setPreview(await api('/cms/levels/' + updated.level.id + '/preview'));
    } catch (e) {
      setEditing(updated);
      setError(
        'Bài học chưa được xác nhận xuất bản. ' +
          (e as Error).message +
          ' Về giáo trình và mở lại bài để kiểm tra bản nháp trước khi tiếp tục.',
      );
      throw e;
    }
  }
  const visibleUnits = (topic: any) => topic.units.filter((u: any) => u.status !== 'ARCHIVED');
  return (
    <section className="curriculum-workspace" aria-label="Soạn giáo trình">
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      <fieldset disabled={busy}>
        {!editing ? (
          <>
            <div className="mysets-heading">
              <div>
                <h2>Giáo trình</h2>
                <p>Chọn chương, thêm bài rồi soạn câu hỏi.</p>
              </div>
              <button className="secondary" onClick={() => void run(load)}>
                Tải lại giáo trình
              </button>
            </div>
            {topics.map((topic) => (
              <section className="card" key={topic.id}>
                <h3>{topic.title}</h3>
                {topic.status !== 'PUBLISHED' && (
                  <p>
                    Chủ đề chưa xuất bản. Hoàn tất trong Quản lý nâng cao trước khi xuất bản bài.
                  </p>
                )}
                {visibleUnits(topic).map((unit: any) => (
                  <article key={unit.id} className="curriculum-chapter">
                    <div className="mysets-heading">
                      <h4>{unit.title}</h4>
                      <button
                        onClick={() => {
                          setCreating({ topic, unit });
                          setTitle('');
                          setCreateId(crypto.randomUUID());
                        }}
                      >
                        Thêm bài học
                      </button>
                    </div>
                    {unit.status !== 'PUBLISHED' && <p>Chương chưa xuất bản.</p>}
                    {unit.levels
                      .filter((l: any) => l.status !== 'ARCHIVED')
                      .map((level: any) => (
                        <div className="curriculum-lesson" key={level.id}>
                          <span>
                            {level.sortOrder}. {level.title}{' '}
                            <small>{level.status === 'PUBLISHED' ? 'Đã xuất bản' : 'Nháp'}</small>
                          </span>
                          <button
                            className="secondary"
                            onClick={() => void run(() => open(topic, unit, level))}
                          >
                            Soạn câu hỏi
                          </button>
                        </div>
                      ))}
                    {!unit.levels.length && <p>Chưa có bài học.</p>}
                    {creating?.unit.id === unit.id && (
                      <form
                        className="mysets-create"
                        onSubmit={(e) => {
                          e.preventDefault();
                          void run(async () => {
                            const set = await api('/cms/my-sets', {
                              id: createId,
                              title,
                              topicId: topic.id,
                            });
                            setEditing({ topic, unit, set });
                            setCreating(undefined);
                            setMode('CLASSIC_QUIZ');
                            setNotice('');
                            setUncertain(false);
                          });
                        }}
                      >
                        <label>
                          Tên bài học
                          <input
                            autoFocus
                            required
                            maxLength={160}
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                          />
                        </label>
                        <button>Bắt đầu soạn</button>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => setCreating(undefined)}
                        >
                          Hủy
                        </button>
                      </form>
                    )}
                  </article>
                ))}
                {!visibleUnits(topic).length && (
                  <p>Tạo chương trong Quản lý nâng cao để bắt đầu.</p>
                )}
                {sets.filter((s) => s.topicId === topic.id).length > 0 && (
                  <details>
                    <summary>Bộ câu hỏi có sẵn / bản nháp chưa gắn bài</summary>
                    <label>
                      Chương để tiếp tục soạn
                      <select
                        aria-label={'Chương cho ' + topic.title}
                        value={resumeUnit}
                        onChange={(e) => setResumeUnit(e.target.value)}
                      >
                        <option value="">Chọn chương</option>
                        {visibleUnits(topic).map((u: any) => (
                          <option key={u.id} value={u.id}>
                            {u.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <p>
                      Dùng mục này để tạo bài từ bộ có sẵn. Để sửa bài đã có, chọn “Soạn câu hỏi” ở
                      trên.
                    </p>
                    {sets
                      .filter((s) => s.topicId === topic.id)
                      .map((s) => (
                        <div key={s.id} className="curriculum-lesson">
                          <span>{s.title}</span>
                          <button
                            className="secondary"
                            disabled={!visibleUnits(topic).some((u: any) => u.id === resumeUnit)}
                            onClick={() =>
                              void run(async () => {
                                setEditing({
                                  topic,
                                  unit: topic.units.find((u: any) => u.id === resumeUnit),
                                  set: await api('/cms/my-sets/' + s.id),
                                });
                                setMode('CLASSIC_QUIZ');
                                setPreview(undefined);
                                setUncertain(false);
                                setNotice('');
                              })
                            }
                          >
                            Dùng bộ này
                          </button>
                        </div>
                      ))}
                  </details>
                )}
              </section>
            ))}
            {!topics.length && (
              <p>Chưa có giáo trình. Tạo chủ đề và chương trong Quản lý nâng cao.</p>
            )}
            <button className="secondary" onClick={advanced}>
              Quản lý nâng cao
            </button>
          </>
        ) : preview ? (
          <section className="card" aria-label="Xuất bản bài học">
            <p className="eyebrow">
              {editing.topic.title} → {editing.unit.title}
            </p>
            <h2>Xem trước và xuất bản</h2>
            <p>Đã lưu nháp. Kiểm tra nội dung rồi xuất bản bài cho học sinh.</p>
            <button
              className="secondary"
              onClick={() => {
                setPreview(undefined);
                setNotice('');
              }}
            >
              Tiếp tục soạn
            </button>
            <label>
              Chế độ bài
              <select
                aria-label="Chế độ bài"
                value={mode}
                onChange={(e) => {
                  const next = e.target.value;
                  setMode(next);
                  void run(() => prepare(editing.set, next));
                }}
              >
                <option value="CLASSIC_QUIZ">Classic Quiz</option>
                <option value="TRUE_FALSE">Đúng / Sai</option>
                <option value="MATCHING_PAIRS">Ghép cặp</option>
              </select>
            </label>
            <VisualLessonPreview preview={preview} />
            <button
              disabled={preview.problems.length > 0 || uncertain}
              onClick={() =>
                void run(async () => {
                  setUncertain(true);
                  try {
                    await api('/cms/levels/' + editing.level.id + '/publish', {
                      version: preview.draft.version,
                    });
                  } catch (e) {
                    setPreview(undefined);
                    throw new Error(
                      'Chưa nhận được xác nhận xuất bản. Về giáo trình và mở lại bài để kiểm tra. ' +
                        (e as Error).message,
                    );
                  }
                  await back();
                  setNotice('Đã xuất bản bài học. Học sinh có thể tải lại giáo trình để chơi.');
                })
              }
            >
              Xuất bản bài
            </button>
          </section>
        ) : (
          <>
            <MySetsPanel
              key={editing.set.id}
              api={api}
              curriculum
              lesson={{
                set: editing.set,
                location: editing.topic.title + ' → ' + editing.unit.title,
                renamed: async (name) => {
                  if (!editing.level) return;
                  const d = editing.level.draft;
                  const draft = await api('/cms/levels/' + editing.level.id + '/draft', {
                    title: name,
                    description: d.description,
                    unitId: d.unitId,
                    sortOrder: d.sortOrder,
                    gameMode: d.gameMode,
                    quizSetRevisionId: d.quizSetRevisionId,
                    version: d.version,
                  });
                  setEditing({ ...editing, level: { ...editing.level, draft } });
                },
                back: () => void run(back),
                preview: async (set) => {
                  const types = new Set(set.questions.map((q) => q.type));
                  const next = editing.level
                    ? mode
                    : types.size === 1 && types.has('TRUE_FALSE')
                      ? 'TRUE_FALSE'
                      : types.size === 1 && types.has('MATCHING')
                        ? 'MATCHING_PAIRS'
                        : 'CLASSIC_QUIZ';
                  setMode(next);
                  setBusy(true);
                  try {
                    await prepare(set, next);
                  } finally {
                    setBusy(false);
                  }
                },
              }}
            />
            {uncertain && (
              <p role="status">
                Cần kiểm tra bản nháp sau lỗi kết nối. Chọn Về giáo trình rồi mở lại bài; không tạo
                lại ngay.
              </p>
            )}
          </>
        )}
      </fieldset>
    </section>
  );
}
