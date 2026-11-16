# Trang vào và đăng nhập — bản mẫu2026-11-03

Prototype độc lập để xem trước và chọn hướng thiết kế; chưa thay giao diện đang
chạy trong Unity/CMS. Tham khảo bố cục thoáng, nút nổi và màu tươi của Blooket;
logo, nhân vật cú SVG, màu và nội dung được vẽ/viết riêng. Không dùng tài sản Blooket.

Mở index.html trực tiếp hoặc chạy từ thư mục Backend:
`node scripts/serve-ui-prototype.mjs`, rồi mở http://localhost:3120/.

- Trang đầu: CTA học sinh/giáo viên, ba bước học, giới thiệu giáo viên, lối Admin.
- Đăng nhập: nội dung đổi theo vai trò, hiện/ẩn mật khẩu và kiểm tra trường bắt
  buộc. Nút Dùng tài khoản mẫu cho phép xem tiếp mà không cần nhập thông tin.
- Học sinh và giáo viên có biểu mẫu tự đăng ký mẫu. Sau khi gửi, bản mẫu điền
  tên đăng nhập cho bước tiếp theo. Giáo viên vào màn quản lý lớp ngay sau bước
  đăng nhập mẫu. Admin chỉ có lối đăng nhập.
- Học sinh chọn Giáo trình do Admin xuất bản hoặc Lớp của tôi. Thử nhập mã
  `TOAN7HOC24`, mở lớp và xem chủ đề. Sau khi tải lại, dùng lại cùng tên
  đăng nhập mẫu để thấy lớp đã tham gia.
- Giáo viên có thể tạo lớp mẫu, chọn một chủ đề đã xuất bản và chia sẻ mã với
  luồng học sinh trong cùng trình duyệt. Danh sách lớp và thành viên dùng dữ liệu
  trình duyệt. Chỉ nhập thông tin giả. Bản mẫu không gửi dữ liệu API, không tạo
  tài khoản thật và không lưu mật khẩu.
- Không đổi auth ADR0002, scoring, schema, lịch sử, GDD hoặc framework bên ngoài.
- Font hệ thống, không phụ thuộc CDN; desktop/mobile và giảm chuyển động được hỗ trợ.

Nguồn tham khảo: https://www.blooket.com/ và https://id.blooket.com/login.
Kiểm tra và ảnh: production/qa/evidence/entry-login-prototype.
Sau phản hồi thiết kế mới áp dụng vào UI thật, rồi kiểm thử tích hợp phù hợp.
