# Email xác minh và quên mật khẩu — ADR0017

Người dùng đã duyệt phương án email tự động ngày22/11/2026. Không có bước Admin
xác minh thủ công. Không yêu cầu email để đăng nhập/chơi; chỉ email đã xác minh mới
khôi phục mật khẩu được. Tài khoản cũ phải thêm email khi còn đăng nhập được.

## Dùng trong giao diện

- Đăng ký học sinh/giáo viên: email tùy chọn, nhận thư xác minh nếu dịch vụ sẵn sàng.
- Học sinh: Trang chính → Cài đặt tài khoản. Giáo viên: Settings. Có hồ sơ, đổi tên,
  mật khẩu hiện tại→mới, email cần xác minh. Không thay username hoặc vai trò.
- Thêm/thay email: nhập mật khẩu hiện tại → gửi thư → bấm link → Xác minh email.
  Link24 giờ, POST xác nhận một lần; email cũ giữ cho đến lúc xác minh thành công.
- Quên mật khẩu: nhập username/email → thông báo chung → link15 phút → nhập mật
  khẩu mới/xác nhận → đăng nhập lại. Sau xác minh/đổi email hoặc đặt mật khẩu mới,
  mọi phiên cũ bị thu hồi. Không tự đăng nhập khi reset.
- Link cũ/đã dùng/hết hạn: yêu cầu link mới. Gửi thư giới hạn3 lần/15 phút, resend
  cách60 giây. Mã/link không hiển thị trong UI quản trị, không gửi qua mã lớp.

## SMTP thật

API đọc SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM từ môi trường;
không tự đọc .env. Đặt cấu hình thật ở tệp riêng ngoài source. APP_ORIGIN phải là
origin công khai đúng, HTTPS khi production. Không gửi mật khẩu SMTP trong chat.
Node hỗ trợ --env-file cho tệp vận hành riêng; systemd dùng EnvironmentFile như
deployment/https. Không đưa .runtime/config.json hoặc mailbox QA lên server thật.

Nodemailer10.6.1 đã pin, không nâng Prisma/Unity. Port465 dùng TLS trực tiếp;
port587 yêu cầu STARTTLS, kiểm tra chứng chỉ, không có rejectUnauthorized=false.
Theo [tài liệu SMTP chính thức](https://nodemailer.com/smtp), SMTP TLS và thời gian
chờ được cấu hình trong transport. Nhà cung cấp/domain gửi thật vẫn cần được kiểm
chứng delivery, spam và các cấu hình domain của đơn vị trước khi công bố.

Chưa có SMTP: Settings báo chưa gửi được thư, email không tự verified. Trang quên
mật khẩu luôn phản hồi chung để không lộ tài khoản. API log EMAIL_DELIVERY_FAILED
không kèm địa chỉ/token. Không hứa email đã tới hộp thư; yêu cầu công khai không
chờ mạng SMTP, email có thể mất nếu process dừng giữa lúc gửi; resend có cooldown.
Không có hàng đợi retry bền vững trong slice này.

## Dữ liệu và kiểm chứng

Migration202611220007_email_recovery thêm User.verifiedEmail/emailVerifiedAt nullable
và EmailToken. DB chỉ lưu SHA256 token256-bit; URL dùng fragment rồi xóa ngay trên
trang nhận. Đổi mật khẩu/role/status thu hồi token. Kết quả học không bị sửa.

Rehearsal/application evidence: production/qa/evidence/account-recovery.
QA dùng DB ngẫu nhiên, mailbox riêng dưới Backend/.runtime; cleanup sau helper,
không gửi thư thật và không chứa mailbox/token trong ZIP hay ảnh chụp.
Không bật capture endpoint ở production. Thử thật chỉ khi có SMTP/domain.

Dependency audit lúc cài SMTP báo4 cảnh báo high thuộc chuỗi Prisma CLI hiện có
(prisma/@prisma/config/deepmerge-ts/effect); không thuộc Nodemailer. Chưa tự nâng
major Prisma. Cần đánh giá nâng dependency riêng trước phát hành Internet.
