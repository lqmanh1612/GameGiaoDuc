import React, { useEffect, useState } from 'react';
import './entry.css';
import { TeacherSettings } from './TeacherSettings';
import { PracticeHistory } from './PracticeHistory';

export function StudentHome({
  name,
  busy,
  error,
  logout,
  api,
  updated,
  passwordChanged,
}: {
  updated: (user: any) => void;
  passwordChanged: () => void;
  name: string;
  busy: boolean;
  error: string;
  logout: () => void;
  api: (route: string, body?: unknown) => Promise<any>;
}) {
  const [historyOpen, setHistoryOpen] = useState(location.hash === '#student/history');
  useEffect(() => {
    const sync = () => setHistoryOpen(location.hash === '#student/history');
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  return (
    <div className="entry-shell">
      <header className="entry-header">
        <a className="entry-brand" href="/game/">
          <span aria-hidden="true">✦</span> tri thức<span className="entry-dot">.</span>
        </a>
        <nav aria-label="Tài khoản học sinh">
          <a href="/game/">Về học tập</a>
          <a href="#student/settings" aria-current={!historyOpen ? 'page' : undefined}>
            Tài khoản
          </a>
          <a href="#student/history" aria-current={historyOpen ? 'page' : undefined}>
            Lịch sử luyện tập
          </a>
          <span>{name}</span>
          <button className="entry-outline" disabled={busy} onClick={logout}>
            Đăng xuất
          </button>
        </nav>
      </header>
      <main className="student-home">
        <p className="entry-eyebrow">KHÔNG GIAN HỌC TẬP CỦA BẠN</p>
        <h1>{historyOpen ? 'Lịch sử luyện tập' : 'Tài khoản của bạn'}</h1>
        {error && (
          <p className="entry-error" role="alert">
            {error}
          </p>
        )}
        {historyOpen ? (
          <PracticeHistory api={api} />
        ) : (
          <TeacherSettings
            api={api}
            updated={updated}
            passwordChanged={passwordChanged}
            logout={logout}
          />
        )}
      </main>
      <footer className="entry-footer">
        <span>Tri thức · Mỗi ngày thêm một điều hay.</span>
        <a href="/game/">Về giáo trình</a>
      </footer>
    </div>
  );
}
