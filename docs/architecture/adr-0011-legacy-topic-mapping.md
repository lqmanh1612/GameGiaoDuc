# Phân loại chủ đề cũ cho ADR-0011

Đã chốt ngày 15/11/2026 theo yêu cầu của người dùng. Truy vấn chỉ đọc PostgreSQL
cục bộ lúc 22:44 giờ Việt Nam, đối chiếu theo UUID với bản sao nghiệm thu ngày
03/11/2026 lúc 15:50. Cả 8 chủ đề có cùng ID, tên, chủ sở hữu, trạng thái và
số Level đã xuất bản. Không có chủ đề thêm hoặc thiếu.

| ID chủ đề | Tên | Hiện trạng | Level đã xuất bản | Lượt chơi | Bản ghi tiến độ | Phân loại khi chuyển đổi |
| --- | --- | --- | ---: | ---: | ---: | --- |
| `10000000-0000-4000-8000-000000000001` | Khoa học cơ bản | Đã xuất bản | 1 | 4 | 1 | Giáo trình |
| `11000000-0000-4000-8000-000000000001` | Khám phá phân số | Đã xuất bản | 1 | 7 | 1 | Giáo trình |
| `c8ebc66a-53aa-4ec2-8c24-61ce432400f8` | CMS QA 1793365888164 | Nháp | 0 | 0 | 0 | Nội dung lớp, giữ nháp trong CMS |
| `5bc3a07b-e9c8-4157-9bd2-e44b6f3c0e9b` | CMS QA 1793365960954 | Đã xuất bản | 1 | 0 | 0 | Nội dung lớp, chưa gắn lớp |
| `13f9df54-0bd5-4dc5-95d3-33d19b8446f4` | CMS QA 1793366065497 | Đã xuất bản | 1 | 6 | 1 | Nội dung lớp, chưa gắn lớp |
| `c7ef69a5-f0d4-45d3-927e-102b031933c1` | TF QA 1793521505547 | Đã xuất bản | 1 | 3 | 1 | Nội dung lớp, chưa gắn lớp |
| `278c2068-07ac-4584-9ec4-4f703b0f035e` | Matching QA 1793525201225 | Đã xuất bản | 1 | 3 | 1 | Nội dung lớp, chưa gắn lớp |
| `aadd8e08-497b-4935-ab81-175ecbe554d2` | MVP acceptance 1793694375515 | Đã xuất bản | 3 | 9 | 6 | Nội dung lớp, chưa gắn lớp |

Chủ đề MVP acceptance tăng từ 6 lên 9 lượt chơi và từ 3 lên 6 bản ghi tiến
độ. Các chủ đề khác khớp số liệu trong bản sao. Lượt chơi tính mọi trạng thái.

Hai chủ đề Giáo trình là dữ liệu seed do tài khoản kỹ thuật không hoạt động sở
hữu. Migration phân loại đúng hai UUID này và giữ chủ sở hữu. Quyền đọc Giáo
trình dựa trên loại phân phối và trạng thái xuất bản. Kiểm tra chủ lớp hoạt động
áp dụng cho nội dung lớp. Các chủ đề QA và nghiệm thu do giáo viên sở hữu và xuất
hiện cho học sinh sau khi giáo viên gắn chủ đề đã xuất bản vào lớp.

Trước khi chuyển dữ liệu, kiểm tra lại tập UUID để phát hiện chủ đề mới và thử
migration trên bản sao. So sánh ID bài, revision, lượt chơi, kết quả và tiến độ
trước và sau. Lịch sử cũ giữ nguyên bài đã chơi và ngữ cảnh lớp để trống. Bảng
này ghi quyết định phân loại.

Đợt thử đã đối chiếu lại đủ 8 UUID, không có ID thêm hoặc thiếu. Bản sao
PostgreSQL khớp dữ liệu nguồn trước khi chạy SQL. Sau migration, đối chiếu
toàn bộ giá trị trên các cột có sẵn của 21 bảng. Kết quả khớp, gồm 9 Level,
9 LevelRevision, 58 QuestionRevision, 7 QuizSetRevision, 32 GameSession,
228 Submission, 11 UserLevelProgress và 10 UserModeBest. Hai chủ đề được
phân loại Giáo trình, sáu chủ đề được phân loại nội dung lớp. Lượt chơi cũ
có ngữ cảnh lớp trống. Bản sao tạm đã được xóa sau kiểm tra.

SQL đã được tích hợp thành migration Prisma
`202611150004_registration_and_classrooms` và được thử lại qua `prisma migrate
deploy` trên bản sao. Dữ liệu kiểm chứng nằm tại
`production/qa/evidence/adr-0011/migration-rehearsal.json`. Lần chạy này chỉ
cập nhật schema của database thử.

Ngày 15/11/2026 đã kiểm lại đủ 8 UUID, sao lưu và áp dụng migration lên
database gameduc đang dùng. Đối chiếu 21 bảng cho kết quả khớp trên mọi cột
cũ. Bằng chứng áp dụng nằm tại
`production/qa/evidence/adr-0011/migration-applied-local.json`.
