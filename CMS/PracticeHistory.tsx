import React, { useEffect, useState, useRef } from 'react';
type Api = (route: string, body?: unknown) => Promise<any>;
const names: Record<string, string> = {
  CLASSIC_QUIZ: 'Classic Quiz',
  TRUE_FALSE: 'Đúng / Sai',
  MATCHING_PAIRS: 'Ghép cặp',
  KNOWLEDGE_DEFENSE: 'Knowledge Defense',
  MONSTER_BRAWL: 'Monster Brawl',
};
const status: Record<string, string> = {
  ACTIVE: 'Đang trả lời',
  ANSWERED: 'Đã trả lời đủ',
  ABANDONED: 'Dừng giữa chừng',
  EXPIRED: 'Đã hết hạn',
};
export function PracticeHistory({ api, teacher = false }: { api: Api; teacher?: boolean }) {
  const [data, setData] = useState<any>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [offset, setOffset] = useState(0),
    [mode, setMode] = useState(''),
    [from, setFrom] = useState(''),
    [to, setTo] = useState('');
  const [classroomId, setClassroomId] = useState(''),
    [quizSetId, setQuizSetId] = useState('');
  const requestId = useRef(0);
  const [participation, setParticipation] = useState<any>(null);
  const [options, setOptions] = useState<any>({ classrooms: [], sets: [] });
  async function load(skip = 0) {
    const generation = ++requestId.current;
    setBusy(true);
    setError('');
    setData(null);
    setParticipation(null);
    try {
      const query = new URLSearchParams({ limit: '50', offset: String(skip) });
      if (teacher) {
        if (mode) query.set('mode', mode);
        if (classroomId) query.set('classroomId', classroomId);
        if (quizSetId) query.set('quizSetId', quizSetId);
        if (from) query.set('from', new Date(from + 'T00:00:00').toISOString());
        if (to) query.set('to', new Date(to + 'T23:59:59.999').toISOString());
      }
      const [report, room] = await Promise.all([
        api('/practice/' + (teacher ? 'reports' : 'history') + '?' + query),
        teacher && classroomId && quizSetId
          ? api('/classrooms/' + classroomId)
          : Promise.resolve(null),
      ]);
      if (generation !== requestId.current) return;
      setData({ ...report, filterFrom: from, filterTo: to });
      setOffset(skip);
      if (room)
        setParticipation({
          name: room.classroom.name,
          members: room.enrollments,
          learners: new Set(report.insights?.learnerIds ?? []),
        });
    } catch (e) {
      if (generation === requestId.current) setError((e as Error).message);
    } finally {
      if (generation === requestId.current) setBusy(false);
    }
  }
  useEffect(() => {
    let active = true;
    void load();
    if (teacher)
      void Promise.all([api('/classrooms'), api('/cms/my-sets')])
        .then(([classes, sets]) => {
          if (active) setOptions({ classrooms: classes.classrooms, sets: sets.sets });
        })
        .catch(() => {
          if (active) setError('Chưa tải được danh sách lớp/bộ. Hãy mở lại History để thử lại.');
        });
    return () => {
      active = false;
      requestId.current++;
    };
  }, []);
  return (
    <section aria-label="Lịch sử luyện tập">
      <h2>{teacher ? 'Báo cáo Chơi tự chọn' : 'Lịch sử luyện tập của tôi'}</h2>
      <p>
        Tiến trình là số lượt câu đã trả lời; câu lặp được tính riêng. Đã trả lời đủ không đồng
        nghĩa với thắng trò chơi. Điểm, sao và mở khóa giáo trình được giữ riêng.
      </p>
      {teacher && (
        <form
          className="card"
          onSubmit={(event) => {
            event.preventDefault();
            void load(0);
          }}
        >
          <fieldset disabled={busy}>
            <div className="columns">
              <label>
                Lọc theo lớp
                <select value={classroomId} onChange={(e) => setClassroomId(e.target.value)}>
                  <option value="">Tất cả lớp</option>
                  {options.classrooms.map((r: any) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Lọc theo bộ
                <select value={quizSetId} onChange={(e) => setQuizSetId(e.target.value)}>
                  <option value="">Tất cả bộ</option>
                  {options.sets.map((r: any) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="columns">
              <label>
                Minigame
                <select
                  aria-label="Minigame"
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                >
                  <option value="">Tất cả minigame</option>
                  {Object.entries(names).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Từ ngày
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </label>
              <label>
                Đến ngày
                <input
                  type="date"
                  min={from || undefined}
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </label>
            </div>
            <button>Lọc kết quả</button>
          </fieldset>
        </form>
      )}
      <button disabled={busy} onClick={() => void load(offset)}>
        {error ? 'Thử tải lại lịch sử' : 'Tải lại lịch sử'}
      </button>
      {busy && <p role="status">Đang tải lịch sử…</p>}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {data && (
        <>
          {teacher && (
            <div className="teacher-info">
              <p>
                {data.summary.completedAnswerRuns} lượt đã trả lời đủ ·{' '}
                {data.summary.distinctLearners} học sinh · Tỷ lệ đúng của lượt đủ câu:{' '}
                {data.summary.accuracy === null
                  ? 'Chưa có dữ liệu'
                  : data.summary.accuracy.toFixed(1) + '%'}
                .
              </p>
              <p>
                {data.filterFrom || data.filterTo
                  ? 'Theo khoảng ngày đã áp dụng.'
                  : 'Mặc định 30 ngày gần nhất.'}{' '}
                {data.truncated
                  ? 'Thống kê giới hạn 5.000 lượt mới nhất; thu hẹp khoảng ngày để xem đủ dữ liệu.'
                  : ''}
              </p>
            </div>
          )}
          {teacher && data.insights && (
            <section className="card practice-insights" aria-label="Gợi ý giảng dạy">
              <h3>Theo bộ câu hỏi</h3>
              <p>
                Số câu/cặp đúng tính từ lượt đã trả lời đủ; câu lặp vẫn tính riêng. Số học sinh có
                trả lời tính cả lượt đang làm.
              </p>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Bộ</th>
                      <th>Học sinh có trả lời</th>
                      <th>Lượt đủ câu</th>
                      <th>Độ chính xác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.insights.bySet.map((set: any) => (
                      <tr key={set.id}>
                        <th>{set.title}</th>
                        <td>{set.learners}</td>
                        <td>{set.completed}</td>
                        <td>
                          {set.accuracy === null
                            ? 'Chưa có dữ liệu'
                            : set.accuracy.toFixed(1) + '%'}
                          <small>
                            {set.correctUnits}/{set.totalUnits} câu/cặp
                          </small>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h3>Câu hỏi cần ôn cùng lớp</h3>
              <p>
                Chỉ các lượt đủ câu, ít nhất {data.insights.difficultyMinimumAttempts} lần trả lời
                mỗi phiên bản. Câu lặp có thể đến từ cùng học sinh; đây không phải đánh giá mức độ
                thành thạo.
              </p>
              {data.insights.difficultQuestions.length ? (
                <ul>
                  {data.insights.difficultQuestions.map((q: any) => (
                    <li key={q.revisionId}>
                      <strong>{q.text}</strong> · {q.accuracy.toFixed(1)}% đúng ({q.correctUnits}/
                      {q.totalUnits} câu/cặp, {q.attempts} lần trả lời)
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Chưa có câu trả lời sai đủ mẫu trong phạm vi này.</p>
              )}
              {participation ? (
                <>
                  <h3>Thành viên hiện tại · {participation.name}</h3>
                  {data.truncated ? (
                    <p>
                      Chưa kết luận học sinh nào thiếu bài vì báo cáo bị giới hạn. Hãy thu hẹp
                      khoảng ngày.
                    </p>
                  ) : (
                    <>
                      <p>
                        Đối chiếu danh sách lớp hiện tại với bộ câu hỏi và khoảng ngày đã lọc; không
                        kết luận chưa từng chơi.
                      </p>
                      <ul>
                        {participation.members.map((row: any) => (
                          <li key={row.student.id}>
                            {row.student.displayName} ·{' '}
                            {participation.learners.has(row.student.id)
                              ? 'Đã có câu trả lời'
                              : 'Chưa có câu trả lời trong bộ lọc'}
                          </li>
                        ))}
                      </ul>
                      {!participation.members.length && <p>Lớp chưa có thành viên.</p>}
                    </>
                  )}
                </>
              ) : (
                <p>Chọn một lớp và một bộ, rồi bấm Lọc kết quả để đối chiếu thành viên.</p>
              )}
            </section>
          )}
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Bộ / Lớp</th>
                  {teacher && <th>Học sinh</th>}
                  <th>Trò chơi</th>
                  <th>Tiến trình trả lời</th>
                  <th>Đúng / đã chấm</th>
                  <th>Trạng thái</th>
                  <th>Bắt đầu</th>
                  {!teacher && <th>Mở lượt</th>}
                </tr>
              </thead>
              <tbody>
                {data.runs.map((run: any) => (
                  <tr key={run.id}>
                    <th>
                      {run.title}
                      <small>{run.classroomName}</small>
                    </th>
                    {teacher && <td>{run.studentName}</td>}
                    <td>{names[run.mode] || run.mode}</td>
                    <td>
                      {run.answeredPrompts}/{run.totalPrompts}
                    </td>
                    <td>
                      {run.correctUnits}/{run.totalUnits}
                      <small>
                        {run.accuracy === null ? 'Chưa có dữ liệu' : run.accuracy.toFixed(1) + '%'}
                      </small>
                    </td>
                    <td>
                      {status[run.status] || run.status}
                      {run.clientOutcome && (
                        <small>
                          Trò chơi báo:{' '}
                          {run.clientOutcome === 'WON'
                            ? 'thắng'
                            : run.clientOutcome === 'LOST'
                              ? 'thua'
                              : 'dừng'}{' '}
                          (chưa xác minh)
                        </small>
                      )}
                    </td>
                    <td>{new Date(run.createdAt).toLocaleString('vi-VN')}</td>
                    {!teacher && (
                      <td className="practice-run-actions">
                        <a href={'/practice/?run=' + encodeURIComponent(run.id) + '&view=results'}>
                          Xem kết quả / ôn lại
                        </a>
                        {run.status === 'ACTIVE' &&
                          ['CLASSIC_QUIZ', 'TRUE_FALSE', 'MATCHING_PAIRS'].includes(run.mode) && (
                            <a href={'/practice/?run=' + encodeURIComponent(run.id)}>
                              Tiếp tục trả lời
                            </a>
                          )}
                        <a
                          href={
                            '/practice/?classroomId=' +
                            encodeURIComponent(run.classroomId) +
                            '&quizSetId=' +
                            encodeURIComponent(run.quizSetId)
                          }
                        >
                          Trở về bộ câu hỏi
                        </a>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data.runs.length && (
            <p>
              Chưa có lượt luyện tập trong phạm vi này. Lượt chơi trước khi bật lưu lịch sử không
              được khôi phục tự động.
            </p>
          )}
          {!teacher && (
            <p>
              Hai trò hành động chỉ lưu câu trả lời; chưa khôi phục máu, xu hoặc trạng thái trận
              đấu.
            </p>
          )}
          <div className="actions">
            <button
              disabled={busy || offset === 0}
              onClick={() => void load(Math.max(0, offset - 50))}
            >
              Trang trước
            </button>
            <span>
              {offset + 1}–{offset + data.runs.length} / {data.total} lượt
            </span>
            <button
              disabled={busy || offset + 50 >= data.total || offset + 50 > 4900}
              onClick={() => void load(offset + 50)}
            >
              Trang sau
            </button>
          </div>
        </>
      )}
    </section>
  );
}
