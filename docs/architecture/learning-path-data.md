# ERD và dữ liệu GameGiaoDuc

Cập nhật: 22/11/2026. Trạng thái: mô tả schema đã triển khai, không phải đề xuất
migration. Nguồn chuẩn là [schema.prisma](../../Backend/prisma/schema.prisma),
[bảy migration SQL](../../Backend/prisma/migrations) và các quyết định
trong [ADR index](adr-index.md). GDD gốc v2.0 nằm ngoài dự án, được giữ nguyên.

Schema có **29 model, 186 trường scalar/enum và 51 quan hệ khóa ngoại**.
Bốn sơ đồ dưới đây chia theo trách nhiệm; entity tham chiếu có thể xuất hiện lại
ở sơ đồ khác. Mỗi model được khai báo trường một lần, mỗi FK được vẽ một lần.
Đây là mô hình ứng dụng, không bao gồm bảng quản lý `_prisma_migrations`.

## Cách đọc và phạm vi ràng buộc

- PK: khóa chính; FK: trường khóa ngoại; UK: trường unique đơn. Nhiều trường PK
  trong một entity là các thành phần của khóa chính ghép, không unique riêng lẻ.
- `nullable` là trường optional trong Prisma. Bảng khóa phía dưới liệt kê thêm
  mọi unique ghép; sơ đồ không giả định từng thành phần của unique ghép là unique.
- `||` = đúng một; `|o`/`o|` = không hoặc một; `o{` = không hoặc nhiều.
  Nét liền dành cho FK thuộc PK của child; nét đứt là FK không thuộc PK.
- Các FK khai báo trong schema dùng `onDelete: Restrict`. Không vẽ cascade xóa
  lịch sử. Quyền ADMIN/TEACHER/STUDENT, ownership, publication và trạng thái lớp
  được kiểm tra thêm ở API; không được suy ra rằng tất cả đều là CHECK/FK trong SQL.
- `AuthSession` ánh xạ tới bảng **auth_sessions** của connect-pg-simple:
  `sid`, `sess`, `expire`. `sess.userId` là liên kết logic trong JSON, **không
  có FK tới User** và có cả anonymous CSRF sessions. Vì vậy entity này đứng riêng.
- Cột đánh dấu private mô tả dữ liệu nội bộ, không phải quyền truy cập SQL mới.
  DTO công khai phải lọc riêng; server không trả answer key của câu chưa nộp.

## 1. Tài khoản, phiên đăng nhập và lớp học

```mermaid
erDiagram
  User {
    String verifiedEmail UK "nullable"
    DateTime emailVerifiedAt "nullable"
    String id PK
    String username UK
    String passwordHash "private"
    String displayName
    String role
    Boolean isActive
  }
  EmailToken {
    String id PK
    String userId FK
    String purpose
    String tokenHash UK "private"
    String targetEmail
    DateTime createdAt
    DateTime expiresAt
    DateTime consumedAt "nullable"
    DateTime revokedAt "nullable"
  }
  AuthSession {
    String sid PK "private"
    Json sess "private"
    DateTime expire
  }
  Classroom {
    String id PK
    String ownerUserId FK
    String name
    Boolean isActive
    String joinCodeHash UK "nullable"
    DateTime createdAt
    DateTime updatedAt
  }
  ClassEnrollment {
    String classroomId PK,FK
    String studentUserId PK,FK
    Boolean isActive
    DateTime joinedAt
  }
  ClassTopic {
    String classroomId PK,FK
    String topicId PK,FK
  }
  User ||..o{ EmailToken : "userId"
  User ||..o{ Classroom : "ownerUserId"
  Classroom ||--o{ ClassEnrollment : "classroomId"
  User ||--o{ ClassEnrollment : "studentUserId"
  Classroom ||--o{ ClassTopic : "classroomId"
  Topic ||--o{ ClassTopic : "topicId"
```

## 2. Nội dung, bản nháp và phiên bản xuất bản

