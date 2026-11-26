# Chuẩn bị triển khai Internet/HTTPS

Đích dự kiến theo ADR-0016: một máy chủ Linux chạy systemd, Caddy, Node và PostgreSQL.
Hiện chưa có máy chủ/tên miền. Những tệp này là cấu hình bàn giao, chưa phải dịch vụ
đã công bố hoặc đã kiểm chứng trên Linux. Không dùng database/secret demo cục bộ.

## Trước khi triển khai

1. Có máy chủ, tên miền và quyền vận hành. Cài Node tương thích `engines`/lockfiles,
   PostgreSQL 17 và Caddy từ hướng dẫn chính thức của từng sản phẩm. Kiểm tra đường
   dẫn Node thực tế; sửa `ExecStart` nếu khác `/usr/bin/node`.
2. Tạo tài khoản dịch vụ không đặc quyền `gamegiaoduc`. PostgreSQL chỉ nghe local;
   tạo DB/role riêng, không dùng role superuser để chạy API. Public chỉ mở 80/443
   cho Caddy; SSH giới hạn theo phương thức quản trị. Không mở 3100/5432 ra Internet.
3. DNS A/AAAA phải trỏ đúng máy chủ. Thay `quiz.example.com` trong Caddyfile và
   APP_ORIGIN bằng tên thật. Caddy tự cấp/gia hạn chứng chỉ khi DNS/cổng/ổ lưu đáp ứng
   [điều kiện HTTPS](https://caddyserver.com/docs/automatic-https).

## Source và build

Giữ source trong thư mục release `/srv/gamegiaoduc/releases/<release>`, liên kết
`/srv/gamegiaoduc/current` tới release đã kiểm tra. Cấu trúc cần có Backend, CMS và
Builds cùng cấp. Builds trên server là thư mục thực, không cần junction ổ D:

- `Builds/ReleaseWebGL/index.html` (main player không có Development/QA hooks)

Từ ADR0021, main player chứa toàn bộ luồng học sinh và cả hai arcade. Không cần
hai bản arcade WebGL riêng; các URL `/practice/` cũ chuyển về `/game/`. CMS giáo
viên/Admin vẫn là React ở `/cms/`, dùng chung API/database.

Trong Backend, chạy `npm ci` và `npm run generate` bằng lockfile. Trong CMS chạy
`npm ci` và `npm run build`. Có thể chuyển bộ WebGL đã build/kiểm tra từ máy Unity;
server không cần Unity Editor. Không chuyển DLL Prisma/`node_modules` Windows sang
Linux; generate client trên hệ điều hành đích. Không đưa Library, .runtime hoặc
database phát triển vào gói production.

Trên máy Unity, `ProductionBuild.Batch` tạo main WebGL và Windows với
BuildOptions.None ở Builds/ReleaseWebGL và Builds/ReleaseWindows. GAME_WEB_ROOT
trong api.env chỉ tới ReleaseWebGL;
không công bố main Development player có biểu mẫu QA bên dưới canvas.

## Cấu hình và khởi động

Tạo `/etc/gamegiaoduc/api.env` riêng từ api.env.example, đặt secret thật, quyền
đọc tối thiểu (0600, root quản lý). DATABASE_URL dùng mật khẩu được URL-encode.
SESSION_SECRET phải ngẫu nhiên ít nhất 32 ký tự và ổn định giữa các lần restart.
Ứng dụng không tự đọc `.env`; systemd EnvironmentFile cấp biến cho tiến trình.

Đưa gamegiaoduc.service vào systemd sau khi sửa đường dẫn. Caddy phải chạy cùng
host, proxy đến 127.0.0.1:3100 và ghi đè các header đã nêu trong mẫu. Chỉ bật
TRUST_PROXY_LOOPBACK=true cho đúng topology này; không dùng `trust proxy=true`.
[Express hướng dẫn](https://expressjs.com/en/guide/behind-proxies/) giải thích
việc khớp cấu hình proxy với các header thực sự được tin cậy.

Trước mỗi lần nâng cấp: dừng ghi, sao lưu DB, thử migration trên bản sao, rồi chạy
`node --import tsx scripts/migrate-local.ts` với env production của DB đích. Lệnh
chỉ deploy migration; KHÔNG chạy `scripts/start-local.ps1`, `dev:setup`, seed demo
hay local seed-admin trên production. Tài khoản Admin đầu tiên phải được cấp bằng
thao tác bootstrap được vận hành rõ ràng, không tự tạo khi API khởi động:

Tạo tệp riêng 0600 chứa BOOTSTRAP_ADMIN_USERNAME, BOOTSTRAP_ADMIN_DISPLAY_NAME,
BOOTSTRAP_ADMIN_PASSWORD. Trên server, nạp api.env cùng tệp bootstrap bằng tùy chọn
`node --env-file=<api-env> --env-file=<bootstrap-env> --import tsx scripts/bootstrap-first-admin.ts --first-admin`
từ Backend. Script chỉ tạo Admin đầu tiên, từ chối nếu đã có Admin hoặc username,
không nâng quyền tài khoản cũ và không in/lưu mật khẩu. Sau đó bỏ tệp bootstrap
khỏi nơi vận hành theo quy trình giữ bí mật của đơn vị; không commit hay đóng gói nó.

Sau đó validate Caddyfile bằng `caddy validate --config <đường-dẫn-Caddyfile>` trước
khi nạp lại cấu hình. Khởi động API bằng service, kiểm tra
`https://<tên-miền>/api/v1/health` trả 200. Với 503, kiểm tra kết nối DB và nhật ký
dịch vụ; endpoint không trả mật khẩu, cookie hoặc thông tin bảng.

## Sao lưu và vận hành

Email tự động theo ADR0017 cần cấu hình SMTP thật từ api.env.example. Xác minh
email trước khi quên mật khẩu, single-use15m reset và24h verify; dữ liệu/token hash
ở PostgreSQL. Xem docs/account-recovery.md. Không công bố chức năng gửi thư là đã
hoạt động chỉ vì QA mailbox đạt. Không đưa mailbox QA hoặc credential vào release.

backup.sh và timer/service kèm theo tạo dump riêng tư mỗi ngày lúc **02:00 UTC
(09:00 Việt Nam)**. Tạo backup.env từ mẫu cùng pgpass 0600, thư mục backup cho
đúng tài khoản dịch vụ; pg_dump/pg_restore phải tương thích PostgreSQL 17.
Script tạo catalog/hash, không tự xóa backup. Copy bản mã hóa ra ngoài máy chủ.
Kiểm tra khôi phục vào DB thử độc lập định kỳ; kiểm tra archive catalog không thay
thế một lần restore thực tế. Đặt cảnh báo khi DB/API lỗi, dung lượng gần đầy,
backup quá hạn hoặc tỷ lệ 5xx tăng. Không log request body/password/session token.

Rollback ứng dụng bằng release cũ đã chứng minh tương thích schema hiện tại.
Giữ nguyên bảng mới; không DROP hoặc restore đè DB đang có kết quả mới.

## Cổng nghiệm thu trước khi cho học sinh dùng

- DNS, chứng chỉ tin cậy, redirect HTTP→HTTPS, reload và gia hạn TLS.
- Đăng ký học sinh/giáo viên, login/logout; cookie Secure/HttpOnly/SameSite Strict,
  Origin/CSRF và đổi mật khẩu thu hồi mọi phiên. Kiểm thử header spoof qua Caddy thật.
- CMS tạo bộ/chia sẻ lớp → học sinh chọn cả 5 trò → lịch sử luyện tập bền vững →
  giáo viên xem đúng lớp/bộ/người học, không thấy dữ liệu của giáo viên khác.
- Giáo trình ba mode, điểm/sao/mở khóa và kết quả cũ không thay đổi.
- Restart dịch vụ giữ dữ liệu/phiên theo chính sách; khôi phục backup trên DB khác.
- Kiểm thử máy và trình duyệt của người dùng thật, đo tải/dung lượng theo số học sinh.

Các kiểm thử HTTP giả lập proxy trên Windows chỉ chứng minh phía ứng dụng; không
được dùng để đánh dấu các cổng DNS/TLS/Caddy/Linux ở trên là đã đạt.
