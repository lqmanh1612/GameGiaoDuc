# Tích hợp giao diện cổng vào — 2026-11-18

## Cập nhật trang chính học sinh

Theo yêu cầu tiếp theo, đích sau đăng nhập học sinh đã đổi thành `/cms/#student/home`, thay cho tự chuyển vào Chơi tự chọn. Trang có Giáo trình (`/game/`) và Lớp của tôi (`/practice/`). Cả đăng nhập thường và đăng nhập được yêu cầu từ practice đều dừng tại trang chính; query `next` cũ không còn tự điều hướng học sinh. Practice có liên kết quay về trang chính. Phần mô tả hành vi tự chuyển vào practice bên dưới là lịch sử trước thay đổi này.

Đã build CMS và kiểm tra TypeScript; browser QA riêng đạt `ENTRY_ACCESS_PASS`: đăng nhập, hiển thị trang chính, reload giữ trang, bấm Lớp của tôi mở danh sách lớp, quay về trang chính và đăng xuất; giáo viên/Admin vẫn vào đúng CMS. Kiểm tra link Giáo trình trỏ `/game/`; chưa chơi lại Unity trong đợt này. Viewport 390×844 không tràn ngang. Database QA được xóa sau chạy. Localhost:3100 đã phục vụ bundle mới.

Ảnh: [Trang chính desktop](student-home.png), [Trang chính điện thoại](student-home-mobile.png). Đã xem ảnh và sửa màu chữ nút Đăng xuất cho dễ đọc. Cookie, schema và luật tính điểm giữ nguyên.

Kết quả: PASS cho cổng web CMS và Chơi tự chọn.

Áp dụng thiết kế từ `design/prototypes/entry-login`: nền trắng, xanh ngọc, minh họa cú mèo, màn chào và hai tab học sinh/giáo viên. Minh họa SVG được trích từ bản mẫu sẵn có; bản mẫu gốc được giữ nguyên.

Các địa chỉ sử dụng trên API hiện tại:

- `/cms/#home`: trang vào.
- `/cms/#login/student`, `/cms/#login/teacher`, `/cms/#login/admin`: đăng nhập theo lối vào.
- `/cms/#register/student`, `/cms/#register/teacher`: đăng ký thật.

Tài khoản thực tế quyết định quyền và trang đích. Học sinh được chuyển đến `/practice/`, giáo viên/Admin mở CMS tương ứng. Khi Chơi tự chọn yêu cầu đăng nhập, giữ pathname/query trong tham số `next`; chỉ chấp nhận cùng origin và đường dẫn `/practice/` hoặc `/game/`. Không có đăng ký Admin. Đăng ký vẫn yêu cầu đăng nhập sau khi tạo tài khoản.

Cookie session, CSRF, API xác thực, schema và chính sách quyền được giữ nguyên. Không đưa cơ chế đăng nhập giả hay tài khoản mẫu của prototype vào bản thật.

## Kiểm thử quan sát

`node scripts/verify-entry-access.mjs` chạy với `ENTRY_QA_DATABASE_URL` trỏ tới database QA riêng cổng 3101. Script chặn truy cập database không có tiền tố QA. Tài khoản Admin thử nghiệm chỉ được tạo trên database QA. Mỗi lượt kết thúc đã xóa database này.

Kết quả cuối: `ENTRY_ACCESS_PASS`, exit 0. [result.json](result.json) ghi nhận:

- Đăng ký giáo viên và học sinh bằng giao diện/API thật.
- Mật khẩu xác nhận không khớp bị chặn; mật khẩu đăng nhập sai hiện lỗi.
- Hiện/ẩn mật khẩu hoạt động.
- Giáo viên vào Bộ câu hỏi của tôi; Admin vào quản trị; học sinh vào Chơi tự chọn.
- Đăng xuất và đăng nhập lại từ Chơi tự chọn thành công.
- Màn đăng nhập và đăng ký ở viewport 390×844 không tràn ngang; desktop 1440×950.
- Không có pageerror được Playwright thu nhận.

CMS build và TypeScript check đạt; JavaScript syntax và git diff check đạt. Đã đối chiếu app.js, app.css và entry-owl.svg do localhost:3100 phục vụ với bản build mới. Đã xem ảnh desktop/mobile để chỉnh bố cục, gồm header điện thoại.

## Bằng chứng

- [Trang vào](home.png)
- [Đăng nhập giáo viên](login-teacher.png)
- [Đăng nhập Admin](login-admin.png)
- [Đăng nhập điện thoại](login-mobile.png)
- [Đăng ký điện thoại](register-mobile.png)
- [CMS giáo viên](teacher-workspace.png)
- [Quản trị](admin-workspace.png)

Phạm vi là giao diện web. Màn đăng nhập bên trong Unity `/game/`, Unity Editor và bản Windows chưa đổi giao diện trong đợt này. Không cần build lại Unity cho thay đổi cổng web. Chưa mô phỏng lỗi mạng hay kiểm thử hết hạn phiên trong đợt này.

Các lượt đầu đã giúp sửa nhãn truy cập của ô mật khẩu và selector kiểm thử; `failure.png` là ảnh lần thử cũ, không phải trạng thái cuối.