```mermaid
erDiagram
  Topic {
    String id PK
    String title
    String status
    String ownerUserId FK
    Int sortOrder
    TopicDistribution distribution
  }
  TopicDraft {
    String topicId PK,FK
    String title
    Int sortOrder
    Int version
    DateTime updatedAt
  }
  Unit {
    String id PK
    String topicId FK
    String title
    Int sortOrder
    String status
  }
  UnitDraft {
    String unitId PK,FK
    String title
    Int sortOrder
    Int version
    DateTime updatedAt
  }
  Question {
    String id PK
    String type
    String status
    Int currentRevision
    String ownerUserId FK
  }
  QuestionDraft {
    String questionId PK,FK
    String type
    Json content
    Json answerKey "private"
    Int version
    DateTime updatedAt
  }
  QuestionRevision {
    String id PK
    String questionId FK
    Int revisionNumber
    Json content
    Json answerKey "private"
    DateTime publishedAt
  }
  QuizSet {
    String id PK
    String topicId FK
    String ownerUserId FK
    String title
    String status
    String publishedRevisionId FK,UK "nullable"
  }
  QuizSetItem {
    String quizSetId PK,FK
    String questionId PK,FK
    Int sortOrder
  }
  QuizSetRevision {
    String id PK
    String quizSetId FK
    Int revisionNumber
    DateTime publishedAt
  }
  QuizSetRevisionItem {
    String quizSetRevisionId PK,FK
    String questionRevisionId PK,FK
    Int sortOrder
  }
  Level {
    String id PK
    String topicId FK
    String title
    Int sortOrder
    String status
    Json rules
    String unitId FK
    String description
    String publishedRevisionId FK,UK "nullable"
  }
  LevelDraft {
    String levelId PK,FK
    String title
    String description
    String unitId FK
    Int sortOrder
    String quizSetRevisionId FK "nullable"
    String gameMode
    Json rules
    Int version
    DateTime updatedAt
  }
  LevelRevision {
    String id PK
    String levelId FK
    Int revisionNumber
    String quizSetRevisionId FK
    String gameMode
    Json rules
    DateTime publishedAt
  }
  LevelQuestion {
    String levelId PK,FK
    String questionId PK,FK
  }
  User ||..o{ Topic : "ownerUserId"
  Topic ||..o{ Level : "topicId"
  Unit ||..o{ Level : "unitId"
  LevelRevision |o..o| Level : "publishedRevisionId"
  User ||..o{ Question : "ownerUserId"
  Question ||..o{ QuestionRevision : "questionId"
  Level ||--o{ LevelQuestion : "levelId"
  Question ||--o{ LevelQuestion : "questionId"
  Topic ||..o{ Unit : "topicId"
  Topic ||--o| TopicDraft : "topicId"
  Unit ||--o| UnitDraft : "unitId"
  Topic ||..o{ QuizSet : "topicId"
  User ||..o{ QuizSet : "ownerUserId"
  QuizSetRevision |o..o| QuizSet : "publishedRevisionId"
  QuizSet ||--o{ QuizSetItem : "quizSetId"
  Question ||--o{ QuizSetItem : "questionId"
  QuizSet ||..o{ QuizSetRevision : "quizSetId"
  QuizSetRevision ||--o{ QuizSetRevisionItem : "quizSetRevisionId"
  QuestionRevision ||--o{ QuizSetRevisionItem : "questionRevisionId"
  Level ||..o{ LevelRevision : "levelId"
  QuizSetRevision ||..o{ LevelRevision : "quizSetRevisionId"
  Question ||--o| QuestionDraft : "questionId"
  Level ||--o| LevelDraft : "levelId"
  Unit ||..o{ LevelDraft : "unitId"
  QuizSetRevision |o..o{ LevelDraft : "quizSetRevisionId"
```

## 3. Lượt chơi chính thức, kết quả và tiến độ

```mermaid
erDiagram
  GameSession {
    String id PK
    String userId FK
    String levelId FK
    String mode
    String levelRevisionId FK "nullable"
    String quizSetRevisionId FK "nullable"
    String status
    Json rulesSnapshot
    String createKey
    Int streak
    Int totalScore
    Int correctUnits
    Int totalUnits
    Float accuracy
    Int earnedStars
    DateTime startedAt
    DateTime finishedAt "nullable"
    String classroomId FK "nullable"
  }
  SessionItem {
    String id PK
    String sessionId FK
    String questionRevisionId FK
    Int sequence
    Json presentation
    Json answerKey "private"
    DateTime startedAt "nullable"
    DateTime deadlineAt "nullable"
  }
  Submission {
    String id PK
    String itemId FK,UK
    Json answer
    Int correctUnits
    Int totalUnits
    Int awardedScore
    Json feedback
    DateTime submittedAt
  }
  UserLevelProgress {
    String userId PK,FK
    String levelId PK,FK
    Int bestStars
    Boolean isUnlocked
    DateTime lastCompletedAt "nullable"
  }
  UserModeBest {
    String userId PK,FK
    String levelId PK,FK
    String mode PK
    Int bestScore
  }
  User ||..o{ GameSession : "userId"
  Level ||..o{ GameSession : "levelId"
  LevelRevision |o..o{ GameSession : "levelRevisionId"
  QuizSetRevision |o..o{ GameSession : "quizSetRevisionId"
  Classroom |o..o{ GameSession : "classroomId"
  GameSession ||..o{ SessionItem : "sessionId"
  QuestionRevision ||..o{ SessionItem : "questionRevisionId"
  SessionItem ||..o| Submission : "itemId"
  User ||--o{ UserLevelProgress : "userId"
  Level ||--o{ UserLevelProgress : "levelId"
  User ||--o{ UserModeBest : "userId"
  Level ||--o{ UserModeBest : "levelId"
```

