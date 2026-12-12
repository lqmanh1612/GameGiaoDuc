import React, { useEffect, useState } from 'react';
import { RegistrationForm } from './RegistrationForm';
import './entry.css';
import type { LoginPortal } from './loginPortal';

type Role = 'student' | 'teacher' | 'admin';
const copy = {
  student: [
    'Chào bạn, nhà khám phá!',
    'Chọn bộ câu hỏi của lớp và chơi minigame bạn yêu thích.',
    'Vào học thôi!',
    'Tò mò một chút. Biết thêm thật nhiều.',
  ],
  teacher: [
    'Chào thầy cô!',
    'Soạn bộ câu hỏi, chia sẻ cho lớp và đồng hành cùng học sinh.',
    'Vào CMS giáo viên',
    'Bài học từ thầy cô. Khám phá từ học trò.',
  ],
  admin: [
    'Chào Admin!',
    'Quản lý tài khoản, giáo trình và nội dung của hệ thống.',
    'Vào khu vực quản trị',
    'Sẵn sàng cho những giờ học mới.',
  ],
};
function readRoute() {
  const query = new URLSearchParams(location.search);
  const [page, option] = location.hash.slice(1).split('/');
  const role = (
    page === 'student'
      ? 'student'
      : ['student', 'teacher', 'admin'].includes(option)
        ? option
        : (query.get('portal') ?? query.get('register') ?? 'teacher')
  ) as Role;
  return {
    role: Object.hasOwn(copy, role) ? role : ('student' as Role),
    page:
      page === 'home'
        ? 'home'
        : page?.startsWith('register') ||
            page === 'cms-register' ||
            (query.has('register') && !page)
          ? 'register'
          : 'login',
  };
}
export function EntryAccess({
  busy,
  error,
  notice,
  username,
  setUsername,
  login,
  register,
}: {
  busy: boolean;
  error: string;
  notice: string;
  username: string;
  setUsername: (name: string) => void;
  login: (password: string, portal: LoginPortal) => Promise<void>;
  register: (body: {
    role: 'STUDENT' | 'TEACHER';
    username: string;
    displayName: string;
    password: string;
  }) => Promise<boolean>;
}) {
  const [route, setRoute] = useState(readRoute);
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const change = () => {
      setRoute(readRoute());
      setPassword('');
      setVisible(false);
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  const { role, page } = route;
  const registering = page === 'register' && role !== 'admin';
  const label = role === 'student' ? 'học sinh' : role === 'teacher' ? 'giáo viên' : 'Admin';
  useEffect(() => {
    document.title =
      'Tri thức · ' +
      (page === 'home'
        ? 'Học mà chơi, chơi mà nhớ'
        : (registering ? 'Đăng ký ' : 'Đăng nhập ') + label);
  }, [page, role]);
  return (
    <div className="entry-shell">
      <header className="entry-header">
        <a href="#home" className="entry-brand">
          <span aria-hidden="true">✦</span> tri thức<span className="entry-dot">.</span>
        </a>
        <nav aria-label="Điều hướng chính">
          <a href="#login/teacher">Dành cho giáo viên</a>
          <a className="entry-outline" href="#login/student">
            Đăng nhập →
          </a>
        </nav>
      </header>
      {page === 'home' ? (
        <section className="entry-hero">
          <div>
            <p className="entry-eyebrow">MỖI NGÀY THÊM MỘT ĐIỀU HAY</p>
            <h1>
              Học mà chơi.
              <br />
              <mark>Chơi mà nhớ.</mark>
            </h1>
            <p className="entry-intro">
              Khám phá kiến thức qua những câu hỏi thú vị.
              <br />
              Một bộ câu hỏi, nhiều cách để thử sức.
            </p>
            <div className="entry-actions">
              <a className="entry-primary" href="#login/student">
                Tôi là học sinh →
              </a>
              <a className="entry-outline" href="#login/teacher">
                Tôi là giáo viên
              </a>
            </div>
            <p className="entry-hint">
              Chưa có tài khoản? <a href="#register/student">Bắt đầu ngay</a>
            </p>
          </div>
          <aside className="entry-home-art">
            <img
              src="/cms/entry-owl.svg"
              alt="Cú mèo đọc sách trên hành trình khám phá kiến thức"
            />
            <span>Thử sức. Khám phá. Nhớ lâu hơn.</span>
          </aside>
        </section>
      ) : (
        <div className="entry-layout">
          <section className="entry-form-section">
            <a className="entry-back" href="#home">
              ← Về trang đầu
            </a>
            {role !== 'admin' && (
              <nav className="entry-tabs" aria-label="Chọn lối vào">
                {(['student', 'teacher'] as const).map((r) => (
                  <a
                    key={r}
                    href={'#' + (registering ? 'register' : 'login') + '/' + r}
                    aria-current={r === role ? 'page' : undefined}
                  >
                    {r === 'student' ? 'Học sinh' : 'Giáo viên'}
                  </a>
                ))}
              </nav>
            )}
            <p className="entry-eyebrow">
              {registering ? 'ĐĂNG KÝ' : 'ĐĂNG NHẬP'} {label.toLocaleUpperCase('vi')}
            </p>
            <h1>{registering ? 'Bắt đầu hành trình mới' : copy[role][0]}</h1>
            <p className="entry-intro">
              {registering
                ? 'Tạo tài khoản để bắt đầu. Giáo viên có thể dùng CMS ngay sau khi đăng nhập.'
                : copy[role][1]}
            </p>
            {role === 'student' && !registering && (
              <p className="entry-hint">
                Bạn đang đăng nhập trong trình duyệt. Nếu vừa mở từ Unity Windows hoặc Editor, hãy
                dùng cùng tài khoản học sinh; phiên đăng nhập được giữ riêng, kết quả đã lưu vẫn
                đồng bộ khi cùng máy chủ.
              </p>
            )}
            {error && (
              <p role="alert" className="entry-error">
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="entry-notice">
                {notice}
              </p>
            )}
            {registering ? (
              <RegistrationForm
                key={role}
                initialRole={role === 'teacher' ? 'TEACHER' : 'STUDENT'}
                busy={busy}
                submit={async (body) => {
                  if (await register(body))
                    location.hash = 'login/' + (body.role === 'TEACHER' ? 'teacher' : 'student');
                }}
              />
            ) : (
              <form
                id="cms-login"
                onSubmit={(event) => {
                  event.preventDefault();
                  void login(password, role.toUpperCase() as LoginPortal).finally(() =>
                    setPassword(''),
                  );
                }}
              >
                <fieldset disabled={busy}>
                  <label>
                    Tên đăng nhập
                    <input
                      required
                      maxLength={80}
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="Nhập tên đăng nhập"
                      value={username}
                      onChange={(event) => setUsername(event.target.value)}
                    />
                  </label>
                  <label>
                    Mật khẩu
                    <span className="entry-password">
                      <input
                        aria-label="Mật khẩu"
                        required
                        type={visible ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Nhập mật khẩu"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                      />
                      <button
                        type="button"
                        aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        aria-pressed={visible}
                        onClick={() => setVisible(!visible)}
                      >
                        {visible ? 'Ẩn' : 'Hiện'}
                      </button>
                    </span>
                  </label>
                  <button className="entry-primary entry-submit" disabled={busy}>
                    {busy ? 'Đang xử lý…' : copy[role][2]} <span aria-hidden="true">→</span>
                  </button>
                </fieldset>
              </form>
            )}
            {!registering && role !== 'admin' && (
              <p className="entry-hint">
                <a href="#forgot">Quên mật khẩu?</a>
              </p>
            )}
            {role !== 'admin' ? (
              <p className="entry-hint">
                {registering ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}{' '}
                <a href={'#' + (registering ? 'login' : 'register') + '/' + role}>
                  {registering ? 'Đăng nhập' : 'Tạo tài khoản'}
                </a>
              </p>
            ) : (
              <p className="entry-hint">Tài khoản Admin do đơn vị quản lý cấp.</p>
            )}
          </section>
          <aside className="entry-art">
            <span className="entry-eyebrow">BƯỚC NHỎ HÔM NAY</span>
            <img src="/cms/entry-owl.svg" alt="" />
            <h2>{copy[role][3]}</h2>
            <p>
              Mỗi bài học là một cơ hội để thử sức
              <br />
              và khám phá điều mới.
            </p>
            <div aria-hidden="true">● &nbsp; ● &nbsp; ●</div>
          </aside>
        </div>
      )}
      <footer className="entry-footer">
        <span>Tri thức · Mỗi ngày thêm một điều hay.</span>
        <a href="#login/admin">Dành cho Admin ↗</a>
      </footer>
    </div>
  );
}
