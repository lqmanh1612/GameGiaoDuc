# Teacher CMS tối thiểu

## Admin soạn giáo trình — ADR-0018

Luồng mặc định mới (Story014,2026-11-23): **Giáo trình → chương → Thêm bài học →
tên bài → Bắt đầu soạn → Xem trước và xuất bản → Xuất bản bài**. Chủ đề/chương
được kế thừa; bài mới tự xếp cuối chương. Dùng chung MySetsPanel với Teacher,
có nhân bản câu, lưu/thêm tiếp, giải thích thu gọn và trạng thái lưu nháp.
Không có autosave: lưu câu trước khi chuyển câu hoặc xem trước; cảnh báo khi bỏ
thay đổi chưa lưu. Chế độ mặc định suy ra cho bộ chỉ có TF/Matching; bộ hỗn hợp
mặc định Classic và có thể chọn lại tại preview. Luật/count vẫn do API kiểm tra.

Xem trước chuẩn bị bản bộ và lưu nháp bài; **chỉ nút Xuất bản bài** mới làm bài
hiện cho học sinh. Sau lỗi không rõ kết quả tạo bài, về giáo trình và mở lại nháp
đã có để tránh tạo trùng. Bộ câu hỏi được lưu server ngay; trước lần chuẩn bị
preview đầu tiên, vị trí chương là ngữ cảnh UI. Nếu tải lại, tìm bộ dưới mục
“Bộ câu hỏi có sẵn / bản nháp chưa gắn bài”, chọn chương để tiếp tục.

Các màn cũ bên dưới nằm trong **Quản lý nâng cao**. Topic/Unit mới tạo tại đó.
“Soạn câu hỏi” mở đúng nguồn của bài ngay cả khi bài pin một phiên bản bộ cũ.
Tên bài cũ được giữ khi chỉ sửa câu; chủ động lưu tên bộ trong editor sẽ đổi
tên nháp của bài đang chọn, có hiệu lực sau xuất bản. Không đổi bài khác.

### Luồng nâng cao được giữ lại

Đăng nhập Admin → **Bộ câu hỏi giáo trình** → chọn chủ đề giáo trình có sẵn →
đặt tên và **Tạo bộ**. Thêm/sửa/sắp xếp câu trực tiếp giống editor của giáo viên,
hỗ trợ Trắc nghiệm, Đúng/Sai và Ghép cặp. Không có bước chọn lớp.

Chọn **Phát hành bộ và gắn giáo trình** → chọn chương, bài mới hoặc bài hiện có,
chế độ → **Lưu/gắn nháp và xem trước** → **Xuất bản bài**. Chủ đề/chương cần được
xuất bản trước (tạo trong **Chủ đề và bài học**). Preview báo rõ thiếu câu đúng
loại theo luật bài hiện hành; không thay số câu, thời gian hay điểm.

Phát hành bộ thành công chưa đồng nghĩa bài đã cập nhật. Chỉ bài được xuất bản
tường minh mới dùng bản bộ đã chọn cho lượt mới; bài khác, lượt đang chơi và
kết quả/tiến độ cũ giữ nguyên. Vị trí bài đã xuất bản bị khóa. Khi có xung đột
hoặc chưa nhận xác nhận, tải lại và chọn lại bài nháp trước khi thao tác tiếp.

Với bộ cũ chỉ có câu trong bản phát hành, dùng **Nạp câu từ bản phát hành** để
tạo các câu nháp riêng; không sửa câu/revision nguồn. Các màn quản lý nâng cao
vẫn còn cho nội dung cũ. Luồng Teacher vẫn là **My Sets → Chia sẻ cho lớp**.

## Lối vào theo vai trò — Story010

