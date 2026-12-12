import React, { useEffect, useState } from 'react';
import { VisualLessonPreview } from './VisualLessonPreview';

type Api = (route: string, body?: unknown) => Promise<any>;
type Fields = {
  unitId: string;
  title: string;
  description: string;
  sortOrder: number;
  gameMode: string;
};
export function CurriculumPlacement({
  api,
  topicId,
  revisionId,
  title,
}: {
  api: Api;
  topicId: string;
  revisionId: string;
  title: string;
}) {
  const [topic, setTopic] = useState<any>();
  const [levelId, setLevelId] = useState('');
  const [version, setVersion] = useState(0);
  const [fields, setFields] = useState<Fields>({
    unitId: '',
    title,
    description: '',
    sortOrder: 1,
    gameMode: 'CLASSIC_QUIZ',
  });
  const [saved, setSaved] = useState('');
  const [preview, setPreview] = useState<any>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const fingerprint = JSON.stringify({ ...fields, quizSetRevisionId: revisionId });
  const levels = topic?.units.flatMap((u: any) => u.levels) ?? [];
  const selected = levels.find((l: any) => l.id === levelId);
  async function load() {
    const content = await api('/cms/content');
    const parent = content.topics.find((t: any) => t.id === topicId);
    setTopic(parent);
    return parent;
  }
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (e) {
      setSaved('');
      setPreview(undefined);
      setError(
        'Bộ câu hỏi đã phát hành; bài học chưa được xác nhận cập nhật. ' +
          (e as Error).message +
          ' Tải lại giáo trình để kiểm tra nháp hiện có trước khi tiếp tục.',
      );
    } finally {
      setBusy(false);
    }
  }
  function newFields(
    parent: any,
    unitId = parent?.units.find((u: any) => u.status !== 'ARCHIVED')?.id ?? '',
  ) {
    const rows = parent?.units.find((u: any) => u.id === unitId)?.levels ?? [];
    setFields({
      unitId,
      title,
      description: '',
      sortOrder: Math.max(0, ...rows.map((l: any) => l.sortOrder)) + 1,
      gameMode: 'CLASSIC_QUIZ',
    });
    setLevelId('');
    setVersion(0);
    setSaved('');
    setPreview(undefined);
  }
  useEffect(() => {
    void run(async () => newFields(await load()));
  }, [topicId]);
  async function choose(id: string) {
    if (!id) {
      newFields(topic);
      return;
    }
    const draft = await api('/cms/levels/' + id + '/open-draft', {});
    setLevelId(id);
    setVersion(draft.version);
    setFields({
      unitId: draft.unitId,
      title: draft.title,
      description: draft.description,
      sortOrder: draft.sortOrder,
      gameMode: draft.gameMode,
    });
    setSaved('');
    setPreview(undefined);
  }
  return (
    <section className="card curriculum-placement" aria-label="Gắn bộ vào giáo trình">
      <h3>Gắn bộ vào giáo trình</h3>
      <p>
        Bộ câu hỏi đã được phát hành. Chọn một bài để gắn bản này; các bài khác vẫn giữ nguyên. Học
        sinh chỉ thấy bài sau khi bạn xuất bản bài.
      </p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      <fieldset disabled={busy}>
        <button
          className="secondary"
          onClick={() =>
            void run(async () => {
              const parent = await load();
              if (levelId) await choose(levelId);
              else newFields(parent);
            })
          }
        >
          Tải lại giáo trình
        </button>
        {!topic?.units.length ? (
          <p>Tạo chương trong mục Chủ đề và bài học trước khi gắn bộ.</p>
        ) : (
          <>
            <label>
              Bài học
              <select
                aria-label="Bài học"
                value={levelId}
                onChange={(e) => void run(() => choose(e.target.value))}
              >
                <option value="">Tạo bài mới</option>
                {levels
                  .filter((l: any) => l.status !== 'ARCHIVED')
                  .map((l: any) => (
                    <option value={l.id} key={l.id}>
                      {l.title} · {l.status === 'PUBLISHED' ? 'Đã xuất bản' : 'Nháp'}
                    </option>
                  ))}
              </select>
            </label>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run(async () => {
                  const body = { ...fields, quizSetRevisionId: revisionId };
                  let id = levelId;
                  if (id) {
                    const draft = await api('/cms/levels/' + id + '/draft', { ...body, version });
                    setVersion(draft.version);
                  } else {
                    const created = await api('/cms/levels', body);
                    id = created.id;
                    setLevelId(id);
                    setVersion(created.draft.version);
                  }
                  setSaved(fingerprint);
                  setPreview(undefined);
                  await load();
                  setPreview(await api('/cms/levels/' + id + '/preview'));
                  setNotice('Đã lưu/gắn nháp. Kiểm tra xem trước rồi xuất bản bài.');
                });
              }}
            >
              <label>
                Chương
                <select
                  aria-label="Chương"
                  required
                  value={fields.unitId}
                  disabled={Boolean(selected?.publishedRevisionId)}
                  onChange={(e) => setFields({ ...fields, unitId: e.target.value })}
                >
                  <option value="">Chọn chương</option>
                  {topic.units
                    .filter((u: any) => u.status !== 'ARCHIVED')
                    .map((u: any) => (
                      <option key={u.id} value={u.id}>
                        {u.title}
                        {u.status === 'PUBLISHED' ? '' : ' (chưa xuất bản)'}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Tên bài
                <input
                  required
                  maxLength={160}
                  value={fields.title}
                  onChange={(e) => setFields({ ...fields, title: e.target.value })}
                />
              </label>
              <label>
                Mô tả bài
                <textarea
                  maxLength={2000}
                  value={fields.description}
                  onChange={(e) => setFields({ ...fields, description: e.target.value })}
                />
              </label>
              <label>
                Thứ tự bài
                <input
                  type="number"
                  required
                  min={1}
                  max={10000}
                  disabled={Boolean(selected?.publishedRevisionId)}
                  value={fields.sortOrder}
                  onChange={(e) => setFields({ ...fields, sortOrder: +e.target.value })}
                />
              </label>
              <label>
                Chế độ bài
                <select
                  aria-label="Chế độ bài"
                  value={fields.gameMode}
                  onChange={(e) => setFields({ ...fields, gameMode: e.target.value })}
                >
                  <option value="CLASSIC_QUIZ">Classic Quiz</option>
                  <option value="TRUE_FALSE">Đúng / Sai</option>
                  <option value="MATCHING_PAIRS">Ghép cặp</option>
                </select>
              </label>
              {selected?.publishedRevisionId && (
                <p>Vị trí bài đã xuất bản được giữ cố định. Lượt chơi cũ giữ nguyên phiên bản.</p>
              )}
              <button>Lưu/gắn nháp và xem trước</button>
            </form>
            {saved !== fingerprint && preview && (
              <p>Bạn đã thay đổi lựa chọn. Lưu lại nháp để xem trước và xuất bản đúng bản mới.</p>
            )}
            {preview && saved === fingerprint && (
              <>
                <VisualLessonPreview preview={preview} />
                <button
                  disabled={preview.problems.length > 0}
                  onClick={() =>
                    void run(async () => {
                      await api('/cms/levels/' + levelId + '/publish', { version });
                      setSaved('');
                      setPreview(undefined);
                      const parent = await load();
                      const row = parent.units
                        .flatMap((u: any) => u.levels)
                        .find((l: any) => l.id === levelId);
                      setVersion(row.draft.version);
                      setNotice(
                        'Đã xuất bản bài với bản bộ câu hỏi đã chọn. Các bài và lượt chơi khác không thay đổi.',
                      );
                    })
                  }
                >
                  Xuất bản bài
                </button>
              </>
            )}
          </>
        )}
      </fieldset>
    </section>
  );
}
