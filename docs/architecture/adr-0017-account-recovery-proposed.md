# ADR-0017 — Email xác minh và khôi phục mật khẩu tự động

Status: ACCEPTED — user explicitly approved the email-based revision on 2026-11-22.
Date: 2026-11-22. Extends accepted ADR0002/0004/0009/0014.
User rejected the earlier manual Admin-verification proposal; it will not be built.

## Luồng và chính sách đề xuất

- STUDENT/TEACHER vẫn đăng ký bằng username/password; thêm email tùy chọn và nút
  xác minh. Không bắt buộc email để học; tài khoản chưa xác minh được thông báo
  không thể tự khôi phục nếu quên mật khẩu. Admin do vận hành cấp như hiện tại.
- Settings STUDENT/TEACHER: xem/sửa tên, đổi mật khẩu với mật khẩu hiện tại theo
  ADR0014; thêm/thay email cần nhập lại mật khẩu. Email mới chỉ thay verifiedEmail
  sau khi xác minh. Email đã xác minh trước đó vẫn dùng cho tới lúc thay thành công.
- Gửi link xác minh hạn24 giờ. Thay email thành công revoke mọi phiên, mọi token
  cũ và yêu cầu đăng nhập lại. Link không tự xác minh bằng GET để tránh mail scanner.
- Quên mật khẩu nhập username hoặc email. Chỉ tài khoản active STUDENT/TEACHER
  có email đã xác minh mới nhận link. Luôn trả thông điệp chung để không tiết lộ
  tài khoản/email có tồn tại; không hiển thị địa chỉ nhận đầy đủ trên trang công khai.
- Link reset hạn15 phút, dùng một lần; đặt mật khẩu mới theo giới hạn bcrypt hiện
  hành, revoke toàn bộ phiên và token khôi phục rồi đăng nhập lại theo cách thường.
  Không tự đăng nhập sau reset. Không hỏi Admin, không dùng mã lớp/câu hỏi bảo mật.

## Dữ liệu và concurrency

User thêm verifiedEmail String? UNIQUE, emailVerifiedAt DateTime?. Địa chỉ được
trim/lowercase thống nhất; không tự bỏ dấu chấm hay biến đổi alias theo nhà cung cấp.
Giới hạn254 ký tự; validate định dạng ở API. Null cho mọi tài khoản cũ, không backfill
email giả và không sửa username/role/kết quả học.

EmailToken thêm id UUID, userId FK Restrict, purpose VERIFY_EMAIL/RESET_PASSWORD,
tokenHash UNIQUE, targetEmail, createdAt, expiresAt, consumedAt?, revokedAt?. Token
ngẫu nhiên256-bit, DB chỉ SHA256. Khóa User và token trong transaction; gửi mới
revoke token cùng purpose trước. Redeem một lần, đúng email/user/role/trạng thái.
Reset/password change/role change/disable revoke token; không để token cũ mở lại
tài khoản. Email uniqueness kiểm tra cả lúc redeem để chặn race giữa hai tài khoản.

## Transport và bảo vệ

Giữ cookie session/CSRF/Origin/TTL. Token email không phải Bearer phiên game.
Link dựng từ APP_ORIGIN đã cấu hình, không dùng Host do client gửi. Đặt token trong
fragment, trang nhận đọc vào RAM và xóa khỏi URL ngay; POST cùng CSRF khi người dùng
xác nhận. Không có third-party asset trên trang nhận; referrer-policy no-referrer.
Không log token/link/password/email body, không đưa secret vào ảnh/video/evidence.
Rate limit request theo IP và định danh nhận: tối đa3 lần/15 phút; redeem sai tối đa
10 lần/15 phút theo IP. Resend có cooldown60 giây. Không đổi giới hạn login hiện có.

SMTP cấu hình bằng biến môi trường riêng, TLS và địa chỉ From do đơn vị sở hữu;
không hardcode credential. Production cần SMTP thật và domain email cấu hình phù
hợp. Dev/QA dùng mail capture riêng tư, không gửi email thật từ kiểm thử và không
trả token trong API production. Khi gửi thất bại, account/results còn nguyên,
không đánh dấu email verified. Khôi phục công khai vẫn phản hồi chung; báo vận hành
lỗi gửi không chứa thông tin bí mật. Không tuyên bố email hoạt động nếu chưa có SMTP.

## Migration và acceptance

Backup/rehearsal trên bản sao, mọi ID/revision/result/progress cũ không đổi. Một
migration additive thêm2 cột nullable và1 bảng, không sửa migration đã áp dụng.
Kiểm thử one-use/expiry/concurrent redeem, fake/revoked code, CSRF, enumeration,
unique email, email change/password change/status/role revoke, SMTP failure,
all-session revocation, login cũ thất bại/login mới thành công và dữ liệu học giữ.
Browser kiểm thử cả đăng ký mới, tài khoản cũ thêm email, verify, request và reset.

## Phê duyệt và triển khai

Người dùng đã duyệt rõ "Duyệt ADR-0017 email tự động và triển khai". Phương án
Admin thủ công bị từ chối. Source, migration và UI thực hiện theo quyết định email
này; xem docs/account-recovery.md và production/qa/evidence/account-recovery.
QA mailbox không chứng minh SMTP production. Resume/review dùng contract luyện
tập hiện có, không thay chấm điểm hoặc phục hồi trạng thái trận arcade.
