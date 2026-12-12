import React, { useEffect, useState } from 'react';
type Api = (route: string, body?: unknown) => Promise<any>;
const modeNames: Record<string, string> = {
  CLASSIC_QUIZ: 'Classic Quiz',
  TRUE_FALSE: 'Đúng / Sai',
  MATCHING_PAIRS: 'Ghép cặp',
};
const mode = (v: string) => modeNames[v] || v;
const percent = (v: number | null) => (v === null ? '—' : v.toFixed(1) + '%');
function Metrics({ rows, kind }: { rows: any[]; kind: 'mode' | 'level' | 'set' }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>
              {kind === 'mode' ? 'Minigame' : kind === 'level' ? 'Bài học' : 'Quiz Set / phiên bản'}
            </th>
            <th>Lượt hoàn thành</th>
            <th>Học sinh</th>
            <th>Lượt qua bài</th>
            <th>Accuracy TB mỗi lượt</th>
            <th>Accuracy theo tổng câu/cặp</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <th scope="row">
                {kind === 'mode' ? mode(r.mode) : r.title}
                {kind === 'level' && <small>{mode(r.mode)}</small>}
                {kind === 'set' && (
                  <small>{r.revision ? 'Phiên bản ' + r.revision : 'Nội dung cũ'}</small>
                )}
              </th>
              <td>{r.completedAttempts}</td>
              <td>{r.distinctLearners}</td>
              <td>{r.passedAttempts}</td>
              <td>{percent(r.meanAccuracy)}</td>
              <td>
                {percent(r.weightedAccuracy)}
                <small>
                  {r.correctUnits} / {r.totalUnits} câu/cặp
                </small>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p>Chưa có lượt chơi hoàn thành.</p>}
    </div>
  );
}
export function ReportsPanel({ api }: { api: Api }) {
  const [data, setData] = useState<any>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function load() {
    setBusy(true);
    setError('');
    try {
      setData(await api('/reports'));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  return (
    <section aria-label="Báo cáo học tập">
      <div className="actions">
        <h2>Báo cáo học tập</h2>
        <button disabled={busy} onClick={() => void load()}>
          Tải lại báo cáo
        </button>
      </div>
      {busy && <p role="status">Đang tải báo cáo…</p>}
      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}
      {data && (
        <>
          <p>
            {data.scope === 'SYSTEM' ? 'Toàn hệ thống' : 'Chỉ nội dung do bạn sở hữu'} · Chỉ tính
            lượt hoàn thành. Thời điểm: {new Date(data.observedAt).toLocaleString('vi-VN')}.
          </p>
          <div className="stat-grid">
            {[
              ['Học sinh có lượt hoàn thành', data.summary.distinctLearners],
              ['Lượt hoàn thành', data.summary.completedAttempts],
              ['Lượt qua bài', data.summary.passedAttempts],
              ['Accuracy TB mỗi lượt', percent(data.summary.meanAccuracy)],
            ].map(([label, value]) => (
              <article className="card" key={label}>
                <small>{label}</small>
                <strong>{value}</strong>
              </article>
            ))}
          </div>
          <section className="card">
            <h3>Nội dung đã xuất bản</h3>
            <p>
              {data.published.topics} chủ đề · {data.published.units} chương ·{' '}
              {data.published.levels} bài học · {data.published.quizSets} Quiz Set.
            </p>
            <p>
              Accuracy trung bình tính đều mỗi lượt; accuracy theo tổng câu/cặp dùng tổng số đúng
              chia tổng số câu/cặp. Matching tính từng cặp, không tính mỗi bảng như một câu.
            </p>
          </section>
          <section className="card">
            <h3>Theo minigame</h3>
            <Metrics rows={data.byMode} kind="mode" />
          </section>
          <section className="card">
            <h3>Theo bài học</h3>
            <Metrics rows={data.byLevel} kind="level" />
          </section>
          <section className="card">
            <h3>Theo phiên bản Quiz Set đã chơi</h3>
            <Metrics rows={data.byQuizSetRevision} kind="set" />
          </section>
          <section className="card">
            <h3>Câu hỏi cần xem lại</h3>
            <p>
              Ít nhất {data.difficultyMinimumAttempts} lượt trả lời trong các phiên hoàn thành;
              thống kê riêng từng phiên bản câu hỏi.
            </p>
            {!data.difficultQuestions.length ? (
              <p>Chưa đủ mẫu để xếp câu hỏi.</p>
            ) : (
              <ol>
                {data.difficultQuestions.map((q: any) => (
                  <li key={q.revisionId}>
                    <b>{q.text}</b>
                    <p>
                      {q.attempts} lượt · accuracy trung bình {percent(q.meanAccuracy)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
          {data.system && (
            <section className="card">
              <h3>Tổng quan hệ thống</h3>
              <p>
                {data.system.accounts} tài khoản · {data.system.activeGameSessions} phiên chơi đang
                mở · {data.system.completedGameSessions} phiên hoàn thành.
              </p>
              <p>
                Lỗi API kể từ khi server chạy (
                {new Date(data.system.apiErrors.startedAt).toLocaleString('vi-VN')}):{' '}
                {data.system.apiErrors.clientErrors} phản hồi 4xx ·{' '}
                {data.system.apiErrors.serverErrors} phản hồi 5xx. Bộ đếm này đặt lại khi server
                khởi động.
              </p>
            </section>
          )}
        </>
      )}
    </section>
  );
}
