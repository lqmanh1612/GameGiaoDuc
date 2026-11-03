# Teacher CMS tối thiểu

Mở http://localhost:3100/cms/ sau khi API chạy. Giao diện React/TypeScript dùng
API cùng origin, cookie session và CSRF theo ADR-0002. Không lưu mật khẩu vào
localStorage/PlayerPrefs. Chỉ Teacher/Admin xem được nội dung do chính mình sở hữu.

Tại `C:/GameTTS/GameGiaoDuc/CMS`:

```powershell
npm ci
npm exec tsc -- --noEmit
npm run build
```

API phục vụ `CMS/dist`; sửa source cần build lại CMS, không cần build Unity.
Tại `Backend`, chạy `scripts/start-local.ps1` và `node --import tsx scripts/seed-teacher.ts`.
Script Teacher chỉ cấp tài khoản phát triển mới; không bật migration owner hay
ghi đè mật khẩu tài khoản sẵn có. Tên/mật khẩu ở `Backend/.runtime/config.json`
(tệp riêng chứa bí mật, không chia sẻ/commit). Teacher không được xem seed legacy
thuộc migration owner. Hãy tạo nội dung mới dưới tài khoản Teacher.

Luồng soạn:

1. Ngân hàng câu hỏi: soạn MCQ 2–4 đáp án, chọn một đáp án đúng, giải thích;
   lưu nháp rồi xuất bản ít nhất 10 câu.
2. Chủ đề và bài học: tạo chủ đề, xuất bản; tạo chương, xuất bản.
3. Quiz Set: chọn chủ đề, tên và câu đã publish; tạo nháp rồi xuất bản.
4. Bài học: chọn Classic Quiz, Đúng/Sai hoặc Ghép cặp; chọn chương và phiên bản Quiz Set; nhập tên/mục tiêu/thứ tự;
   lưu nháp, xem trước và xuất bản. Người học tải lại lộ trình.

Sửa câu hỏi cần publish câu hỏi, publish lại Quiz Set, chọn phiên bản Quiz Set mới
trong bản nháp bài học rồi publish bài học. Không tự cập nhật các bài đang pin bản
cũ. Nội dung cũ, phiên đang chơi, điểm và lịch sử giữ nguyên. Nút publish/preview
khóa khi biểu mẫu chưa lưu. Lỗi version409 cần mở lại bản nháp trước khi sửa tiếp.
Quiz Set archive chặn phiên chơi mới, không xóa phiên/kết quả cũ; publish phục hồi
trạng thái phát hành. Danh sách QA mang tên `CMS QA ...` là nội dung kiểm thử,
chưa phải chương trình học đã được giáo viên thẩm định.

Giới hạn: Classic/Đúng-Sai 10 câu, 15 giây/câu, pass60%; chưa chỉnh luật chấm điểm,
chưa chuyển vị trí bài đã publish, chưa sửa metadata Topic/Unit đã phát hành,
Matching cố định5 bảng,45 giây/bảng theo ADR0008. Chưa có tài khoản tự đăng ký hoặc dashboard báo cáo.

Kiểm thử backend: `npm test` trong Backend. Browser QA:
`node --import tsx scripts/verify-cms-browser.ts` (cần Playwright/Chromium tại
đường dẫn của môi trường kiểm thử ghi trong script). Lệnh tạo nội dung QA mới;
`--resume` dùng stamp trong evidence/failure.json để tiếp tục phần Unity đã dừng.

Migration `202610300003_cms_drafts` chỉ thêm QuestionDraft/LevelDraft, đã được duyệt
qua ADR-0006. Bản sao trước migration là gzip JSON các bảng public trong
`Backend/.runtime/backups`, không phải pg_dump; đã kiểm tra đọc lại và đối chiếu
lịch sử ngay sau migration, chưa diễn tập restore. Không restore đè DB hiện tại
vì sẽ làm mất các phiên chơi/nội dung tạo sau backup.

Bổ sung2026-11-01: đã diễn tập bản snapshot đầy đủ trước Matching trên database
riêng,21bảng khớp toàn bộ hàng. Xem matching/backup-restore.json trong QA evidence.
Backup JSON v1 cần biết múi giờ Node máy gốc (bản này Asia/Saigon); bộ phục hồi
không tự suy đoán múi giờ và không ghi đè database đang chạy.

## True/False extension2026-11-01
Choose Loại câu hỏi = Đúng/Sai for a new question. Exactly two immutable options
Đúng/Sai are provided; select the correct boolean answer and explanation, save
and publish. Mixed QuizSets are supported: at least1question to publish a set;
each Level separately requires10questions of its selected mode. Select Loại
minigame=Đúng/Sai in Level Editor, save/preview/publish. Existing Classic payload,
rules and history unchanged.

## Matching extension2026-11-01
ADR0008 explicitly approved. Choose Ghép cặp in Question Bank, select3–6 rows;
each row defines the correct left/right pair. Text must be nonempty and unique
within each column. Save/publish at least5 boards; publish a QuizSet and select
Ghép cặp for the Level. Preview reports5 boards and45 seconds/board. The learner
receives independently shuffled columns with opaque session IDs; private mappings
appear only after the official submission. At deadline the current mapping is
submitted; within server grace2000ms correct pairs keep base/combo and speed0.
Accuracy uses total pairs, not a mean of board percentages. Existing modes keep
rulesv1 and snapshots. Windows/WebGL acceptance evidence is tracked separately
under production/qa/evidence/matching; source support alone is not platform sign-off.

## Reports and Admin2026-11-01
ADR0009 activated after Matching passed. Báo cáo shows owned completed sessions
for Teacher and global statistics for Admin: learners/completions/passes, mean
session accuracy, weighted unit accuracy, mode/Level/pinned QuizSet revision groups.
Difficulty requires5completed attempts per question revision. Matching counts pairs.
Empty means no data, not0% mastery. Admin process-lifetime error counters reset at restart.

Explicitly run Backend/scripts/seed-admin.ts locally to create a NEW Admin;
credentials stay in .runtime/config.json. It refuses existing-account promotion/
overwrite and production. Admin Quản trị can create accounts, edit another user's
role/active state, and archive content. Changed role/active revokes all target
cookies; reactivation requires login. Self-change and last-Admin loss are blocked.
No hard delete, ownership transfer, public registration or password reset.
Admin accesses all CMS content; Teacher keeps own-content boundaries. Archive
blocks new sessions while active snapshots/history/progress remain.
Technical verification:11backendgroups, CMS strictTS/build, actual browser flows;
production/qa/evidence/dashboard-admin/report.md. Full GDD authoring/delivery
acceptance is separate; published Topic/Unit metadata editing still deferred.
