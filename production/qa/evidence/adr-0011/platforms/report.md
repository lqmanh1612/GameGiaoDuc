# ADR-0011 qua CMS, Windows và WebGL

Kiểm thử trên PostgreSQL riêng bằng migration Prisma chính thức. API cục bộ
cổng 3101 phục vụ CMS đã build và game WebGL ADR-0011. Database QA được dọn
sau khi đối chiếu. Truy vấn xác nhận database đang dùng chưa áp dụng migration.

| Bước | Cách kiểm tra | Kết quả |
| --- | --- | --- |
| Đăng ký, soạn bài và chia sẻ | Chromium dùng biểu mẫu CMS để đăng ký giáo viên và hai học sinh. Giáo viên đăng nhập, dùng API CMS để chuẩn bị bài Classic QA rồi tạo lớp và gắn chủ đề qua giao diện. | PASS |
| Windows | Chạy player development, dùng luồng QA của Unity để gọi API đăng nhập, gia nhập, mở bài, nộp đáp án, hoàn tất, xem lịch sử và đăng nhập lại. | 10/10, 1840 điểm, 3 sao. Lớp vẫn hiện sau đăng nhập lại. |
| WebGL | Chromium bấm nút đăng ký học sinh từ canvas và kiểm tra trang CMS. Dùng chuột và bàn phím đăng nhập, vào Lớp của tôi, nhập mã, mở bài và trả lời. Đăng xuất qua API rồi đăng nhập lại từ canvas. | 10/10, 1820 điểm, 3 sao. Lớp vẫn hiện sau đăng nhập lại. |
| Báo cáo CMS | Mở lớp bằng tài khoản giáo viên và đối chiếu từng session ID, điểm, sao và tiến độ với API của từng học sinh. | Hai thành viên, hai lượt hoàn thành, trung bình 100%. |

`cms-report.json` chứa bản ghi đã xác minh theo session ID cho hai nền tảng.
`windows/windows-result.json` và `webgl-result.json` ghi kết quả từng player.
Các ảnh ghi lại màn hình lớp, bài và báo cáo thực tế của lần chạy.

CMS qua build và kiểm tra TypeScript. Unity 6000.3.12f1 build Windows
`build-93266c6c3e` và WebGL `build-06d022a54c` đều trả về Succeeded.
Windows summary có 5 lỗi được đếm và 491 cảnh báo. WebGL summary có 0 lỗi và
370 cảnh báo. Kết quả Windows được xác nhận thêm bằng việc chạy player tới màn
kết quả và đọc lại dữ liệu đã lưu.

Build Windows ở `Builds/ADR0011Windows/GameGiaoDuc.exe`. Build WebGL ở
`Builds/ADR0011WebGL`. Lần nghiệm thu này dùng một bài Classic Quiz.
Mã và mật khẩu kiểm thử được giữ trong thư mục runtime riêng khi chạy và đã
được dọn sau khi kiểm tra.
