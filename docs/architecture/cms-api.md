# API CMS tối thiểu — ADR-0006 Accepted

Base `/api/v1/cms`. Dùng session/CSRF hiện tại, mọi POST yêu cầu X-CSRF-Token.
Student403; Teacher/Admin chỉ thao tác nội dung thuộc mình, không tin owner từ
request. GET content/preview là private Teacher, có answer key; không dùng DTO này
cho game. DTO Student hiện tại vẫn giấu answer key trước nộp bài.

| Route | Hành vi/payload |
|---|---|
| GET /content | Topics→Units→Levels/draft, questions/draft/latest revision, quizSets/draftHash |
| POST /topics | title, sortOrder; tạo DRAFT |
| POST /topics/:id/publish | {} |
| POST /units | topicId, title, sortOrder; tạo DRAFT |
| POST /units/:id/publish | {}; yêu cầu Topic published |
| POST /questions | text, explanation, options[{id,text}], correctOptionId; lưu draft |
| POST /questions/:id/open-draft | {}; mở/copy revision hiện hành nếu chưa có draft |
| POST /questions/:id/draft | question fields + version |
| POST /questions/:id/publish | version; kiểm tra MCQ, tạo revision mới bất biến |
| POST /quiz-sets | topicId, title, questionIds[]; danh sách nháp có thứ tự |
| POST /quiz-sets/:id/items | questionIds[], expectedHash; thay danh sách nháp |
| POST /quiz-sets/:id/publish | expectedHash; ít nhất10 MCQ published, pin revisions |
| POST /quiz-sets/:id/archive | {}; giữ published pointer và toàn bộ lịch sử |
| POST /levels | title, description, unitId, sortOrder, quizSetRevisionId nullable |
| POST /levels/:id/open-draft | {}; mở/copy published config |
| POST /levels/:id/draft | level fields + version; không chuyển vị trí bài published |
| GET /levels/:id/preview | draft, problems[], private questions[10] |
| POST /levels/:id/publish | version; validate, tạo LevelRevision, đổi pointer/metadata atomic |

409 DRAFT_VERSION_CONFLICT không ghi đè bản mới; 422 CONTENT_INVALID có
error.details[] cho thông tin còn thiếu; 403 CONTENT_FORBIDDEN/CMS_FORBIDDEN;
404 nội dung không tồn tại; request sai schema400. Publish khóa hàng parent;
publish Question/Level tăng version draft để lần publish stale trả409.
Publish Quiz Set với cùng ordered QuestionRevision IDs tái dùng revision hiện
hành và bật PUBLISHED (kể cả sau archive). Danh sách khác tạo revision mới.
New sessions pin revision đã publish; edits không thay SessionItem snapshots,
scoring hoặc kết quả hiện có. Session API/schemaVersion2 giữ nguyên.
