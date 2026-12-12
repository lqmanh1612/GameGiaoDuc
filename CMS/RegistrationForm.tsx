import React, { useState } from 'react';

type Role = 'STUDENT' | 'TEACHER';
type Registration = {
  role: Role;
  username: string;
  displayName: string;
  password: string;
  email?: string;
};

export function RegistrationForm({
  initialRole,
  busy,
  submit,
}: {
  initialRole: Role;
  busy: boolean;
  submit: (registration: Registration) => Promise<void>;
}) {
  const [role, setRole] = useState(initialRole);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');

  return (
    <form
      id="cms-register"
      className="card"
      onSubmit={(event) => {
        event.preventDefault();
        setError('');
        if (password !== confirmation) {
          setError('Mật khẩu xác nhận chưa khớp.');
          return;
        }
        if (new TextEncoder().encode(password).length > 72) {
          setError('Mật khẩu vượt 72 byte UTF-8.');
          return;
        }
        void submit({
          role,
          username: username.trim(),
          displayName: displayName.trim(),
          password,
          ...(email.trim() ? { email: email.trim() } : {}),
        }).finally(() => {
          setPassword('');
          setConfirmation('');
        });
      }}
    >
      <h2>Tạo tài khoản</h2>
      <p>Giáo viên có thể dùng CMS ngay sau khi đăng nhập. Học sinh đăng nhập trong game.</p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <fieldset disabled={busy}>
        <label>
          Vai trò đăng ký
          <select
            value={role}
            onChange={(event) => {
              if (event.target.value === 'STUDENT') {
                location.assign('/game/?student=register');
                return;
              }
              setRole('TEACHER');
            }}
          >
            <option value="STUDENT">Học sinh</option>
            <option value="TEACHER">Giáo viên</option>
          </select>
        </label>
        <label>
          Tên hiển thị
          <input
            required
            maxLength={160}
            autoComplete="nickname"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
          />
        </label>
        <label>
          Tên đăng nhập mới
          <input
            required
            maxLength={80}
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </label>
        <label>
          Email khôi phục (tùy chọn)
          <input
            type="email"
            maxLength={254}
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <p>
          Chỉ email đã xác minh mới dùng để khôi phục mật khẩu. Bạn có thể bổ sung trong Settings
          sau.
        </p>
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
        <p className="form-hint">Sử dụng ít nhất 12 ký tự cho mật khẩu.</p>
        <label>
          Xác nhận mật khẩu
          <input
            required
            type="password"
            autoComplete="new-password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />
        </label>
        <button>Tạo tài khoản</button>
      </fieldset>
    </form>
  );
}
