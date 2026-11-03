# ADR-0006 — CMS tối thiểu: bản nháp tách dữ liệu đã publish

Status: ACCEPTED — 2026-10-30. Người dùng phê duyệt ADR-0006 và triển khai CMS trong chat; migration bổ sung hai bảng được phép áp dụng sau backup.
Phụ thuộc ADR-0001/0002/0003/0004/0005 đã Accepted.
Nguồn: user yêu cầu nghiệm thu slice rồi triển khai CMS tối thiểu; GDD v2 §7–10.

## Vấn đề cụ thể
Schema hiện có LevelRevision/QuizSetRevision bất biến và published pointers.
Nhưng chưa có nơi lưu riêng bản nháp sửa câu hỏi hoặc cấu hình level đang publish.
Ghi draft vào revision hiện tại sẽ phá snapshot; ghi thẳng Level.title/rules sẽ
lộ thay đổi chưa publish. Không dùng RAM/localStorage làm bản nháp duy nhất.

## Đề xuất quyết định để phê duyệt
Thêm hai bảng (không đổi JSON/rule hoặc FK của session cũ):
- QuestionDraft: một hàng/question, type, content JSON, answerKey JSON,
  version và updatedAt. QuestionRevision chỉ tạo mới khi Publish; không update.
- LevelDraft: một hàng/level, title, description, unitId, sortOrder,
  quizSetRevisionId nullable, gameMode, rules JSON, version và updatedAt.
  Publish kiểm tra đầy đủ rồi tạo LevelRevision, đổi published pointer và metadata
  hiển thị trong cùng transaction. Student vẫn chỉ thấy phiên bản đã publish.

QuizSetItem hiện có là danh sách đang soạn; QuizSetRevisionItem giữ bản đã publish.
Không cần thay schema phần đó. Draft không làm mất published pointer/status hiện có.
Topic/Unit ở CMS tối thiểu chỉ tạo bản DRAFT và publish; chỉnh/reorder metadata đã
publish được hoãn cho thiết kế draft tương ứng, không sửa ngầm thứ tự progression.

Ownership lấy từ session và parent Topic; server không tin ownerUserId do client gửi.
Student gọi CMS hoặc Teacher truy cập nội dung của người khác: 403, không thay dữ liệu.
Draft edit yêu cầu version hiện tại; lệch version trả 409. Publish khóa hàng parent,
kiểm tra revision + ownership, đủ câu/option hợp lệ rồi mới commit revision/pointer.

## Phạm vi CMS đầu tiên
React + TypeScript, API Express + TypeScript hiện tại, PostgreSQL + Prisma hiện tại.
Teacher login bằng cookie/CSRF theo ADR-0002; không thêm Bearer/JWT/remember-me.
Question Bank MCQ → Quiz Set → Topic/Unit/Level → Preview → Publish.
Chỉ Classic: 10 câu, 15 giây, pass60, sao60/80/90 theo ADR-0003. Chưa mở UI chỉnh
công thức/threshold/grace; TF/Matching/admin/dashboard báo cáo nâng cao nằm ngoài.
Tài khoản Teacher dev cấp bằng script cục bộ, không bật tài khoản migration owner
đang bị khóa, không nhúng mật khẩu/token vào CMS hoặc build.

## Migration và tương thích
SQL dự thảo ở proposals/cms-draft-schema.sql, ngoài prisma/migrations nên startup
không thể tự áp dụng. Sau approval mới viết Prisma models/migration có version.
Tạo bảng trống, FK Restrict, không backfill/ghi lại session, submission, result,
progress hoặc revisions cũ. Published content hiện tại tiếp tục chạy khi chưa có draft.
Mở editor lần đầu copy revision hiện hành vào draft qua server có ownership; chỉ
thực hiện theo hành động edit của Teacher, không tự sửa dữ liệu khi khởi động.

Rollback: dừng dùng CMS draft; bảng mới có thể giữ nguyên để không mất bản soạn.
Không DROP bảng/khôi phục DB đè lịch sử. Backup DB trước migration khi được duyệt.

## Kiểm thử bắt buộc trước nghiệm thu CMS
- LP-01: Teacher tạo/publish chain mới, Unity tải lại thấy bài không rebuild.
- LP-07: phiên đang chơi giữ keys/rules/revisions khi Teacher publish mới.
- LP-08: thiếu câu trả lỗi chi tiết, không publish dở.
- LP-11: Student và Teacher khác không ghi được nội dung ngoài quyền.
- LP-19: draft không xuất hiện cho Student; edit chưa publish không đổi path hiện tại.
- Xung đột version 409; publish trùng/concurrent không ghi đè revision cũ.

## Điều cần người dùng duyệt
Chấp thuận hai bảng draft và quy trình publish/giới hạn CMS nêu trên. Đây là đề
xuất bổ sung persisted data contract; không coi yêu cầu CMS chung là chấp thuận
ngầm schema. Không thay quyết định auth, scoring, snapshots đã được khóa.

## Implementation record — 2026-10-30
Approval recorded above supersedes the pending language in original proposal.
Actual migration: Backend/prisma/migrations/202610300003_cms_drafts/migration.sql.
Prisma models/generated client and CMS/API implemented; backup and scoped tests
recorded in production/qa/evidence/minimum-cms/report.md. Filename retained for links.
