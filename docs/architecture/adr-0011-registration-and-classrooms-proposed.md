# ADR-0011 — Tự đăng ký và phân phối bài học theo lớp

## Trạng thái

ACCEPTED. Người dùng xác nhận “duyệt ADR-0011” sau khi xem bản mẫu.
Việc phân loại 8 chủ đề cũ đã chốt ngày 15/11/2026 sau khi đối chiếu PostgreSQL.
ADR này thay phần “No public registration” và phạm vi phân phối nội dung
của ADR-0009, mở rộng chính sách truy cập của ADR-0002. Không thay cookie session,
TTL, CSRF, bcrypt, scoring, snapshot hay quy tắc mở khóa đã được chấp nhận.

## Các quyết định sản phẩm đã chốt

1. Giáo viên tự đăng ký và sử dụng CMS ngay, không chờ Admin duyệt.
2. Nội dung chia thành hai loại: bài theo giáo trình có sẵn do Admin tạo và bài
   do giáo viên tạo, học sinh tham gia bằng mã lớp.
3. Học sinh nhập mã một lần để gia nhập; lưu quan hệ thành viên và hiển thị lớp
   trong “Lớp của tôi” khi đăng nhập lại. Đây không phải mã phòng multiplayer.
4. Quyền Admin không được tự đăng ký. Teacher không có quyền Admin hoặc quyền
   nội dung của giáo viên khác. Mã lớp chỉ cấp quyền tham gia lớp, không cấp vai trò.

Tự đăng ký học sinh là hướng thiết kế từ trao đổi trước, được đưa vào phương án
đăng ký STUDENT/TEACHER dưới đây; không tự thêm email, SSO hoặc khôi phục mật khẩu.

## Phương án đã duyệt

### Tài khoản

- Biểu mẫu tên hiển thị, tên đăng nhập duy nhất, mật khẩu và xác nhận mật khẩu.
  Server chỉ nhận các vai trò STUDENT/TEACHER theo allowlist, từ chối ADMIN và
  các trường đặc quyền. Tài khoản giáo viên hợp lệ được hoạt động ngay.
- Giữ yêu cầu mật khẩu hiện có: ít nhất12ký tự, tối đa72byte UTF-8, bcrypt cost12.
  CSRF cho POST đăng ký, validation bounded và rate limit riêng trước thao tác băm.
  Không ghi mật khẩu, cookie, mã lớp hoặc dữ liệu biểu mẫu vào log/analytics.
- Đăng ký xong chuyển về đăng nhập hiện tại; không tạo thêm cơ chế tự đăng nhập,
  JWT, ghi credentials vào storage hoặc thay thời hạn phiên. Admin vẫn có thể
  cấp tài khoản, khóa/đổi quyền và thu hồi phiên theo ADR-0009.

### Hai khu vực học tập

| Khu vực | Người tạo | Người học được thấy |
|---|---|---|
| Giáo trình | Admin | Học sinh đã đăng nhập, chỉ nội dung được xuất bản |
| Lớp của tôi | Giáo viên | Thành viên lớp, chỉ các bài đã xuất bản và được gắn vào lớp |

Giáo trình mở cho học sinh đã đăng nhập là đề xuất phân phối, không mở nội dung
cho khách chưa đăng nhập. Loại phân phối phải được lưu rõ trên dữ liệu, không
suy luận từ vai trò hiện tại của chủ sở hữu: đổi quyền tài khoản không được tự
biến bài của giáo viên thành giáo trình hoặc ngược lại.

### Lớp, mã lớp và thành viên

- Giáo viên tạo lớp và gắn chủ đề/lộ trình thuộc quyền sở hữu vào lớp. Chủ đề giữ
  chuỗi Topic → Unit → Level → QuizSet revision hiện có. Giai đoạn đầu chia sẻ
  theo cả chủ đề/lộ trình để giữ thứ tự mở khóa; không tách riêng một Level làm
  thay đổi prerequisite. Một chủ đề có thể dùng ở nhiều lớp, không sao chép bài.
- Server sinh mã ngẫu nhiên khó đoán, đề xuất10ký tự base32, unique, rate limit
  nhập mã và lưu hash để tra cứu. Mã là lời mời có thể được chuyển tiếp, không
  phải xác minh danh tính học sinh. Ai có mã và tài khoản học sinh hợp lệ đều có
  thể gia nhập ngay. Teacher có thể đổi/vô hiệu mã để chặn lượt gia nhập mới.
- Join yêu cầu đăng nhập STUDENT và CSRF, idempotent theo cặp lớp/học sinh.
  Đổi mã không xóa thành viên đã tham gia. Đề xuất cho giáo viên gỡ thành viên
  và đóng lớp bằng trạng thái, không hard-delete lịch sử. Chỉ chủ lớp hoặc Admin
  được xem danh sách thành viên, số lượng hoặc quản lý mã.
- Server kiểm tra phạm vi ở mọi API liệt kê, truy cập trực tiếp bằng ID và tạo
  lượt chơi; không chỉ lọc giao diện. Biết ID hoặc có mã cũ không được vượt quyền.
  Kiểm tra trạng thái lớp/thành viên/owner active, published/archive tại request.

### Thay đổi dữ liệu dự kiến, chưa áp dụng

