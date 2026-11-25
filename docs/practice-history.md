# Lịch sử và báo cáo Chơi tự chọn

ADR-0015 được duyệt ngày 22/11/2026. Dữ liệu mới nằm trong PracticeRun,
PracticeItem và PracticeAnswer, tách biệt GameSession/Submission/progress chính thức.
Migration: `Backend/prisma/migrations/202611220006_practice_history/migration.sql`.

Giáo viên mở **History → Chơi tự chọn** để lọc theo lớp, bộ, trò và khoảng ngày.
Mặc định 30 ngày; có phân trang. Tổng hợp tối đa 5.000 lượt mới nhất và báo rõ nếu
bị giới hạn. Tab **Bài học chính thức** giữ báo cáo cũ. Học sinh mở **Lịch sử Chơi
tự chọn** trong trang chính để xem các lượt của chính mình.

**Tiến trình trả lời** là số lượt câu đã gửi tới server trên số câu của trò. Câu
lặp tính riêng; Matching tính độ chính xác theo từng cặp. **Đã trả lời đủ** nghĩa
là toàn bộ chuỗi câu đã được server chấm, không có nghĩa học sinh thắng game.
Thắng/thua Knowledge Defense/Monster Brawl chỉ là thông tin client chưa xác minh.
Không dùng kết quả này để cấp sao, mở khóa bài hay cộng điểm giáo trình.

Chơi lại tạo lượt mới; lượt đang dở trước đó được đánh dấu dừng giữa chừng. Sau một
giờ, lượt chưa hoàn thành hết hạn. Câu hỏi/đáp án và thứ tự được pin theo phiên bản
tại lúc bắt đầu. Cập nhật CMS không sửa lại kết quả cũ. Retry cùng đáp án không
ghi trùng; gửi đáp án khác cho câu đã chấm bị từ chối.

Lượt cũ từng chỉ ở RAM không thể tái tạo. Báo cáo chỉ có dữ liệu từ khi tính năng
được bật; không tạo dữ liệu lịch sử giả. Không có tác vụ tự xóa lịch sử mới.

## API

- POST `/practice/runs` có requestId tùy chọn cho retry tạo lượt.
- GET `/practice/runs/:id` trả presentation/feedback và trạng thái, không trả key.
- POST `/practice/runs/:id/answers` ghi có khóa hàng và unique itemId.
- POST `/practice/runs/:id/finish` ghi thông tin outcome chưa xác minh nếu có.
- GET `/practice/history` chỉ lịch sử học sinh hiện tại.
- GET `/practice/reports` chỉ Teacher sở hữu cả bộ và lớp; Admin toàn hệ thống.

Toàn bộ dưới `/api/v1`, giữ cookie/CSRF. Thành viên bị gỡ không tiếp tục lượt đang
chơi nhưng vẫn xem được tóm tắt lịch sử của mình. Hồ sơ không công khai đáp án
riêng tư hoặc dữ liệu học sinh/giáo viên khác.

## Chạy kiểm chứng

Từ Backend, database local đang chạy:

```powershell
npm.cmd run build
node --import tsx scripts/verify-completion.mjs
node --import tsx scripts/verify-completion.mjs --entry-only
node --import tsx scripts/verify-completion.mjs --browser
```

Helper tạo database QA riêng và dọn sau mỗi lần. Browser QA cần Playwright qua
PLAYWRIGHT_MODULE hoặc runtime kiểm thử đã cấu hình, cùng Chromium. Các build
WebGL hiện hành phải có trước khi chạy cả 5 trò. Không dùng tên database thật
để thay database QA trong các bộ kiểm thử này.
# UX before pilot — 2026-11-25

Teacher History → Chơi tự chọn now includes per-set accuracy and questions to
review. Accuracy uses only ANSWERED runs; Matching counts each pair. Difficult
questions need five submitted answers in completed runs per revision, including
repeats, and do not measure mastery. Pick a class and set then apply filters to
compare current members with students who submitted answers. This is scoped to
the applied dates/mode; capped reports do not label students as missing work.

The existing GET /practice/reports adds `insights`: `learnerIds` (at least one
stored answer), `bySet` (runs, completed, learners, correctUnits, totalUnits,
accuracy), `difficultyMinimumAttempts`, and `difficultQuestions` (revisionId,
text, attempts, correctUnits, totalUnits, accuracy). All use the same authorized,
filtered latest-5000 rows as the existing report. No schema/scoring/auth change.

Student practice results prioritize accuracy, review, replay and return-to-set.
The shared CMS editor shows inline readiness and draft/publication guidance.
Evidence: production/qa/evidence/pilot-ux/report.md.