## 4. Luyện tập tự chọn

```mermaid
erDiagram
  PracticeRun {
    String id PK
    String studentUserId FK
    String contentOwnerUserId FK
    String classroomId FK
    String quizSetId FK
    String quizSetRevisionId FK
    String requestId
    String mode
    String title
    String status
    DateTime createdAt
    DateTime expiresAt
    DateTime lastActivityAt
    DateTime finishedAt "nullable"
    String clientOutcome "nullable"
  }
  PracticeItem {
    String id PK
    String runId FK
    Int index
    String questionRevisionId FK
    Json presentation
    Json answerKey "private"
    String explanation
  }
  PracticeAnswer {
    String itemId PK,FK
    String canonicalAnswer
    Int correctUnits
    Int totalUnits
    Json feedback
    DateTime answeredAt
  }
  User ||..o{ PracticeRun : "studentUserId"
  User ||..o{ PracticeRun : "contentOwnerUserId"
  Classroom ||..o{ PracticeRun : "classroomId"
  QuizSet ||..o{ PracticeRun : "quizSetId"
  QuizSetRevision ||..o{ PracticeRun : "quizSetRevisionId"
  PracticeRun ||..o{ PracticeItem : "runId"
  QuestionRevision ||..o{ PracticeItem : "questionRevisionId"
  PracticeItem ||--o| PracticeAnswer : "itemId"
```

## Khóa chính và unique theo schema

| Model Prisma | Bảng SQL | PK | Unique ngoài PK |
| --- | --- | --- | --- |
| `User` | `User` | `id` | `verifiedEmail`; `username` |
| `EmailToken` | `EmailToken` | `id` | `tokenHash` |
| `Topic` | `Topic` | `id` | — |
| `Classroom` | `Classroom` | `id` | `joinCodeHash` |
| `ClassEnrollment` | `ClassEnrollment` | `classroomId, studentUserId` | — |
| `ClassTopic` | `ClassTopic` | `classroomId, topicId` | — |
| `Level` | `Level` | `id` | `publishedRevisionId`; `(unitId, sortOrder)` |
| `Question` | `Question` | `id` | — |
| `QuestionRevision` | `QuestionRevision` | `id` | `(questionId, revisionNumber)` |
| `LevelQuestion` | `LevelQuestion` | `levelId, questionId` | — |
| `GameSession` | `GameSession` | `id` | `(userId, createKey)` |
| `SessionItem` | `SessionItem` | `id` | `(sessionId, sequence)` |
| `Submission` | `Submission` | `id` | `itemId` |
| `UserLevelProgress` | `UserLevelProgress` | `userId, levelId` | — |
| `UserModeBest` | `UserModeBest` | `userId, levelId, mode` | — |
| `AuthSession` | `auth_sessions` | `sid` | — |
| `Unit` | `Unit` | `id` | `(topicId, sortOrder)` |
| `TopicDraft` | `TopicDraft` | `topicId` | — |
| `UnitDraft` | `UnitDraft` | `unitId` | — |
| `QuizSet` | `QuizSet` | `id` | `publishedRevisionId` |
| `QuizSetItem` | `QuizSetItem` | `quizSetId, questionId` | `(quizSetId, sortOrder)` |
| `QuizSetRevision` | `QuizSetRevision` | `id` | `(quizSetId, revisionNumber)` |
| `QuizSetRevisionItem` | `QuizSetRevisionItem` | `quizSetRevisionId, questionRevisionId` | `(quizSetRevisionId, sortOrder)` |
| `LevelRevision` | `LevelRevision` | `id` | `(levelId, revisionNumber)` |
| `QuestionDraft` | `QuestionDraft` | `questionId` | — |
| `LevelDraft` | `LevelDraft` | `levelId` | — |
| `PracticeRun` | `PracticeRun` | `id` | `(studentUserId, requestId)` |
| `PracticeItem` | `PracticeItem` | `id` | `(runId, index)` |
| `PracticeAnswer` | `PracticeAnswer` | `itemId` | — |

