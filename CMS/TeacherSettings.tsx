import React, { useEffect, useState } from 'react';
type Api = (route: string, body?: unknown) => Promise<any>;
export function TeacherSettings({
  api,
  updated,
  passwordChanged,
  logout,
}: {
  api: Api;
  updated: (user: any) => void;
  passwordChanged: () => void;
  logout: () => void;
}) {
  const [profile, setProfile] = useState<any>(null),
    [name, setName] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  const [email, setEmail] = useState(''),
    [emailPassword, setEmailPassword] = useState('');
  const [current, setCurrent] = useState(''),
    [password, setPassword] = useState(''),
    [confirmation, setConfirmation] = useState('');
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function loadProfile() {
    await run(async () => {
      const r = await api('/account');
      setProfile(r.user);
      setName(r.user.displayName);
    });
  }
  useEffect(() => {
    void loadProfile();
  }, []);
  return (
    <section className="teacher-settings">
      {error && (
        <div role="alert" className="error">
          <p>{error}</p>
          {!profile && (
            <button disabled={busy} onClick={() => void loadProfile()}>
              Thử tải lại hồ sơ
            </button>
          )}
        </div>
      )}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      {!profile ? (
        <p role="status">
          {busy
            ? 'Đang tải hồ sơ…'
            : error
              ? 'Chưa tải được hồ sơ. Bạn có thể thử lại.'
              : 'Chưa có hồ sơ.'}
        </p>
      ) : (
        <>
          <article className="card">
            <h2>Profile</h2>
            <dl>
              <dt>Tên đăng nhập</dt>
              <dd>{profile.username}</dd>
              <dt>Tên hiển thị</dt>
              <dd>{profile.displayName}</dd>
              <dt>Vai trò</dt>
              <dd>{profile.role === 'STUDENT' ? 'Học sinh' : 'Giáo viên'}</dd>
            </dl>
          </article>
          <form
            className="card"
            onSubmit={(event) => {
              event.preventDefault();
              void run(async () => {
                const r = await api('/account/profile', { displayName: name });
                setProfile(r.user);
                updated(r.user);
                setName(r.user.displayName);
                setNotice('Đã lưu tên hiển thị.');
              });
            }}
          >
            <h2>Chỉnh sửa tên hiển thị</h2>
            <fieldset disabled={busy}>
              <label>
                Tên hiển thị mới
                <input
                  required
                  maxLength={160}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              <button>Lưu tên</button>
            </fieldset>
          </form>
          <form
            className="card"
            onSubmit={(event) => {
              event.preventDefault();
              if (password !== confirmation) {
                setError('Mật khẩu xác nhận chưa khớp.');
                return;
              }
              if (new TextEncoder().encode(password).length > 72) {
                setError('Mật khẩu mới quá dài.');
                return;
              }
              void run(async () => {
                try {
                  await api('/account/password', {
                    currentPassword: current,
                    newPassword: password,
                    confirmation,
                  });
                  passwordChanged();
                } finally {
                  setCurrent('');
                  setPassword('');
                  setConfirmation('');
                }
              });
            }}
          >
            <h2>Đổi mật khẩu</h2>
            <p>
              Sau khi đổi, tất cả thiết bị sẽ được đăng xuất. Hãy đăng nhập lại bằng mật khẩu mới.
            </p>
            <fieldset disabled={busy}>
              <label>
                Mật khẩu hiện tại
                <input
                  required
                  type="password"
                  autoComplete="current-password"
                  value={current}
                  onChange={(event) => setCurrent(event.target.value)}
                />
              </label>
              <label>
                Mật khẩu mới
                <input
                  required
                  minLength={12}
                  maxLength={72}
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
              <label>
                Xác nhận mật khẩu mới
                <input
                  required
                  type="password"
                  autoComplete="new-password"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                />
              </label>
              <button>Đổi mật khẩu</button>
            </fieldset>
          </form>
        </>
      )}
      {profile && (
        <form
          className="card"
          onSubmit={(event) => {
            event.preventDefault();
            void run(async () => {
              try {
                const r = await api('/account/email', { email, currentPassword: emailPassword });
                setNotice(r.message);
              } finally {
                setEmailPassword('');
              }
            });
          }}
        >
          <h2>Email khôi phục</h2>
          <p>
            {profile.verifiedEmail
              ? 'Email đã xác minh: ' + profile.verifiedEmail
              : 'Chưa có email đã xác minh. Bạn chưa thể tự khôi phục mật khẩu.'}
          </p>
          <p>Email mới chỉ thay đổi sau khi xác minh. Sau khi xác minh, bạn cần đăng nhập lại.</p>
          <fieldset disabled={busy}>
            <label>
              Email cần xác minh
              <input
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label>
              Mật khẩu hiện tại để xác minh email
              <input
                required
                type="password"
                autoComplete="current-password"
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
              />
            </label>
            <button>Gửi liên kết xác minh</button>
          </fieldset>
        </form>
      )}
      <article className="card">
        <h2>Phiên đăng nhập</h2>
        <p>Đăng xuất khi sử dụng xong trên thiết bị dùng chung.</p>
        <button disabled={busy} onClick={logout}>
          Đăng xuất
        </button>
      </article>
    </section>
  );
}