- Classroom: chủ sở hữu, tên, trạng thái, hash mã đang dùng, timestamps.
- ClassEnrollment: lớp, học sinh, trạng thái, thời điểm tham gia; unique hai ID.
- ClassTopic: liên kết lớp/chủ đề, unique hai ID; validate cùng chủ sở hữu.
- Topic: loại phân phối rõ ràng, không dựa vào role của owner tại thời điểm đọc.
- GameSession: ngữ cảnh lớp nullable cho lượt chơi mới để phân biệt báo cáo lớp.
  Nội dung/session vẫn dùng các revision và rules snapshot hiện có.

Mô hình đã được tích hợp vào Prisma schema và migration
`202611150004_registration_and_classrooms`.
Không bổ sung TopicDraft/UnitDraft hoặc triển khai backlog ADR-0010 ngầm.

### Tiến độ, báo cáo và tương thích

- Đề xuất giữ tiến độ/best hiện tại theo học sinh/Level, kể cả khi cùng bài được
  gắn vào nhiều lớp. Lượt chơi mới ghi lớp đã mở bài để báo cáo đúng ngữ cảnh.
  Không tạo điểm/tiến độ riêng cho từng lớp nếu chưa có ADR thay thế.
- Đổi mã/gỡ thành viên/đóng lớp không xóa kết quả. Đề xuất lượt đã tạo hợp lệ
  tiếp tục hoàn thành theo snapshot và thời hạn hiện có; chặn lượt chơi mới khi
  không còn quyền. Người học vẫn xem lịch sử của chính mình.
- Danh sách thành viên và sĩ số chỉ của lớp được phép xem; không công khai toàn
  bộ học sinh. Báo cáo lớp lọc ngữ cảnh lớp của lượt chơi, không quy lịch sử cũ
  vào lớp mới. Bảng chi tiết tiến độ/đáp án từng học sinh cần tiêu chí riêng,
  không coi là đã được triển khai hoặc được cho phép chỉ bởi việc thêm mã lớp.
- API hiện /topics và publishedPath phân phối mọi nội dung đã publish. Cần thay
  bằng policy dùng chung, bao phủ endpoints legacy/start/detail/units và đường
  truy cập khác. Quyền CMS hiện có và báo cáo legacy không được mở rộng ngầm.
- Trước migration: backup/restore vào DB riêng, kiểm kê toàn bộ chủ đề/owner và
  lập mapping nội dung cũ sang loại phân phối. Không tự gán dữ liệu Teacher cũ
  thành giáo trình, tạo lớp giả hoặc suy luận loại bài từ role của seed owner.
  Mapping dữ liệu cũ phải được xem xét trước khi chuyển chính sách hiển thị.
- Chỉ migration additive; giữ ID, các revision và lịch sử. Không sửa migrations
  đã áp dụng, chuyển ownership, tính lại điểm hoặc nhân bản GDD.

## Luồng giao diện dự kiến

- Trang vào → đăng ký học sinh/giáo viên hoặc đăng nhập hiện tại.
- Học sinh → “Giáo trình” / “Lớp của tôi” → nhập mã để tham gia lớp → chọn lớp →
  chủ đề → lộ trình → chơi bài; không phải nhập mã lại mỗi lần.
- Giáo viên → đăng ký → đăng nhập CMS → tạo lớp → soạn/xuất bản nội dung → gắn
  chủ đề vào lớp → chia sẻ mã → xem thành viên và báo cáo trong phạm vi cho phép.
- Admin → soạn giáo trình và quản trị tài khoản/nội dung/lớp theo quyền server.

## Kiểm chứng bắt buộc trước nghiệm thu triển khai

Đăng ký Student/Teacher hợp lệ; chặn ADMIN và mass assignment; duplicate username;
validation/rate limit/CSRF; Teacher dùng CMS ngay nhưng không vượt ownership.
Join lần đầu/lặp lại, duy trì membership sau relogin, mã sai/cũ/đã vô hiệu;
người ngoài lớp đoán ID không đọc/khởi tạo lượt chơi được. Kiểm tra không rò rỉ
answer key/roster/mã qua danh sách/report/log, đổi quyền/khóa tài khoản vẫn thu hồi
phiên. Gỡ thành viên/đóng lớp không xóa lịch sử, active-session policy nhất quán;
tiến độ dùng chung và báo cáo lớp không gán nhầm lượt cũ. Windows/WebGL giữ cookie
transport và kiểm tra đầy đủ luồng mới. Kiểm thử migration trên bản sao trước DB thật.

## Triển khai

Bản mẫu đăng ký và hai khu vực học tập đã có. Thứ tự triển khai là đăng ký,
lớp và quyền nội dung, rồi tích hợp và kiểm thử Windows/WebGL. Dùng
[bảng phân loại đã chốt](adr-0011-legacy-topic-mapping.md) cho đợt chuyển dữ liệu.
Kiểm tra lại danh sách UUID và chạy thử migration trên bản sao trước khi áp dụng.

Backend, CMS và Unity đã tích hợp [hợp đồng API](adr-0011-api.md). Luồng đăng ký,
tạo lớp, nhập mã và hoàn thành một bài Classic đã qua kiểm thử Windows/WebGL
trên database QA riêng. PostgreSQL cục bộ đã áp dụng migration ngày
15/11/2026, kiểm tra đầy đủ dữ liệu trước/sau và chạy smoke API cổng 3100.
