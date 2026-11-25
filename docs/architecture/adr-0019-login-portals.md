# ADR-0019 — Đăng nhập đúng khu vực theo vai trò

## Status
Accepted — 2026-11-25. Người dùng trực tiếp yêu cầu chặn tài khoản khác vai trò
tại cả ba khu đăng nhập, thay hành vi tự chuyển sang trang của tài khoản.
Mở rộng chính sách đăng nhập của ADR-0002; không đổi cơ chế xác thực.

## Decision
- Các form gửi `portal: STUDENT | TEACHER | ADMIN` cùng username/password.
  Unity Learning Path là khu STUDENT. Portal là điều kiện phải khớp, không cấp
  quyền: vai trò thực tế luôn đọc từ database dưới cùng khóa hàng khi login.
- Chỉ sau khi kiểm tra đúng mật khẩu/tài khoản active, API kiểm tra portal.
  Khác vai trò trả403 `LOGIN_PORTAL_MISMATCH`, trước regenerate/save phiên mới.
  Không tiết lộ vai trò khi tên/mật khẩu sai. Không đăng nhập rồi logout để chặn.
- Giữ nguyên cookie, CSRF, idle/absolute TTL, bcrypt, rate-limit và RBAC API.
  Login bị từ chối không hủy/đổi danh tính phiên có sẵn. Login đúng vẫn regenerate.
- Khi mở khu khác với phiên hiện tại, CMS hiện đúng form của khu đã chọn và
  thông báo khác vai trò; không tự điều hướng, không tự đăng xuất phiên dùng ở
  tab khác, không tải nội dung CMS cho portal không khớp. Có thể dùng tài khoản
  đúng khu để thay phiên qua login bình thường. Unity cũng không tự vào game
  từ `/auth/me` có vai trò giáo viên/Admin.
- Các tích hợp API cũ không gửi portal giữ hành vi cũ để tương thích. Đây là API
  chung không gắn khu vực, vẫn chịu RBAC. Mọi form chính thức mới bắt buộc gửi
  portal. Triển khai đồng bộ CMS/API và hai bản Unity mới; không gọi bản player
  cũ là đã có chính sách mới. Không thêm phân quyền dựa trên URL/Referer/User-Agent.

## Impact and verification
Không migration, không đổi User.role, mật khẩu, quyền, điểm hay lịch sử. Tài khoản
đúng vai trò dùng nguyên mật khẩu cũ. Kiểm thử ma trận3×3, mật khẩu sai/khóa,
portal không hợp lệ, CSRF, phiên cũ được giữ, reload/hash/query và đổi khu trong
khi đăng nhập. Kiểm chứng Unity Windows/WebGL: chặn Teacher/Admin, Student dùng
được, và phiên trình duyệt Teacher không tự vào game. Cập nhật API document.
