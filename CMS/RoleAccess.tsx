import React from 'react';
type Portal = 'teacher' | 'admin';
export function AccessChoices({
  portal,
  select,
  selectRegistration,
}: {
  portal: string;
  select: (p: Portal) => void;
  selectRegistration: (role: 'STUDENT' | 'TEACHER') => void;
}) {
  return (
    <section aria-label="Chọn khu vực sử dụng">
      <h2>Bạn muốn vào khu vực nào?</h2>
      <div className="role-grid">
        <article className="card role-card">
          <span className="role-badge">HỌC SINH</span>
          <h3>Học và luyện tập</h3>
          <p>Chọn lộ trình để học theo bài hoặc chọn bộ câu hỏi của lớp rồi tự chọn minigame.</p>
          <a className="action-link" href="/game/">
            Vào lộ trình
          </a>
          <p>
            <a href="/practice/">Chơi tự chọn</a>
          </p>
          <p>
            <a href="#cms-register" onClick={() => selectRegistration('STUDENT')}>
              Đăng ký học sinh
            </a>
          </p>
        </article>
        <article className={'card role-card ' + (portal === 'teacher' ? 'role-selected' : '')}>
          <span className="role-badge">GIÁO VIÊN</span>
          <h3>Soạn bài và xem báo cáo</h3>
          <p>
            Soạn câu hỏi → tạo Quiz Set và bài học → xem trước, xuất bản → xem kết quả tổng hợp.
          </p>
          <a className="action-link" href="#cms-login" onClick={() => select('teacher')}>
            Đăng nhập giáo viên
          </a>
          <p>
            <a href="#cms-register" onClick={() => selectRegistration('TEACHER')}>
              Đăng ký giáo viên
            </a>
          </p>
        </article>
        <article className={'card role-card ' + (portal === 'admin' ? 'role-selected' : '')}>
          <span className="role-badge">ADMIN</span>
          <h3>Tài khoản và quản trị</h3>
          <p>
            Cấp tài khoản học sinh/giáo viên → quản lý quyền và trạng thái → quản trị nội dung, xem
            tổng quan.
          </p>
          <a className="action-link" href="#cms-login" onClick={() => select('admin')}>
            Đăng nhập Admin
          </a>
        </article>
      </div>
      <p>
        Chọn khu vực giúp bạn tìm đúng chức năng. Quyền truy cập được xác định từ tài khoản sau khi
        đăng nhập.
      </p>
    </section>
  );
}
export function AccountGuide() {
  return (
    <section className="card account-guide">
      <h2>Chưa có tài khoản?</h2>
      <ol>
        <li>Liên hệ Admin của đơn vị để được cấp tài khoản học sinh hoặc giáo viên.</li>
        <li>Nhận tên đăng nhập, mật khẩu và quyền được cấp.</li>
        <li>Học sinh vào game; giáo viên và Admin đăng nhập tại khu vực quản lý.</li>
      </ol>
      <p>
        Hiện chưa có tự đăng ký hoặc chức năng khôi phục mật khẩu. Nếu không đăng nhập được, liên hệ
        Admin.
      </p>
    </section>
  );
}
export function WorkspaceGuide({ role, go }: { role: string; go: (tab: string) => void }) {
  const admin = role === 'ADMIN';
  return (
    <section className="card" aria-label="Hướng dẫn theo vai trò">
      <span className="role-badge">{admin ? 'ADMIN' : 'GIÁO VIÊN'}</span>
      <h2>{admin ? 'Quản trị tài khoản và nội dung' : 'Không gian làm việc của giáo viên'}</h2>
      <p>
        {admin
          ? 'Bắt đầu ở Quản trị để cấp tài khoản học sinh/giáo viên, gán quyền hoặc khóa tài khoản. Soạn nội dung bằng các mục bên dưới; Báo cáo hiển thị tổng quan toàn hệ thống.'
          : 'Mở Bộ câu hỏi của tôi → tạo bộ → thêm câu → chia sẻ cho lớp. Học sinh chọn bộ và minigame trong Chơi tự chọn.'}
      </p>
      <div className="actions">
        <button onClick={() => go(admin ? 'admin' : 'mysets')}>
          {admin ? 'Quản lý tài khoản' : 'Bộ câu hỏi của tôi'}
        </button>
        <button onClick={() => go('reports')}>
          {admin ? 'Xem tổng quan hệ thống' : 'Xem báo cáo học tập'}
        </button>
        <a className="action-link secondary" href="/game/">
          Mở game
        </a>
      </div>
      {!admin && (
        <p>
          Trong Lớp học, bạn có thể tạo lớp và lấy mã tham gia cho học sinh. Học sinh luyện tập bằng
          bộ đã chia sẻ và tự chọn trò yêu thích.
        </p>
      )}
    </section>
  );
}