Mở http://localhost:3100/ sau khi triển khai backend và migration ADR-0011.
Học sinh có thể tự đăng ký trên trang CMS, sau đó đăng nhập trong game để vào
**Giáo trình** hoặc **Lớp của tôi**. Mã lớp nhập một lần để gia nhập.
Giáo viên chọn **Đăng nhập giáo viên**, soạn câu hỏi, chuẩn bị chủ đề/chương,
tạo Quiz Set, tạo bài học, xem trước và xuất bản, rồi xem báo cáo nội dung sở hữu.
Admin chọn **Đăng nhập Admin**; sau đăng nhập mở ngay Quản trị để cấp tài khoản,
quản lý quyền/trạng thái, hoặc chuyển sang quản trị nội dung và báo cáo hệ thống.
Quyền thật lấy từ server; chọn nút Admin không cấp thêm quyền cho tài khoản.

Theo ADR-0019, các khu `#login/student`, `#login/teacher`, `#login/admin` chỉ
đăng nhập tài khoản đúng vai trò. Sai vai trò hiện lỗi ngay trên form, không tự
chuyển trang. Phiên sẵn có khác vai trò cũng giữ nguyên khu đang mở; có thể quay
lại đúng khu hoặc đăng nhập tài khoản phù hợp. Cookie/CSRF và dữ liệu cũ giữ nguyên.

Trong **Lớp học**, giáo viên tạo lớp, gắn chủ đề đã xuất bản, nhận mã, quản lý
thành viên và xem báo cáo tổng hợp. Giao diện hiển thị mã khi tạo hoặc đổi mã.
Sĩ số lớp và số học sinh có lượt hoàn thành được hiển thị riêng. Chi tiết API
tại `docs/architecture/adr-0011-api.md`.

Mở http://localhost:3100/cms/ sau khi API chạy. Giao diện React/TypeScript dùng
API cùng origin, cookie session và CSRF theo ADR-0002. Không lưu mật khẩu vào
localStorage/PlayerPrefs. Teacher quản lý nội dung sở hữu; Admin quản trị toàn hệ thống theo ADR-0009.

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
Matching cố định 5 bảng, 45 giây/bảng theo ADR-0008. Báo cáo tổng hợp và Admin
đã có theo Story007. Tự đăng ký và quản lý lớp dùng API ADR-0011.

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


### Xóa bộ câu hỏi

Teacher: My Sets → Xóa bộ trên thẻ hoặc trong editor. Admin: Bộ câu hỏi giáo trình
(trong quản lý nâng cao hoặc editor bài học) → Xóa bộ; Quiz Set nâng cao cho phép
quản trị cả bộ của giáo viên khác theo quyền hiện có. Có xác nhận tên bộ và thay
đổi chưa lưu; nút bị khóa trong lúc gửi. Lỗi không có xác nhận giữ thẻ để tải lại.

Thao tác dùng POST /cms/quiz-sets/:id/archive hiện có (ADR0009/0013/0015/0018),
không xóa hàng database, revision, câu hỏi dùng chung hay lịch sử. My Sets ẩn bộ
ARCHIVED; màn nâng cao vẫn hiện trạng thái và nút Đã xóa bị khóa. Mở lại một bộ
đã archive qua bài giáo trình hiển thị rõ trạng thái; phục hồi qua publication
validation hiện có, không thêm nút toggle trạng thái.

Không mở lượt mới từ bộ đã xóa. Lượt luyện tập đang chơi bị thu hồi quyền nộp
thêm đáp án theo ADR0015, nhưng lịch sử/câu đã nộp giữ nguyên. Phiên giáo trình
đã bắt đầu dùng snapshot hiện có theo ADR0009. Chủ đề, Level và các liên kết cũ
không tự bị xóa; Admin cần gắn bộ khác cho bài nếu muốn tiếp tục mở lượt mới.

Kiểm thử: từ Backend chạy node --import tsx scripts/verify-pilot-acceptance.mjs
--set-removal; dùng database QA riêng và tự dọn. Evidence: production/qa/evidence/
set-removal. Không cần build lại Unity hay áp migration.
