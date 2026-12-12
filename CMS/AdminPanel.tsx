import React, { useEffect, useState } from 'react';
type Api = (route: string, body?: unknown) => Promise<any>;
const roles = [
  ['STUDENT', 'Học sinh'],
  ['TEACHER', 'Giáo viên'],
  ['ADMIN', 'Quản trị viên'],
];
function UserRow({
  user,
  self,
  save,
}: {
  user: any;
  self: boolean;
  save: (body: any) => Promise<void>;
}) {
  const [role, setRole] = useState(user.role),
    [active, setActive] = useState(user.isActive);
  useEffect(() => {
    setRole(user.role);
    setActive(user.isActive);
  }, [user.role, user.isActive]);
  return (
    <tr>
      <th scope="row">
        {user.username}
        <small>
          {user.displayName}
          {self ? ' · Tài khoản hiện tại' : ''}
        </small>
      </th>
      <td>
        <select
          aria-label={'Quyền ' + user.username}
          value={role}
          disabled={self}
          onChange={(e) => setRole(e.target.value)}
        >
          {roles.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </td>
      <td>
        <label>
          <input
            aria-label={'Hoạt động ' + user.username}
            type="checkbox"
            checked={active}
            disabled={self}
            onChange={(e) => setActive(e.target.checked)}
          />{' '}
          Hoạt động
        </label>
      </td>
      <td>
        <button
          disabled={self || (role === user.role && active === user.isActive)}
          onClick={() =>
            void save({
              role,
              isActive: active,
              expectedRole: user.role,
              expectedActive: user.isActive,
            })
          }
        >
          Lưu tài khoản {user.username}
        </button>
      </td>
    </tr>
  );
}
export function AdminPanel({
  api,
  actorId,
  content,
  refresh,
}: {
  api: Api;
  actorId: string;
  content: any;
  refresh: () => Promise<any>;
}) {
  const [users, setUsers] = useState<any[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  const [username, setUsername] = useState(''),
    [displayName, setDisplayName] = useState(''),
    [password, setPassword] = useState(''),
    [role, setRole] = useState('STUDENT'),
    [kind, setKind] = useState('Topic'),
    [selected, setSelected] = useState('');
  async function load() {
    setUsers((await api('/admin/users')).users);
  }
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
  useEffect(() => {
    void run(load);
  }, []);
  const entries =
    kind === 'Topic'
      ? content.topics
      : kind === 'Unit'
        ? content.topics.flatMap((t: any) => t.units)
        : kind === 'Level'
          ? content.topics.flatMap((t: any) => t.units.flatMap((u: any) => u.levels))
          : kind === 'QuizSet'
            ? content.quizSets
            : content.questions;
  const row = entries.find((r: any) => r.id === selected);
  return (
    <section aria-label="Quản trị hệ thống">
      <h2>Quản trị hệ thống</h2>
      {busy && <p role="status">Đang xử lý quản trị…</p>}
      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="notice">
          {notice}
        </div>
      )}
      <fieldset disabled={busy}>
        <div className="columns">
          <form
            className="card"
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                try {
                  await api('/admin/users', { username, displayName, password, role });
                  setUsername('');
                  setDisplayName('');
                  await load();
                  setNotice('Đã cấp tài khoản. Chuyển mật khẩu cho đúng người qua kênh riêng.');
                } finally {
                  setPassword('');
                }
              });
            }}
          >
            <h3>Cấp tài khoản</h3>
            <label>
              Tên đăng nhập
              <input
                aria-label="Tên đăng nhập mới"
                value={username}
                maxLength={80}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="off"
              />
            </label>
            <label>
              Tên hiển thị
              <input
                aria-label="Tên hiển thị mới"
                value={displayName}
                maxLength={160}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            </label>
            <label>
              Mật khẩu ban đầu
              <input
                aria-label="Mật khẩu ban đầu"
                type="password"
                value={password}
                minLength={12}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </label>
            <p>
              Ít nhất 12 ký tự, tối đa 72 byte UTF-8. Học sinh và giáo viên cũng có thể tự đăng ký.
            </p>
            <label>
              Quyền ban đầu
              <select
                aria-label="Quyền ban đầu"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                {roles.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <button>Cấp tài khoản mới</button>
          </form>
          <section className="card">
            <h3>Ẩn nội dung</h3>
            <p>
              Ngăn lượt chơi mới. Phiên đã bắt đầu, lịch sử, điểm và tiến độ được giữ. Muốn phát
              hành lại, dùng quy trình xuất bản có kiểm tra trong phần soạn nội dung.
            </p>
            <label>
              Loại nội dung
              <select
                aria-label="Loại nội dung quản trị"
                value={kind}
                onChange={(e) => {
                  setKind(e.target.value);
                  setSelected('');
                }}
              >
                {[
                  ['Topic', 'Chủ đề'],
                  ['Unit', 'Chương'],
                  ['Level', 'Bài học'],
                  ['QuizSet', 'Quiz Set'],
                  ['Question', 'Câu hỏi'],
                ].map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Nội dung cần ẩn
              <select
                aria-label="Nội dung cần ẩn"
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              >
                <option value="">Chọn nội dung</option>
                {entries.map((r: any) => (
                  <option key={r.id} value={r.id}>
                    {r.title ||
                      r.draft?.content.text ||
                      r.revisions?.[0]?.content.text ||
                      'Chưa đặt tên'}{' '}
                    · {r.status}
                  </option>
                ))}
              </select>
            </label>
            <button
              disabled={!row || row.status === 'ARCHIVED'}
              onClick={() =>
                void run(async () => {
                  await api('/admin/moderation', { kind, id: row.id, expectedStatus: row.status });
                  await refresh();
                  setNotice('Đã ẩn nội dung; lịch sử và phiên đang chơi được giữ.');
                })
              }
            >
              Ẩn nội dung đã chọn
            </button>
          </section>
        </div>
        <section className="card">
          <h3>Tài khoản và quyền</h3>
          <p>
            Đổi quyền hoặc trạng thái sẽ đăng xuất các phiên của tài khoản đó. Không thể tự khóa
            hoặc tự đổi quyền; cần quản trị viên khác thực hiện.
          </p>
          <button onClick={() => void run(load)}>Tải lại tài khoản</button>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Tài khoản</th>
                  <th>Quyền</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <UserRow
                    key={u.id}
                    user={u}
                    self={u.id === actorId}
                    save={(body) =>
                      run(async () => {
                        await api('/admin/users/' + u.id, body);
                        await load();
                        setNotice(
                          'Đã lưu tài khoản và thu hồi phiên nếu quyền/trạng thái thay đổi.',
                        );
                      })
                    }
                  />
                ))}
              </tbody>
            </table>
          </div>
          {!users.length && !busy && <p>Chưa tải được tài khoản. Hãy thử tải lại.</p>}
        </section>
      </fieldset>
    </section>
  );
}
