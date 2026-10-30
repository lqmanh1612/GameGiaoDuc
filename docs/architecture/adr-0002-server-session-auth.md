# ADR-0002 — Server-side session, không JWT

## Status
Accepted — 2026-10-28. Cơ chế được người dùng duyệt; chi tiết slice dưới đây là
mặc định triển khai có ghi nhận, không thay cơ chế đã chọn.

## Decision
express-session với session store PostgreSQL (connect-pg-simple); opaque signed
session cookie HttpOnly, SameSite=Strict, Secure trong production HTTPS. Dev chỉ
listen loopback và cho HTTP localhost; không dùng cấu hình dev cho production.
Cookie engine của UnityWebRequest dùng trên Windows; WebGL browser quản lý cookie
same-origin, không JavaScript đọc cookie. Không JWT/access-refresh, không lưu
credential trong PlayerPrefs/localStorage. Windows chỉ giữ phiên trong tiến trình.

GET /api/v1/auth/csrf cấp token gắn anonymous/auth session; mọi POST cần token
X-CSRF-Token. Login regenerate session và CSRF token; logout destroy session.
Origin header nếu có phải khớp origin cấu hình. Không bật credential CORS wildcard.
Mọi authenticated request kiểm tra user active và ownership, không tin role client.
Password băm bằng bcrypt; nhập liệu bounded, rate-limit login. Không log secrets.

Mặc định slice: cookie idle TTL 30 phút, absolute lifetime 8 giờ; token CSRF dùng
trong memory. Login sai không phân biệt user/password. Secret và demo password
được tạo ngẫu nhiên trong Backend/.runtime (gitignored), không hard-code.
Production cần secrets quản lý riêng và cấu hình HTTPS đúng reverse proxy.

## Consequences
Restart API không mất session/DB results khi cùng secret; cần kiểm chứng cookie
thật trên Windows và browser. Session xác thực khác GameSession/lượt chơi.
Không thêm remember-me hay đổi transport/token format ngầm.

## GDD Requirements Addressed
GDD §0.2,5.4,8.1,10.3; TR-auth-001/002, TR-security-001/002.

## Change Control
Đổi auth/TTL/transport/security policy cần ghi ADR revision/superseding, impact
analysis và người dùng duyệt trước khi áp dụng. Test session fixation, logout,
CSRF, khóa user và session expiry phải cập nhật cùng thay đổi.

## Date
2026-10-28
