import React, { useState } from 'react';
type Api = (route: string, body?: unknown) => Promise<any>;
export function takeEmailLink() {
  const parts = location.hash.slice(1).split('/');
  if (parts[0] !== 'email') return null;
  const action = parts[1] === 'verify' ? 'verify' : 'reset',
    token = /^[a-f0-9]{64}$/.test(parts[2] || '') ? parts[2] : '';
  history.replaceState(null, '', '/cms/#email/' + action);
  return { action, token };
}
export function AccountRecovery({
  api,
  link,
  completed,
}: {
  api: Api;
  completed: () => void;
  link?: { action: string; token: string } | null;
}) {
  const [identifier, setIdentifier] = useState(''),
    [password, setPassword] = useState(''),
    [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [message, setMessage] = useState(''),
    [done, setDone] = useState(false);
  const verify = link?.action === 'verify';
  async function submit() {
    setBusy(true);
    setError('');
    try {
      if (link) {
        if (!link.token) throw new Error('Hãy mở lại thư gốc hoặc yêu cầu liên kết mới.');
        if (
          !verify &&
          (password !== confirmation || new TextEncoder().encode(password).length > 72)
        )
          throw new Error('Mật khẩu xác nhận chưa khớp hoặc vượt 72 byte UTF-8.');
        await api(
          verify ? '/auth/email/verify' : '/auth/password-reset/complete',
          verify
            ? { token: link.token }
            : { token: link.token, newPassword: password, confirmation },
        );
        setMessage(
          verify
            ? 'Đã xác minh email và đăng xuất các thiết bị. Hãy đăng nhập lại.'
            : 'Đã đặt lại mật khẩu và đăng xuất các thiết bị. Hãy đăng nhập bằng mật khẩu mới.',
        );
        setDone(true);
        completed();
      } else {
        const r = await api('/auth/password-reset/request', { identifier });
        setMessage(r.message);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      setPassword('');
      setConfirmation('');
    }
  }
  return (
    <main className="entry-shell">
      <section
        className="entry-form-section card"
        style={{ margin: '60px auto', maxWidth: 520, padding: 28 }}
      >
        <a className="entry-brand" href="#home">
          ✦ tri thức.
        </a>
        <h1>{link ? (verify ? 'Xác minh email' : 'Đặt lại mật khẩu') : 'Quên mật khẩu'}</h1>
        <p>
          {link
            ? 'Liên kết chỉ sử dụng một lần. Xác nhận bên dưới để hoàn tất.'
            : 'Nhập tên đăng nhập hoặc email đã xác minh. Tài khoản chưa xác minh email chưa thể khôi phục tự động.'}
        </p>
        {error && (
          <p role="alert" className="entry-error">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="entry-notice">
            {message}
          </p>
        )}
        {!done && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <fieldset disabled={busy}>
              {!link && (
                <label>
                  Tên đăng nhập hoặc email
                  <input
                    required
                    maxLength={254}
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                  />
                </label>
              )}
              {link && !verify && (
                <>
                  <label>
                    Mật khẩu mới
                    <input
                      required
                      type="password"
                      minLength={12}
                      maxLength={72}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </label>
                  <label>
                    Xác nhận mật khẩu mới
                    <input
                      required
                      type="password"
                      autoComplete="new-password"
                      value={confirmation}
                      onChange={(e) => setConfirmation(e.target.value)}
                    />
                  </label>
                </>
              )}
              <button className="entry-primary">
                {busy
                  ? 'Đang xử lý…'
                  : link
                    ? verify
                      ? 'Xác minh email'
                      : 'Đặt lại mật khẩu'
                    : 'Gửi hướng dẫn khôi phục'}
              </button>
            </fieldset>
          </form>
        )}
        <p>
          <a href="#login/student">Về đăng nhập học sinh</a> ·{' '}
          <a href="#login/teacher">Về đăng nhập giáo viên</a>
        </p>
      </section>
    </main>
  );
}
