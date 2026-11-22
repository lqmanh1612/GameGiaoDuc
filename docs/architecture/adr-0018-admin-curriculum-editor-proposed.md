# ADR-0018 — Trình soạn bộ câu hỏi giáo trình cho Admin

Status: ACCEPTED — user explicitly approved on 22/11/2026. Extends ADR0013's CLASSROOM-only editor boundary;
retains accepted ADR0002/0003/0004/0005/0006/0009/0010/0011.

## Luồng đề xuất

Admin → Bộ câu hỏi giáo trình → chọn Topic CURRICULUM hiện có → đặt tên bộ →
thêm/sửa/sắp xếp câu trong cùng editor với giáo viên → Phát hành bộ → chọn
chương, Level mới hoặc Level hiện có, mode → Lưu/gắn nháp → Xem trước → Xuất bản bài.
Các bước nằm cùng màn hình; không phải qua Ngân hàng câu hỏi/Quiz Set để soạn từng câu.
Topic/Unit mới vẫn tạo trong quản lý giáo trình hiện có, không tự sinh taxonomy ẩn.

Teacher giữ My Sets CLASSROOM và Chia sẻ cho lớp. Admin curriculum editor không
có chọn lớp; server từ chối Teacher/Student và Topic CLASSROOM tại route giáo trình.
Admin có quyền quản trị curriculum theo ADR0009; không đổi owner các bộ có sẵn.

## Dữ liệu và publication

Không thêm bảng/cột, migration hay thay JSON câu hỏi/rules/auth/scoring/unlock.
Tạo QuizSet trong Topic CURRICULUM đã chọn, không đổi distribution của bộ/lớp cũ.
Mở rộng guard editor cho Admin CURRICULUM, kể cả bộ đã gắn Level. Khi sửa câu
đang dùng chung hoặc thuộc người khác, copy-on-write về Admin, giữ câu/revision cũ.
Hash kiểm tra draft/question/revision; lưu xung đột409, không ghi đè ngầm.

Phát hành câu + QuizSet trong một transaction như teacher sharing, nhưng không
sửa tên/trạng thái Topic/Unit hoặc ClassTopic. Không tự repin các Level đang dùng.
Lưu/gắn Level dùng đúng các API draft/preview/publish hiện có, expected version
và yêu cầu cùng Topic. Mỗi Level vẫn một mode; count/timer/pass cố định hiện tại.
Không đổi thứ tự Unit/Level đã publish, không di chuyển Level khác Topic.

Hai pha có trạng thái rõ: bộ đã phát hành chưa có nghĩa Level đã đổi. Nếu gắn/
publish Level thất bại, giữ bộ đã phát hành, báo lỗi và cho tiếp tục đúng bước;
không báo "giáo trình đã cập nhật". Phiên chơi đang chạy, kết quả và progress cũ
giữ nguyên; Level mới/revision mới có hiệu lực sau bước publish bài học.

## Kiểm chứng

Admin tạo/sửa/phát hành bộ và gắn Level bằng editor mới, Student fetch nội dung
mới không rebuild; Teacher không gọi được route curriculum. Kiểm tra thiếu câu,
cross-topic, sai version/hash, copy-on-write, giữ phiên/revision/progress cũ,
published order guard và hồi quy teacher sharing. UI desktop/mobile, lỗi/retry.

## Approval

### UX addendum approved2026-11-23

User accepted the proposed simplification and shared Teacher editor. Admin now
starts inside a chapter, appends new lesson order automatically, edits questions,
then uses Preview and explicit Publish lesson. Existing set publish and versioned
Level draft/preview/publish remain separate backend operations coordinated by UI.
Preparing preview may publish the question set but never publishes the Level;
failure states must say the lesson is not confirmed published. No schema/auth/
scoring changes. Advanced tools retained. Location for an unattached question
draft is context until Level draft creation; reload can reopen that set under
its Topic and select a chapter. Do not claim cross-device chapter persistence
before Level draft exists. Legacy import remains explicit in the editor.

User explicitly approved “Duyệt ADR-0018 và triển khai” on22/11/2026 trước khi
mở rộng guard write của ADR0013 cho curriculum đã gắn Level.
Không thực hiện migration hoặc chuyển dữ liệu cũ trong tính năng này.

Compatibility: bộ legacy chỉ có QuizSetRevisionItem có thể nạp tường minh thành
các QuestionDraft riêng bằng editor; source revision không bị sửa. Giải thích
tùy chọn bị thiếu trong nội dung legacy được điền chuỗi rỗng trong bản nháp mới.
