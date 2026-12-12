import React, { useEffect, useState } from 'react';

type Api = (path: string, body?: unknown) => Promise<any>;
type Classroom = { id: string; name: string; isActive: boolean };
type Topic = {
  id: string;
  title: string;
  status: string;
  distribution?: string;
  ownerUserId: string;
};
type Details = {
  classroom: Classroom & { hasJoinCode: boolean; ownerUserId: string };
  memberCount: number;
  enrollments: { student: { id: string; displayName: string } }[];
  topics: Topic[];
  quizSets: { id: string; title: string; questionCount: number }[];
  report: {
    completedAttempts: number;
    learnersWithCompletedAttempts: number;
    averageAccuracy: number | null;
  };
};

export function ClassroomsPanel({
  api,
  role,
  topics,
  openSets,
}: {
  api: Api;
  role: string;
  topics: Topic[];
  openSets?: () => void;
}) {
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [detail, setDetail] = useState<Details>();
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('');
  const [invite, setInvite] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const path = detail ? '/classrooms/' + detail.classroom.id : '';

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function refreshList() {
    setClasses((await api('/classrooms')).classrooms);
  }
  async function open(id: string) {
    setDetail(await api('/classrooms/' + id));
  }
  async function mutate(suffix: string, payload: unknown) {
    const response = await api(path + suffix, payload);
    if (suffix === '/code' || suffix === '/close') setInvite(response.joinCode ?? '');
    setConfirmation('');
    await open(detail!.classroom.id);
    if (suffix === '/close') await refreshList();
  }
  useEffect(() => {
    void run(refreshList);
  }, []);
  const attached = new Set(detail?.topics.map((item) => item.id));
  const eligible = topics.filter(
    (item) =>
      item.distribution === 'CLASSROOM' &&
      item.status === 'PUBLISHED' &&
      !attached.has(item.id) &&
      (role === 'TEACHER' || item.ownerUserId === detail?.classroom.ownerUserId),
  );

  return (
    <section aria-label="Quản lý lớp">
      <h2>Lớp học</h2>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <fieldset disabled={busy}>
        <div className="columns">
          <section className="card">
            <h3>{role === 'TEACHER' ? 'Lớp của bạn' : 'Lớp trong hệ thống'}</h3>
            {!classes.length && <p>Chưa có lớp.</p>}
            <ul>
              {classes.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={detail?.classroom.id === item.id}
                    onClick={() =>
                      void run(async () => {
                        setInvite('');
                        setTopic('');
                        setConfirmation('');
                        await open(item.id);
                      })
                    }
                  >
                    {item.name}
                  </button>{' '}
                  {item.isActive ? '' : 'Đã đóng'}
                </li>
              ))}
            </ul>
            {role === 'TEACHER' && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void run(async () => {
                    const created = await api('/classrooms', { name });
                    setInvite(created.joinCode);
                    setName('');
                    setTopic('');
                    setConfirmation('');
                    await open(created.classroom.id);
                    await refreshList();
                  });
                }}
              >
                <label>
                  Tên lớp
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                    maxLength={120}
                  />
                </label>
                <button>Tạo lớp</button>
              </form>
            )}
          </section>
          {detail && (
            <section className="card">
              <h3>{detail.classroom.name}</h3>
              {invite && (
                <div role="status" className="notice">
                  Mã lớp <strong data-testid="join-code">{invite}</strong>. Hãy lưu mã để chia sẻ
                  với học sinh.
                </div>
              )}
              <p>
                {detail.classroom.isActive
                  ? detail.classroom.hasJoinCode
                    ? 'Mã tham gia đang bật.'
                    : 'Mã tham gia đang tắt.'
                  : 'Lớp đã đóng.'}
              </p>
              {detail.classroom.isActive && (
                <div className="actions">
                  <button
                    type="button"
                    onClick={() => void run(() => mutate('/code', { enabled: true }))}
                  >
                    Tạo mã mới
                  </button>
                  <button
                    type="button"
                    disabled={!detail.classroom.hasJoinCode}
                    onClick={() => void run(() => mutate('/code', { enabled: false }))}
                  >
                    Tắt mã
                  </button>
                  <button type="button" onClick={() => setConfirmation('close')}>
                    Đóng lớp
                  </button>
                </div>
              )}
              {role === 'TEACHER' && (
                <section aria-label="Bộ câu hỏi đã chia sẻ">
                  <h4>Bộ câu hỏi đã chia sẻ</h4>
                  {!detail.quizSets?.length && <p>Chưa có bộ câu hỏi đã phát hành cho lớp này.</p>}
                  <ul>
                    {detail.quizSets?.map((set) => (
                      <li key={set.id}>
                        {set.title} · {set.questionCount} câu
                      </li>
                    ))}
                  </ul>
                  <button type="button" onClick={openSets}>
                    Quản lý bộ câu hỏi
                  </button>
                </section>
              )}
              {role === 'ADMIN' && (
                <>
                  <h4>Chủ đề chia sẻ</h4>
                  {!detail.topics.length && <p>Chưa gắn chủ đề nào.</p>}
                  <ul>
                    {detail.topics.map((item) => (
                      <li key={item.id}>
                        {item.title}{' '}
                        <button
                          type="button"
                          onClick={() =>
                            void run(() => mutate('/topics', { topicId: item.id, enabled: false }))
                          }
                        >
                          Bỏ chia sẻ
                        </button>
                      </li>
                    ))}
                  </ul>
                  {detail.classroom.isActive && (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        void run(async () => {
                          await mutate('/topics', { topicId: topic, enabled: true });
                          setTopic('');
                        });
                      }}
                    >
                      <label>
                        Chủ đề đã xuất bản
                        <select
                          value={topic}
                          onChange={(event) => setTopic(event.target.value)}
                          required
                        >
                          <option value="">Chọn chủ đề</option>
                          {eligible.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.title}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button disabled={!topic}>Gắn vào lớp</button>
                    </form>
                  )}
                </>
              )}
              <h4>Thành viên ({detail.memberCount})</h4>
              <ul>
                {detail.enrollments.map(({ student }) => (
                  <li key={student.id}>
                    {student.displayName}{' '}
                    <button type="button" onClick={() => setConfirmation(student.id)}>
                      Gỡ khỏi lớp
                    </button>
                  </li>
                ))}
              </ul>
              {confirmation && (
                <div className="notice">
                  <p>
                    {confirmation === 'close'
                      ? 'Đóng lớp sẽ dừng lượt chơi mới.'
                      : 'Gỡ thành viên sẽ thu hồi quyền vào bài của lớp.'}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      void run(() =>
                        mutate(
                          confirmation === 'close'
                            ? '/close'
                            : '/members/' + confirmation + '/remove',
                          {},
                        ),
                      )
                    }
                  >
                    Xác nhận
                  </button>
                  <button type="button" onClick={() => setConfirmation('')}>
                    Quay lại
                  </button>
                </div>
              )}
              <h4>Kết quả bài học chính thức trong lớp</h4>
              <p>Kết quả Chơi tự chọn được xem riêng trong History → Chơi tự chọn.</p>
              <p>
                Lượt hoàn thành:{' '}
                <strong data-testid="completed-attempts">{detail.report.completedAttempts}</strong>{' '}
                · Học sinh có lượt hoàn thành: {detail.report.learnersWithCompletedAttempts}
              </p>
              <p>
                Tỷ lệ đúng trung bình:{' '}
                {detail.report.averageAccuracy === null
                  ? 'Chưa có kết quả'
                  : detail.report.averageAccuracy.toLocaleString('vi-VN', {
                      maximumFractionDigits: 1,
                    }) + '%'}
              </p>
              <button type="button" onClick={() => void run(() => open(detail.classroom.id))}>
                Tải lại lớp
              </button>
            </section>
          )}
        </div>
      </fieldset>
    </section>
  );
}
