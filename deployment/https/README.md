# Triển khai GameGiaoDuc trên Linux với HTTPS

Hướng dẫn này dành cho quản trị viên triển khai game và CMS trên cùng một tên miền. Caddy nhận kết nối HTTPS và chuyển yêu cầu đến API. API phục vụ cả bản WebGL ở `/game/` và CMS ở `/cms/`. Máy người chơi chỉ cần truy cập được tên miền này.

## Chuẩn bị máy chủ

- Chuẩn bị một máy Linux dùng systemd, Node.js 22 trở lên kèm npm, PostgreSQL 17 và Caddy.
- Trỏ DNS của tên miền về máy chủ. Cho phép kết nối đến Caddy trên cổng 80 và 443. Giữ API và PostgreSQL trên mạng nội bộ. [Điều kiện cấp chứng chỉ HTTPS của Caddy](https://caddyserver.com/docs/automatic-https)
- Tạo tài khoản hệ điều hành `gamegiaoduc` cho dịch vụ, một cơ sở dữ liệu PostgreSQL và tài khoản PostgreSQL có quyền sở hữu schema ứng dụng. Lưu thông tin kết nối trong cấu hình riêng.

## Cài mã nguồn và bản WebGL

Mẫu systemd sử dụng `/srv/gamegiaoduc/current` làm thư mục dự án. Bạn có thể dùng đường dẫn này làm liên kết đến thư mục chứa phiên bản muốn chạy. Nếu dùng vị trí khác, sửa `WorkingDirectory` trong [tệp dịch vụ](gamegiaoduc.service) và đường dẫn script trong [dịch vụ sao lưu](gamegiaoduc-backup.service).

1. Đặt mã nguồn trong thư mục dự án. Giải nén bản WebGL để tệp khởi động nằm tại `Builds/ReleaseWebGL/index.html`. Thư mục `Builds` nằm cạnh `Backend` và `CMS`. Nếu cần tự tạo bản WebGL bằng Unity, xem phần **Tạo bản game từ mã nguồn** trong [README chính](../../README.md).
2. Từ thư mục dự án trên Linux, chạy các lệnh sau để cài thư viện theo lockfile, tạo Prisma Client cho máy chủ và biên dịch CMS. Giữ cả các thư viện dùng khi build đến khi lệnh cuối hoàn tất.

```bash
npm --prefix Backend ci
npm --prefix Backend run generate
npm --prefix CMS ci --include=dev
npm --prefix CMS run build
```

## Cấu hình API và khởi tạo dữ liệu

1. Tạo `/etc/gamegiaoduc/api.env` từ [mẫu cấu hình API](api.env.example). Điền `DATABASE_URL` của cơ sở dữ liệu vừa tạo và `SESSION_SECRET` ngẫu nhiên ít nhất 32 ký tự. Mã hóa URL các ký tự đặc biệt trong mật khẩu nằm trong chuỗi kết nối. Đặt `APP_ORIGIN` bằng địa chỉ HTTPS của trường, ví dụ `https://quiz.example.edu`. Giá trị này chỉ gồm giao thức, tên miền và cổng nếu có.
2. Giữ `NODE_ENV=production` và `TRUST_PROXY_LOOPBACK=true` khi Caddy và API chạy trên cùng máy như cấu hình mẫu. Để bật email, điền các biến `SMTP_*` với thông tin nhà cung cấp của bạn. Tệp môi trường chỉ dành cho quản trị hệ thống, đặt quyền đọc/ghi `0600`. systemd nạp tệp này qua `EnvironmentFile`.
3. Khi cài mới, dùng cơ sở dữ liệu trống. Khi chuyển hệ thống, khôi phục bản sao lưu vào cơ sở dữ liệu đích để giữ tài khoản, nội dung và kết quả. Trong thư mục `Backend`, dùng tài khoản có quyền đọc cấu hình để chạy lệnh migration sau. Với hệ thống đang sử dụng, hãy sao lưu, kiểm tra migration trên bản sao rồi tạm dừng tác vụ ghi trước khi nâng cấp.

```bash
node --env-file=/etc/gamegiaoduc/api.env --import tsx scripts/migrate-local.ts
```

4. **Lần cài đầu**, tạo tệp riêng `/etc/gamegiaoduc/first-admin.env` với quyền `0600`, gồm `BOOTSTRAP_ADMIN_USERNAME`, `BOOTSTRAP_ADMIN_DISPLAY_NAME` và `BOOTSTRAP_ADMIN_PASSWORD`. Chọn mật khẩu từ 12 ký tự và tối đa 72 byte UTF-8. Trong thư mục `Backend`, chạy lệnh sau để tạo quản trị viên. Khi hoàn tất, cất thông tin đăng nhập theo quy trình của đơn vị và gỡ tệp mật khẩu tạm khỏi máy chủ.

```bash
node --env-file=/etc/gamegiaoduc/api.env --env-file=/etc/gamegiaoduc/first-admin.env --import tsx scripts/bootstrap-first-admin.ts --first-admin
```

Nếu cơ sở dữ liệu đã có quản trị viên, dùng tài khoản đó để đăng nhập CMS và quản lý người dùng.

## Mở dịch vụ

1. Đặt `gamegiaoduc.service` vào `/etc/systemd/system/`. Đối chiếu `ExecStart` với kết quả `command -v node` và bảo đảm tài khoản dịch vụ đọc được mã nguồn, thư mục CMS và bản WebGL. Chạy `systemctl daemon-reload`, sau đó `systemctl enable --now gamegiaoduc.service` với quyền quản trị. Sau mỗi lần triển khai phiên bản mới, dùng `systemctl restart gamegiaoduc.service`.
2. Thêm khối cấu hình từ [mẫu Caddyfile](Caddyfile.example) vào Caddyfile đang sử dụng. Thay tên miền mẫu và giữ đích proxy là `127.0.0.1:3100`, khớp cổng API. Với Caddyfile ở vị trí mặc định, chạy `caddy validate --config /etc/caddy/Caddyfile`, sau đó `systemctl reload caddy` khi dịch vụ Caddy đang chạy.
3. Mở `/api/v1/health` trên tên miền HTTPS của bạn. Khi API truy cập được PostgreSQL, phản hồi là `{"status":"ok"}`. Nếu nhận HTTP 503, kiểm tra kết nối database và nhật ký bằng `journalctl -u gamegiaoduc.service`.

## Kiểm tra sau cài đặt

- Mở `/cms/#login/admin`, đăng nhập, tạo và xuất bản một bài giáo trình.
- Mở `/game/` bằng tài khoản học sinh, hoàn thành bài và kiểm tra kết quả. Trên Windows, nhập địa chỉ API cùng tên miền, có đuôi `/api/v1`, để truy cập cùng nội dung.
- Đăng nhập CMS giáo viên, chia sẻ một bộ câu hỏi cho lớp. Cho học sinh nhập mã lớp, chơi bộ câu hỏi rồi kiểm tra **History** trong CMS giáo viên.
- Khi dùng SMTP, thử nhận thư xác minh và thư đặt lại mật khẩu với một hộp thư có thể truy cập. Tài khoản cần có email đã xác minh để khôi phục mật khẩu.

## Sao lưu và khôi phục

[Mẫu lịch sao lưu](gamegiaoduc-backup.timer) chạy mỗi ngày lúc 02:00 UTC (09:00 giờ Việt Nam). Thực hiện các bước sau để bật lịch.

1. Tạo `/etc/gamegiaoduc/backup.env` từ [mẫu cấu hình sao lưu](backup.env.example), điền cơ sở dữ liệu và thư mục lưu. Tạo tệp `pgpass` riêng với quyền `0600` cho tài khoản dịch vụ và cấp cho tài khoản đó quyền ghi thư mục sao lưu.
2. Cài `gamegiaoduc-backup.service` và `gamegiaoduc-backup.timer` vào `/etc/systemd/system/`. Chạy `systemctl daemon-reload` rồi `systemctl enable --now gamegiaoduc-backup.timer`. Có thể kiểm tra ngay bằng `systemctl start gamegiaoduc-backup.service`.
3. [Script sao lưu](backup.sh) dùng `pg_dump` dạng custom và tạo tệp danh mục cùng mã SHA-256. Giữ bản sao mã hóa ở nơi lưu trữ độc lập. Kiểm tra định kỳ bằng cách dùng `pg_restore` vào một cơ sở dữ liệu trống riêng và đối chiếu tài khoản, bài học, kết quả.
4. Khi cần quay lại phiên bản ứng dụng trước, chọn bản tương thích với schema hiện tại để bảo toàn các lượt chơi mới.