`TopicDistribution` là enum `CURRICULUM | CLASSROOM`. Các trường `role`,
`status`, `mode`, `type` và `purpose` khác là String trong Prisma; giới hạn
giá trị được áp dụng bởi code và các CHECK cụ thể trong migration, không phải
đều là PostgreSQL enum.

SQL bổ sung mà sơ đồ/Prisma không thể hiện hết:

- Migration [practice_history](../../Backend/prisma/migrations/202611220006_practice_history/migration.sql):
  partial unique `PracticeRun_one_active_student` trên studentUserId với
  status ACTIVE; CHECK bốn trạng thái và bounds đúng/tổng của PracticeAnswer.
- Migration [email_recovery](../../Backend/prisma/migrations/202611220007_email_recovery/migration.sql):
  CHECK purpose VERIFY_EMAIL/RESET_PASSWORD; email nullable unique.
- Danh sách index thường và hành vi onUpdate giữ theo schema/migration, không
  được suy diễn từ nét vẽ. Không sửa SQL đã áp dụng để khớp một sơ đồ.

## Ý nghĩa và các bất biến đã chốt

### Phân phối nội dung và CMS

Giáo trình Admin dùng Topic CURRICULUM. ADR-0018 cho Admin dùng editor đơn giản
trong Topic hiện có, phát hành bộ rồi gắn/xem trước/xuất bản từng Level riêng;
không tự repin Level khác. Bộ legacy chỉ có membership đã publish có thể nạp
tường minh thành câu nháp riêng, giữ nguyên QuestionRevision cũ. Không đổi schema.
Teacher tự đăng ký, soạn My Sets và chia sẻ qua lớp theo ADR-0011/13.
Một bộ mới của Teacher có Topic CLASSROOM riêng được tạo tự động;
ClassTopic liên kết lớp với Topic. Giáo viên không phải tự thao tác Topic/Unit/Level
để chia sẻ bộ luyện tập. ClassEnrollment lưu việc gia nhập một lần và trạng thái
thành viên; mã lớp lưu dạng hash, không phải mã phòng multiplayer.

TopicDraft/UnitDraft/QuestionDraft/LevelDraft giữ thay đổi riêng với version/hash
để phát hiện xung đột409. UnitDraft không có topicId mới: quan hệ cha nằm ở Unit.
QuestionDraft không tạo QuestionRevision cho đến publish. QuizSetItem là membership
đang soạn; QuizSetRevisionItem pin QuestionRevision bất biến.
LevelRevision pin QuizSetRevision và một gameMode/rules. Hai publishedRevisionId
nullable unique là con trỏ chọn revision hiện hành, khác FK levelId/quizSetId
ghi nguồn sở hữu của mọi revision. API kiểm tra con trỏ thuộc đúng parent.

Topic/Unit đã publish có thể đổi tên qua draft→publish theo ADR-0010; không tự
đổi thứ tự đã publish. Archive/xóa mềm ngăn lượt mới theo quyền và validation,
giữ revision/lịch sử. My Sets sửa câu dùng chung có copy-on-write theo ADR-0013.
LevelQuestion là bảng legacy giữ cho tương thích; lượt mới dùng chuỗi revision,
không quay lại liên kết trực tiếp cũ.

### Lượt chính thức và tiến độ

GameSession pin rulesSnapshot, mode, LevelRevision/QuizSetRevision và danh sách
SessionItem. Hai FK revision nullable phục vụ dữ liệu cũ; API yêu cầu pin cho
lượt v2 mới. classroomId optional: null cho giáo trình, có giá trị cho lượt theo
lớp. userId/createKey unique bảo vệ retry tạo lượt; cùng key khác scope trả409.

