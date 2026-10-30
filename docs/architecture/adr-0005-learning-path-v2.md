# ADR-0005 — Learning Path v2, một Level một mode

Status: Accepted for scoped implementation — 2026-10-28.
Authorization: user yêu cầu cập nhật theo GDD_QuizLearningPath_v2_0.md và ưu tiên
Learning Path UI + một Level Classic hoàn chỉnh. Thay thế phần liên kết nội dung
LevelQuestion trực tiếp trong ADR-0004 cho session mới; không thay auth/scoring.

## Decision

Topic → Unit → Level. Level có nullable publishedRevisionId; LevelRevision bất
biến pin một QuizSetRevision, gameMode và rules. QuizSetRevision pin danh sách
QuestionRevision. New session pin LevelRevision và QuizSetRevision; mode từ server,
không nhận mode từ student. PLAYER chuyển thành STUDENT; thêm TEACHER và ownership
trên Topic/Question/QuizSet. Không xây CMS/TF/Matching trong đợt này.

Migration additive: giữ bảng legacy LevelQuestion và rules cũ để không mất dấu
vết; tạo Unit/QuizSet/LevelRevision tương đương cho nội dung cũ. Giữ nguyên session,
submission, progress, score lịch sử; revision FK nullable chỉ cho lịch sử cũ.
Owner nội dung legacy là tài khoản hệ thống bị khóa, không sinh credential login.
Không sửa migration đã áp dụng. Không reset database. New content bắt buộc owner.

Thứ tự mới là Unit.sortOrder rồi Level.sortOrder trong Topic. Level đầu Topic mở;
finish >=60% mở level published kế tiếp xuyên Unit, không thu hồi unlock/best cũ.
Read path tính trạng thái từ progress server; mode chưa hỗ trợ là disabled UI,
không giả gameplay. Existing Level3 câu giữ lại để bảo toàn thử nghiệm cũ; bài mới
Classic 10 câu riêng trên Topic Phân số. Không đưa nội dung vào Unity.

## Scope and compatibility

POST /game-sessions v1 request đổi bỏ mode, vẫn dùng requestId UUID cho retry.
Client Windows cũ chỉ dùng cho bằng chứng trước migration; build mới cần API mới.
New DTO contract schemaVersion=2. Legacy /levels giữ read alias. GET session đọc
lại status/feedback để phục hồi submission/finish có kết quả không chắc chắn.
Các ngưỡng scoring giữ ADR-0003; configurable thresholds ngoài default để sau.
Auth transport/TTL/cookie đề xuất trong GDD v2 còn DRAFT, chưa thay ADR-0002.
Matching grace DRAFT không thuộc implementation này và không đổi luật ngầm.

## UI and verification

uGUI + TMP, reusable prefab styles, theme tokens. Topic/Unit/nodes/10 questions
đọc API. Learning Path giữ scroll, LevelDetail, Classic HUD/feedback, Result,
replay/history/error/retry. Không màn chọn minigame. Assets/_Game giữ convention.
Không có SVG referenced tại thư mục GDD; dùng đặc tả chữ §5, ghi evidence thực.

Tests: bảo toàn dữ liệu migration, LP-03/04/05/06/07/08/10/13/19, routing Classic,
server-owned mode, cross-unit order, answer concealment. Screenshots Windows;
WebGL trạng thái kiểm chứng ghi riêng, không giả pass.

Change control: mọi thay đổi auth/scoring/schema sau baseline này vẫn cần ADR
superseding, impact và user approval theo AGENTS.md. GDD gốc không sửa/copy.
