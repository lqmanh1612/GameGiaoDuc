# Xác minh bàn giao trên máy thành viên

Chạy trên một máy khác với bản source bàn giao và PostgreSQL riêng.
Không sao chép thư mục `Backend/.runtime`, dữ liệu PostgreSQL, `Library` hoặc
`node_modules` từ máy phát triển. Có thể dùng hai build đã bàn giao để thử
player. Giải nén cả source và players ZIP vào cùng đích, giữ Backend, CMS và
Builds cùng cấp. Backend mặc định phục vụ Builds/ReleaseWebGL tại /game/;
không cần Unity Editor khi chỉ chạy bản build bàn giao. Với source-only,
thực hiện bước build3 trước khi gọi start-local.ps1 ở bước1.

1. Làm theo README. Dùng Unity 6000.3.12f1 với WebGL Build Support và
   Node 22 trở lên. Cài package từ lockfile. Chạy `npm.cmd run generate`
   và `scripts/start-local.ps1` trong Backend để tạo database cục bộ.
2. Build CMS rồi mở [CMS](http://localhost:3100/cms/). Tạo tài khoản giáo
   viên và học sinh mới. Xác nhận giáo viên vào được CMS và tạo được lớp.
3. Nếu kiểm chứng build từ source: import project và dùng `ProductionBuild.Batch`
   để build Windows x64 vào `Builds/ReleaseWindows/GameGiaoDuc.exe` và WebGL vào
   `Builds/ReleaseWebGL`. Dùng `PracticeWebGlBuild.Build` cho hai trò luyện tập
   ở `KnowledgeDefenseWebGL` và `MonsterBrawlWebGL`.
   Thư mục Builds có thể là thư mục bình thường.
   WebGL tại [localhost:3100/game/](http://localhost:3100/game/) dùng đúng
   tên thư mục này.
4. Dùng cùng một tài khoản học sinh để hoàn thành một bài Giáo trình, rồi
   mở lại từ nền tảng kia. Kiểm tra kết quả còn trong lịch sử. Để kiểm tra
   ADR-0011, giáo viên chia sẻ một chủ đề đã xuất bản qua lớp, học sinh
   nhập mã rồi kiểm tra danh sách lớp sau khi đăng nhập lại.
5. Ghi phiên bản Windows, Node, Unity, thời gian, bước đạt/chưa đạt và
   lỗi cụ thể nếu có. Có thể gửi ảnh kết quả và dòng lỗi cần thiết sau
   khi che mật khẩu, cookie, mã lớp và dữ liệu cá nhân.

6. Theo luồng mới: học sinh đăng nhập vào Giáo trình, mở Lớp của tôi từ điều hướng.
   Giáo viên tạo bộ trong My Sets, thêm các loại câu và chia sẻ
   cho lớp. Học sinh chơi đủ cả năm chế độ phù hợp, xem lại lịch sử sau logout/
   restart; giáo viên xem History → Chơi tự chọn và đối chiếu số câu/cặp đã chấm.
   Điểm/sao/mở khóa chính thức không được đổi vì chơi tự chọn.
7. Đổi tên và mật khẩu giáo viên trong Settings; mật khẩu cũ thất bại, mật khẩu mới
   đăng nhập được và phiên khác bị thu hồi. Mô phỏng mất mạng lúc tải hồ sơ, thử
   tải lại được. Ghi nhận thư mục/phiên bản source hoặc hash gói source đã dùng.

Nếu clone/extract xong không thấy Backend: chạy `Get-ChildItem` và vào thư mục
GameGiaoDuc thực sự chứa Backend, CMS, Assets trước khi làm theo README. Nếu
`node`/`npm.cmd` không được nhận diện, cài Node >=22 và mở lại terminal. Không
chạy npm ci ở thư mục ngoài Backend/CMS.

Kết quả thực tế trên máy thứ hai sẽ dùng để cập nhật Story008 AC3. Hồ sơ
hiện tại ghi nhận kiểm thử cài mới tách biệt trên máy phát triển.
