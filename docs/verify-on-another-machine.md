# Xác minh bàn giao trên máy thành viên

Chạy trên một máy khác với bản source bàn giao và PostgreSQL riêng.
Không sao chép thư mục `Backend/.runtime`, dữ liệu PostgreSQL, `Library` hoặc
`node_modules` từ máy phát triển. Có thể dùng hai build đã bàn giao để thử
player. Để chứng minh Unity import và build từ source, cần chạy lại hai build.

1. Làm theo README. Dùng Unity 6000.3.12f1 với WebGL Build Support và
   Node 22 trở lên. Cài package từ lockfile. Chạy `npm.cmd run generate`
   và `scripts/start-local.ps1` trong Backend để tạo database cục bộ.
2. Build CMS rồi mở [CMS](http://localhost:3100/cms/). Tạo tài khoản giáo
   viên và học sinh mới. Xác nhận giáo viên vào được CMS và tạo được lớp.
3. Import project và mở scene LearningPath. Build Windows x64 vào
   `Builds/ADR0011Windows/GameGiaoDuc.exe` và WebGL vào
   `Builds/ADR0011WebGL`. Thư mục Builds có thể là thư mục bình thường.
   WebGL tại [localhost:3100/game/](http://localhost:3100/game/) dùng đúng
   tên thư mục này.
4. Dùng cùng một tài khoản học sinh để hoàn thành một bài Giáo trình, rồi
   mở lại từ nền tảng kia. Kiểm tra kết quả còn trong lịch sử. Để kiểm tra
   ADR-0011, giáo viên chia sẻ một chủ đề đã xuất bản qua lớp, học sinh
   nhập mã rồi kiểm tra danh sách lớp sau khi đăng nhập lại.
5. Ghi phiên bản Windows, Node, Unity, thời gian, bước đạt/chưa đạt và
   lỗi cụ thể nếu có. Có thể gửi ảnh kết quả và dòng lỗi cần thiết sau
   khi che mật khẩu, cookie, mã lớp và dữ liệu cá nhân.

Kết quả thực tế trên máy thứ hai sẽ dùng để cập nhật Story008 AC3. Hồ sơ
hiện tại ghi nhận kiểm thử cài mới tách biệt trên máy phát triển.