SessionItem giữ presentation và answerKey riêng, câu/board có timer server.
Submission.itemId unique bảo đảm một lần chấm chuẩn; replay cùng payload trả
feedback đã lưu. Matching tính totalUnits theo từng cặp, không phải số bảng.
Server quyết định điểm, sao và mở khóa, client không ghi tổng điểm trực tiếp.

Finish khóa GameSession, ghi kết quả rồi khóa User để cập nhật best/progress trong
cùng transaction. UserLevelProgress PK(userId,levelId), bestStars/isUnlocked;
UserModeBest PK(userId,levelId,mode), bestScore. Tiến độ chính thức **không có
classroomId trong PK**; không mô tả nhầm thành tiến độ riêng cho từng lớp.
Lịch sử hoàn tất lấy từ GameSession/Submission, không chỉ aggregate progress.

### Luyện tập và ôn lại

PracticeRun pin lớp, bộ, revision, student và contentOwner tại lúc tạo.
PracticeItem giữ thứ tự xáo/lặp, revision, presentation/key/giải thích; PracticeAnswer
PK(itemId) lưu đáp án canonical và feedback chấm trên server. Chấm tuần tự dưới
row lock; retry cùng đáp án không ghi thêm, payload khác trả409.

Một ACTIVE/student, hạn một giờ. Lượt mới chuyển lượt cũ sang ABANDONED; ACTIVE
hết hạn được đọc như EXPIRED. ANSWERED nghĩa đủ chuỗi câu đã chấm, không có nghĩa
thắng Knowledge Defense/Monster Brawl. clientOutcome chưa xác minh không dùng để
cấp điểm/sao/mở khóa chính thức. Không tự xóa lịch sử theo thời gian.

Ba trò quiz tiếp tục bằng GET run và số feedback đã lưu. Ôn lại câu sai chỉ đọc
feedback đã chấm, không phát lộ key câu chưa trả lời và không tạo điểm/lượt mới.
Trạng thái trận arcade (máu/xu/quái) chưa được lưu. Học sinh vẫn đọc tóm tắt lịch
sử sau khi ra lớp; đọc chi tiết/tiếp tục vẫn kiểm tra quyền lớp hiện tại.

### Danh tính, email và phiên

User.verifiedEmail/emailVerifiedAt nullable cho tài khoản chưa xác minh. EmailToken
chỉ lưu SHA256 của token 256-bit, purpose VERIFY_EMAIL (24 giờ) hoặc RESET_PASSWORD
(15 phút), cùng targetEmail và timestamps consumed/revoked. Thay email chỉ có hiệu
lực sau xác minh, kiểm tra unique trong transaction. Password/role/status change
thu hồi token; reset hoặc xác minh thành công thu hồi mọi phiên của tài khoản.
Không thêm Firebase/Bearer/remember-me hoặc phục hồi thủ công bằng Admin.

AuthSession khác GameSession/PracticeRun. Cookie idle 30 phút, absolute 8 giờ theo
ADR-0002; thu hồi phiên xóa auth_sessions theo sess.userId, không xóa kết quả học.
SMTP thật đang được người dùng tạm hoãn; schema/flow QA không chứng minh gửi thư thật.

## Migration và bằng chứng

| Migration | Thay đổi chính |
| --- | --- |
| 202610280001_vertical_slice | Nền tảng tài khoản/content/session/submission/progress và session store |
| 202610280002_learning_path | Unit, QuizSet/revisions, LevelRevision; tương thích lịch sử cũ |
| 202610300003_cms_drafts | QuestionDraft, LevelDraft |
| 202611150004_registration_and_classrooms | Phân phối curriculum/classroom, Classroom/Enrollment/Topic |
| 202611160005_cms_path_drafts | TopicDraft, UnitDraft |
| 202611220006_practice_history | PracticeRun, PracticeItem, PracticeAnswer |
| 202611220007_email_recovery | EmailToken và hai cột User nullable |

Các lần áp dụng cục bộ đã có backup/rehearsal và so sánh dữ liệu cũ, xem
[practice evidence](../../production/qa/evidence/practice-history/report.md) và
[email evidence](../../production/qa/evidence/account-recovery/report.md).
Lần cập nhật ERD này chỉ sửa tài liệu, không chạy migration hay sửa database.
Cấu trúc API ở [OpenAPI](openapi-learning-path.yaml); hành vi tổng thể ở
[architecture.md](architecture.md). Đổi schema/luật phải theo ADR và approval,
không đổi code hoặc dữ liệu để hợp thức hóa tài liệu.
