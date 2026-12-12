import React, { useEffect, useState } from 'react';
import { MySetsPanel } from './MySetsPanel';
import { ReportsPanel } from './ReportsPanel';
import { ClassroomsPanel } from './ClassroomsPanel';
import './teacher.css';
import { TeacherSettings } from './TeacherSettings';
import { PracticeHistory } from './PracticeHistory';
type Api = (route: string, body?: unknown) => Promise<any>;
export function TeacherWorkspace({
  user,
  api,
  topics,
  busy,
  error,
  logout,
  updated,
  passwordChanged,
}: {
  user: any;
  api: Api;
  topics: any[];
  busy: boolean;
  error: string;
  logout: () => void;
  updated: (user: any) => void;
  passwordChanged: () => void;
}) {
  const [tab, setTab] = useState('mysets');
  const [historyTab, setHistoryTab] = useState('practice');
  const [createRequest, setCreateRequest] = useState(0);
  function go(value: string) {
    setTab(value);
  }
  const titles: Record<string, string> = {
    mysets: 'My Sets',
    history: 'History',
    settings: 'Settings',
    classes: 'Lớp học',
  };
  return (
    <div className="teacher-shell">
      <aside className="teacher-sidebar">
        <a
          className="teacher-brand"
          href="#teacher/mysets"
          onClick={(event) => {
            event.preventDefault();
            go('mysets');
          }}
        >
          tri thức<span>✦</span>
        </a>
        <p className="teacher-caption">KHÔNG GIAN GIÁO VIÊN</p>
        <button
          className="teacher-create"
          onClick={() => {
            setTab('mysets');
            setCreateRequest((value) => value + 1);
          }}
        >
          ＋ Create
        </button>
        <nav aria-label="CMS giáo viên">
          {[
            ['mysets', '▤', 'My Sets'],
            ['history', '◷', 'History'],
            ['settings', '⚙', 'Settings'],
          ].map(([key, icon, label]) => (
            <button
              key={key}
              aria-current={tab === key ? 'page' : undefined}
              onClick={() => go(key)}
            >
              <span aria-hidden="true">{icon}</span>
              {label}
            </button>
          ))}
        </nav>
        <div className="teacher-side-bottom">
          <button
            aria-current={tab === 'classes' ? 'page' : undefined}
            onClick={() => go('classes')}
          >
            Quản lý lớp học ↗
          </button>
          <p>
            Soạn một lần.
            <br />
            Khám phá theo nhiều cách.
          </p>
        </div>
      </aside>
      <div className="teacher-body">
        <header className="teacher-topbar">
          <div>
            <h1>{titles[tab]}</h1>
            <p>
              {tab === 'mysets'
                ? 'Bộ câu hỏi của tôi'
                : tab === 'history'
                  ? 'Kết quả và tiến trình học tập'
                  : tab === 'settings'
                    ? 'Hồ sơ và tài khoản'
                    : 'Chia sẻ bộ câu hỏi cho học sinh'}
            </p>
          </div>
          <button className="teacher-account" onClick={() => go('settings')}>
            <span aria-hidden="true">{user.displayName.slice(0, 1).toLocaleUpperCase('vi')}</span>
            {user.displayName}⌄
          </button>
        </header>
        <main className="teacher-content">
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {tab === 'mysets' && <MySetsPanel api={api} createRequest={createRequest} />}
          {tab === 'history' && (
            <>
              <nav aria-label="Loại lịch sử">
                <button
                  aria-pressed={historyTab === 'practice'}
                  onClick={() => setHistoryTab('practice')}
                >
                  Chơi tự chọn
                </button>
                <button
                  aria-pressed={historyTab === 'official'}
                  onClick={() => setHistoryTab('official')}
                >
                  Bài học chính thức
                </button>
              </nav>
              {historyTab === 'practice' ? (
                <PracticeHistory api={api} teacher />
              ) : (
                <>
                  <SetHistory api={api} />
                  <ReportsPanel api={api} />
                </>
              )}
            </>
          )}
          {tab === 'classes' && (
            <ClassroomsPanel
              api={api}
              role={user.role}
              topics={topics}
              openSets={() => go('mysets')}
            />
          )}
          {tab === 'settings' && (
            <TeacherSettings
              api={api}
              updated={updated}
              passwordChanged={passwordChanged}
              logout={logout}
            />
          )}
        </main>
      </div>
    </div>
  );
}
function SetHistory({ api }: { api: Api }) {
  const [state, setState] = useState<any>(null),
    [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    Promise.all([api('/cms/my-sets'), api('/reports')])
      .then(([sets, reports]) => {
        if (active) setState({ sets: sets.sets, reports });
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <section className="card">
      <h2>Theo bộ câu hỏi đã tạo</h2>
      {error ? (
        <p role="alert">{error}</p>
      ) : !state ? (
        <p role="status">Đang tải thống kê…</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Bộ câu hỏi</th>
                <th>Câu hỏi</th>
                <th>Lớp chia sẻ</th>
                <th>Lượt hoàn thành chính thức</th>
                <th>Tỷ lệ đúng</th>
              </tr>
            </thead>
            <tbody>
              {state.sets.map((set: any) => {
                const rows = state.reports.byQuizSetRevision.filter(
                  (row: any) => row.id === set.id,
                );
                const attempts = rows.reduce((sum: number, r: any) => sum + r.completedAttempts, 0),
                  total = rows.reduce((sum: number, r: any) => sum + r.totalUnits, 0),
                  correct = rows.reduce((sum: number, r: any) => sum + r.correctUnits, 0);
                return (
                  <tr key={set.id}>
                    <th>{set.title}</th>
                    <td>{set.questions.length}</td>
                    <td>{set.sharedClassIds.length}</td>
                    <td>{attempts}</td>
                    <td>
                      {total ? ((100 * correct) / total).toFixed(1) + '%' : 'Chưa có dữ liệu'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!state.sets.length && <p>Bạn chưa tạo bộ câu hỏi nào.</p>}
        </div>
      )}
    </section>
  );
}
