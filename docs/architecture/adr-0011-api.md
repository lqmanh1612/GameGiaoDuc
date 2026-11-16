# API tự đăng ký và lớp học

Các đường dẫn dưới đây có tiền tố `/api/v1`. Mọi POST dùng `X-CSRF-Token`
và cookie phiên hiện tại. Khách lấy token qua `GET /auth/csrf` trước khi gửi
đăng ký hoặc đăng nhập. Sau khi đăng nhập, dùng token mới từ phản hồi login.

| Thao tác | API | Dữ liệu |
| --- | --- | --- |
| Đăng ký | POST /auth/register | `username`, `displayName`, `password`, `role` là STUDENT hoặc TEACHER. HTTP 201. Sau đó đăng nhập qua /auth/login. |
| Danh sách lớp | GET /classrooms | Học sinh nhận lớp đang tham gia. Giáo viên nhận lớp của mình. Admin nhận tất cả lớp. |
| Tạo lớp | POST /classrooms | Giáo viên gửi `name`. HTTP 201 và `joinCode`. |
| Tham gia | POST /classrooms/join | Học sinh gửi `code`. Gia nhập lặp lại trả về cùng lớp. |
| Chi tiết và tổng hợp | GET /classrooms/:id | Chủ lớp/Admin nhận danh sách thành viên hiện tại, chủ đề đã gắn và thống kê lượt chơi hoàn tất trong lớp. |
| Đổi hoặc tắt mã | POST /classrooms/:id/code | Chủ lớp/Admin gửi `enabled: true` để tạo mã mới hoặc `false` để tắt mã. |
| Gắn hoặc bỏ chủ đề | POST /classrooms/:id/topics | Chủ lớp/Admin gửi `topicId` và `enabled`. Chủ đề lấy từ nội dung lớp của chính giáo viên sở hữu lớp. Khi gắn, chủ đề phải đã xuất bản. |
| Gỡ thành viên | POST /classrooms/:id/members/:studentId/remove | Chủ lớp/Admin gửi `{}`. |
| Đóng lớp | POST /classrooms/:id/close | Chủ lớp/Admin gửi `{}`. |

Mã dạng rõ chỉ trả về lúc tạo lớp hoặc tạo mã mới. Giao diện cần hiện mã ngay
trong bước này. Các lần tải lại chỉ nhận trạng thái mã đang bật hay tắt.
Gỡ thành viên thu hồi quyền vào bài và ngăn tài khoản đó gia nhập lại bằng mã.
Đổi mã vẫn giữ thành viên đang hoạt động. Lớp đã đóng dừng nhận lượt chơi mới.

`GET /topics`, `GET /topics/:id/units`, `GET /units/:id/levels`,
`GET /me/progress` và `GET /levels` mặc định mở Giáo trình. Học sinh thêm
`?classroomId=<uuid>` để xem chủ đề và lộ trình trong một lớp đã tham gia.
`POST /game-sessions` nhận thêm `classroomId` tùy chọn khi bắt đầu bài của lớp.
Dùng lại `requestId` yêu cầu cùng bài và cùng ngữ cảnh lớp. Sau khi lượt chơi
được tạo, các thao tác trong lượt dùng session ID và quyền của người đã bắt đầu.
Tiến độ tiếp tục dùng chung theo học sinh và bài. Lượt chơi và báo cáo của từng
lớp được xác định theo `classroomId` ghi lúc bắt đầu.

Giới hạn đăng ký là 8 lần trong 10 phút cho mỗi địa chỉ IP. Giới hạn nhập mã
là 12 lần mỗi tài khoản và 60 lần mỗi IP trong 10 phút. Các giới hạn này hiện
nằm trong tiến trình API. Bản triển khai nhiều tiến trình cần giới hạn dùng chung.
Đăng ký chỉ nhận tên, tên hiển thị, mật khẩu và vai trò. Xác nhận mật khẩu do
giao diện kiểm tra trước khi gửi.

Migration Prisma `202611150004_registration_and_classrooms` phân loại bài cũ
theo bảng UUID đã chốt. Bản sao kiểm chứng và database test đã chạy migration
qua Prisma. CMS dùng API đăng ký và quản lý lớp. Unity mở trang đăng ký học
sinh trong trình duyệt và dùng API lớp trong game. Chạy QA cục bộ tại cổng
3101 bằng `Backend/scripts/run-adr0011-qa-server.ts` từ Backend. Máy chủ QA
tạo database riêng, phục vụ build WebGL từ `Builds/ADR0011WebGL` và dọn database
thử khi nhập `stop` trong phiên chạy.
