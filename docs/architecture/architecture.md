# Kiến trúc GameGiaoDuc

## 1. Trạng thái tài liệu và nguồn quyết định

Phiên bản 0.4 — **mô tả source hiện hành**, cập nhật 26/11/2026 theo ADR0021. Thay nội dung
đề xuất v0.2 ngày 28/10 bằng hiện trạng code/schema/ADR, không tạo quyết định mới.
[project.yaml](../../project.yaml) hiện là **Production**, Rigor Standard,
Automation Guided; review lean suy ra từ rigor. Production là giai đoạn làm việc,
không có nghĩa đã phát hành Internet hoặc mọi cổng nghiệm thu đã đạt.

Nguồn thiết kế chính là [GDD v2.0](../../../GDD/GDD_QuizLearningPath_v2_0.md), được
giữ nguyên ngoài dự án. Các thay đổi người dùng đã duyệt được ghi trong
[ADR index](adr-index.md) và bảng ADR ở cuối tài liệu.
[AGENTS.md](../../AGENTS.md) quy định biên workspace và approval. Chi tiết dữ liệu
theo [schema Prisma](../../Backend/prisma/schema.prisma),
[migration SQL](../../Backend/prisma/migrations) và [ERD hiện hành](learning-path-data.md).
[OpenAPI](openapi-learning-path.yaml) là contract các route đã triển khai,
không sử dụng bảng route đề xuất v1 làm API hiện hành.

Đợt ADR0021 thống nhất ứng dụng học sinh trong Unity; CMS giáo viên/Admin giữ web.
Không đổi auth/scoring/schema/migration. Bằng chứng hiện hành và giới hạn kiểm thử
ở `production/qa/evidence/unified-student-unity/`, trạng thái theo Story020.
Không có TR registry/control manifest chính thức; 40 ID provisional v0.2 được giữ
để tra cứu ở §11, không tự nâng thành ID đã đăng ký hoặc tính coverage40/40.
Các director gate cũ đã skipped ở lean; không có sign-off kiến trúc độc lập mới.

## 2. Phạm vi sản phẩm hiện hành

- Single-player: Learning Path chính thức gồm Classic Quiz, True/False, Matching.
  Một Level có đúng một mode từ LevelRevision; client không tự chọn mode cho Level.
- Giáo trình Admin và nội dung Teacher qua lớp được phân biệt bởi Topic.distribution.
  Teacher tự đăng ký và dùng CMS ngay; học sinh nhập mã lớp một lần, giữ enrollment.
- My Sets: giáo viên soạn bộ, thêm câu và chia sẻ lớp; Topic riêng được tạo tự động.
  Không bắt giáo viên thiết kế Topic/Unit/Level cho luồng luyện tập tự chọn.
- Luyện tập tách giáo trình: học sinh chọn bộ và một trong năm trò tương thích,
  gồm Knowledge Defense/Monster Brawl được người dùng cho phép sau MVP ban đầu.
  Practice không cấp điểm/sao/mở khóa chính thức, không có phòng realtime.
- Kết quả, progress, lớp, nội dung và phiên được lưu trong PostgreSQL. Ba quiz
  tiếp tục lượt còn hạn từ dữ liệu server; ôn câu sai chỉ đọc feedback đã chấm.
  Trạng thái trận arcade như máu/xu/quái chưa có cloud-save.
- Email xác minh/khôi phục tự động đã được duyệt theo ADR-0017. Người dùng hiện
  tạm hoãn cấu hình SMTP; không có quy trình Admin xác minh thủ công.
- Multiplayer, lobby/chat, thanh toán/cửa hàng, AI sinh câu và import tự động chưa
  thuộc phần đang triển khai. Chưa chốt khối lớp/giáo trình thật hoặc mọi thiết bị đích.

## 3. Topology và ranh giới

```mermaid
flowchart LR
  W["Unity Windows"] -->|"Cookie + JSON /api/v1"| A["Express API và static assets"]
  B["Browser: ứng dụng học sinh Unity WebGL / CMS giáo viên-Admin React"] -->|"Cục bộ cùng origin"| A
  B -.->|"Internet HTTPS: cấu hình đã duyệt"| C["Caddy trên Linux: chưa triển khai"]
  C -.->|"Loopback 127.0.0.1:3100"| A
  A -->|"Prisma + pg/session store"| D[("PostgreSQL")]
  A -.->|"SMTP TLS: chưa cấu hình thật"| M["Dịch vụ gửi email"]
```

API là modular monolith, không phải các microservice độc lập. API phục vụ
/cms (CMS/dist) và /game (ứng dụng học sinh Unity WebGL thống nhất). Các trang
/practice/ và hai URL arcade cũ chuyển về /game, giữ class/set/run ID hợp lệ.
Trang vào và mọi màn học sinh ở Unity, cùng source Windows; chỉ nút staff mở CMS.
CMS không còn là UI chính cho học sinh. Client không truy cập DB,
không chứa credential DB, không quyết định quyền/đáp án/điểm/mở khóa.

Cục bộ API nghe loopback 3100, PostgreSQL dev 55432; origin mặc định localhost3100.
WebGL lấy API cùng origin; Windows có endpoint mặc định và cấu hình kết nối.
GAME_WEB_ROOT chọn player: mặc định `../Builds/ReleaseWebGL`, tính từ Backend,
thống nhất với gói players và cấu hình HTTPS. Bản phát triển PracticeEntryWebGL
chỉ dùng khi đặt override tường minh. Không công bố Development player có QA hooks.

Topology Internet theo ADR-0016: một host Linux, Caddy public 80/443, API loopback,
PostgreSQL nội bộ, cùng public origin. TRUST_PROXY_LOOPBACK chỉ bật cho topology
đã duyệt; không dùng trust-proxy=true hoặc công bố cổng API/DB. Hiện chưa có
host/domain thật; sơ đồ nét đứt không phải bằng chứng triển khai đã chạy.

## 4. Stack, phiên bản và mã nguồn

| Thành phần | Hiện trạng xác minh từ file dự án |
| --- | --- |
| Unity/C# | 6000.3.12f1, ProjectVersion.txt; WebGL và Windows x64 |
| Node | package yêu cầu≥22; node trong phiên đối chiếu là24.15.0, không coi≥22 là exact pin |
| Backend | Express 5.3.0, TypeScript 7.0.2, tsx 4.23.15 |
| DB/ORM | PostgreSQL 17 dev (embedded package 17.10.0-beta.17); Prisma/@prisma/client 6.19.3; pg 8.23.1 |
| CMS | React/react-dom 19.3.1, TypeScript 7.0.2, esbuild 0.28.2 qua CMS/build.mjs; không mô tả là Vite |
| Auth | express-session 1.19.0, connect-pg-simple 10.0.0, bcryptjs 3.0.3 |
| Mail | nodemailer 10.6.1, TLS SMTP từ env; không phải Firebase Authentication |

Versions/lockfiles ở Backend/package*.json và CMS/package*.json là nguồn chuẩn.
Backend npm run build là typecheck, không tự tạo bundle JavaScript production;
service chạy source TypeScript bằng node --import tsx. CMS build tạo dist.
Không tự nâng engine/dependency hoặc ghép node_modules Windows vào server Linux.

| Module thực tế | Trách nhiệm |
| --- | --- |
| Assets/_Game/Scripts/SliceApi.cs, LearningPath/ | UnityWebRequest, DTO, controller/view, level routing và lỗi |
| Assets/_Game/Scripts/Practice/, KnowledgeDefense/, MonsterBrawl/ | API adapter practice và hai gameplay arcade |
| Assets/_Game/Prefabs/UI/, UI/, Scenes/ | UI prefab/theme, scene và tài sản; CMS không nằm trong Unity prefab |
| Backend/src/app.ts | Composition root, middleware, official session/submit/finish/history và static routes |
| Backend/src/rules.ts, matching.ts, content.ts | Chấm điểm, board canonicalization/receipt và validation thuần |
| Backend/src/learning-path.ts | Catalog/unlock/best presentation từ dữ liệu đã publish |
| Backend/src/cms.ts, path-drafts.ts, my-sets.ts | Ownership, draft/publish, preview, membership và My Sets |
| Backend/src/registration.ts, account.ts, email-recovery.ts, admin.ts | Identity, roles, Settings, email và quản trị |
| Backend/src/practice.ts, practice-questions.ts, reporting.ts | Practice snapshot/repeat/history/report và official metrics |
| CMS/src.tsx, TeacherWorkspace.tsx | Cổng giáo viên/Admin; chuyển liên kết học sinh cũ về Unity |
| CMS/MySetsPanel.tsx, ClassroomsPanel.tsx, ReportsPanel.tsx, AdminPanel.tsx | Soạn/chia sẻ/lớp/dashboard/quản trị |
| LearningPath/StudentWorkspaceView.cs, LearningPathStudentFlow.cs | Lớp/bộ/chooser, năm trò, lịch sử/review/resume, đăng ký và tài khoản trong Unity |
| Backend/public/practice/ | Tài sản web cũ được giữ để tương thích; UI chính đã chuyển vào Unity |
| Backend/prisma/, scripts/, production/qa/evidence/ | Schema/migration, vận hành và bằng chứng |

Phân tầng trên là trách nhiệm, không phải các lớp repository/DI đã được tạo.
Hiện router có orchestration và Prisma trực tiếp; rules/matching/content tách khỏi
UI/transport. Không mô tả một hệ port/adapter trừu tượng chưa tồn tại trong source.
Unity dùng uGUI/TextMeshPro và input bất đồng bộ; code không cần MCP để chạy game.
MCP dev package đã được embedded trong Packages/com.coplaydev.unity-mcp với license;
gap refresh/compile cũ đã được giải quyết, xem [third-party-mcp](../third-party-mcp.md).
Fresh import trên máy vật lý khác vẫn chưa được xác nhận.

## 5. Luồng nội dung và gameplay

### Soạn và phát hành

My Sets lưu câu nháp trong bộ; publish/share kiểm tra toàn bộ và commit atomically,
có hash/version chống ghi đè. Nội dung dùng chung có copy-on-write. Người học chỉ
thấy bản published được chia sẻ. TopicDraft/UnitDraft cho phép đổi tên đã publish;
thứ tự published khóa, nút đổi vị trí chỉ cho draft phù hợp. Preview không tạo
GameSession/Submission hoặc ghi progress.

Theo ADR-0018, Admin chọn **Bộ câu hỏi giáo trình**, tạo bộ trong Topic CURRICULUM
hiện có và soạn trực tiếp bằng editor dùng chung. Phát hành bộ là transaction
câu hỏi/QuizSet riêng; cùng màn hình gắn vào một Level qua draft→preview→publish.
Không tự repin các Level khác. Bộ legacy chỉ có membership đã publish được nạp
tường minh thành các câu nháp riêng. Teacher vẫn dùng chia sẻ lớp như trước.

UX addendum2026-11-23: luồng mặc định **Giáo trình → Thêm bài trong chương →
shared Teacher editor → preview → explicit publish**; các màn cũ chuyển vào
Quản lý nâng cao. CMS/CurriculumWorkspace.tsx điều phối API hiện có. Preview
private trả thêm quizSetId nullable để mở đúng nguồn Level đã pin, kể cả khi
QuizSet hiện đã có revision khác. Không thêm persisted mapping: bộ chưa gắn bài
vẫn có thể mở lại theo Topic/chọn chương, trước khi tạo LevelDraft ở bước preview.
Mất phản hồi tạo Level không retry mù; tải lại catalogue để tìm nháp đã commit.

QuestionRevision, QuizSetRevision và LevelRevision giữ bản bất biến. Con trỏ
published nullable/unique chọn bản hiện hành; update CMS không viết lại snapshot
đã pin trong phiên. Dùng archive thay hard-delete nội dung có lịch sử.

### Giáo trình chính thức

Login → Topic → Unit/Level → Level detail → create game-session → GET current-item
→ submit → feedback → mục kế → finish → kết quả/sao/unlock.

Create nhận levelId, requestId và classroomId tùy scope; server lấy mode/rules/set.
Unique(userId,createKey) và kiểm tra scope làm retry idempotent. Official chọn các
mục đúng type theo membership revision đến đủ count; không khẳng định toàn bộ
official question order đều ngẫu nhiên. Matching tạo opaque IDs và xáo hai vế khi
snapshot. Timer bắt đầu lúc GET current-item lần đầu, không reset bởi GET/reload.

| Mode | Mặc định published mới | Cách nộp |
| --- | --- | --- |
| Classic Quiz | 10 câu,15s/câu | itemId + selectedOptionId; null cho bỏ trống |
| True/False | 10 câu,15s/câu | Cùng selectedOptionId với ID true/false, không selectedValue:boolean |
| Matching | 5 bảng,45s/bảng,3–6 cặp | itemId + pairs; cặp chưa nối có thể bỏ trống |

Base 100 mỗi đơn vị đúng; speed=floor(50×remaining/allowed) clamp0..50;
combo=min(streak_before×10,50). Sai/trống0. MCQ/TF streak theo câu đúng, Matching
theo bảng hoàn hảo. Accuracy theo câu hoặc từng cặp Matching; pass 60%, sao 60/80/90,
không dùng bonus để mở khóa. Chưa có editor tùy ý chỉnh scoring/threshold.

Matching grace 2000ms theo ADR-0008: nhận đủ JSON body trước khi đợi row lock.
Đến deadline và trong grace, giữ base/combo cặp đúng, speed 0; quá grace timeout 0.
Client không chứng minh thời điểm bằng timestamp tự khai, mapping chưa tới server
không được giả định đã lưu. Chỉ một submission chuẩn/item, canonical replay.

Finish kiểm tra đủ submission, khóa session và User, commit result/best/unlock
cùng transaction. Replay không hạ best hoặc thu hồi level đã mở; mở tiếp xuyên
Unit trong cùng Topic. GameSession hiện tạo ACTIVE, chuyển COMPLETED hoặc ABANDONED;
timeout là xử lý từng item khi nộp. Không mô tả thêm job tự expire toàn lượt chưa có.

### Luyện tập và tiếp tục

Lớp của tôi → bộ → chọn trò → /practice/runs → trả lời → kết quả → ôn câu sai/
chơi lại/về bộ. Học sinh chỉ đọc nội dung đang được chia sẻ trong lớp còn quyền.

Classic10/TF10/Matching5 yêu cầu đủ câu đúng loại. KD dùng≥1MCQ để tạo9 lượt hỏi;
MB dùng≥1MCQ để tạo3 lượt hỏi. Arcade xáo hết một vòng trước khi lặp, tránh lặp sát
ranh giới khi có nhiều câu. Không tự đổi MCQ thành TF/Matching. Practice không có
timer chính thức hoặc công thức điểm/sao của Learning Path.

ADR-0015 thay RAM-only: PracticeRun/Item/Answer lưu trong DB, pin revision/thứ tự,
một ACTIVE/student, expire 1 giờ; lượt mới abandon lượt cũ. ANSWERED = đủ đáp án, khác
thắng arcade. Outcome client chỉ là thông tin chưa xác minh. Reports chia Practice/
Official. Ba quiz dùng run URL/lịch sử để tiếp tục; read-only review không POST
chấm lại. Arcade chưa lưu trận đấu. Xem [luồng học sinh](../../design/quick-specs/student-learning-flow.md).
Bản prototype độc lập có thể còn JSON mẫu; luồng tích hợp lấy bộ published qua API.

## 6. Auth, phân quyền và email

ADR-0019: các form gửi `portal` theo khu Student/Teacher/Admin; database role phải
khớp trước khi regenerate/save phiên. Sai vai trò trả403 LOGIN_PORTAL_MISMATCH,
không tự chuyển khu hoặc hủy phiên khác đang có. CMS chặn tự điều hướng từ cookie
khác vai trò; Unity chỉ nhận Student cả login và khôi phục phiên khi mở game.
API chung không gửi portal giữ tương thích cũ; RBAC vẫn kiểm tra mỗi request.

Cookie opaque signed gameduc.sid, PostgreSQL auth_sessions. Windows UnityWebRequest
giữ cookie trong tiến trình; browser quản lý cookie same-origin. HttpOnly,
SameSite Strict; Secure khi production. Idle 30 phút, absolute 8 giờ. Không JWT,
Bearer Windows, remember-me hoặc lưu credential trong PlayerPrefs/localStorage.

GET auth/csrf tạo token; mọi POST cần X-CSRF-Token và Origin hợp lệ nếu có header.
Login regenerate session/CSRF; logout destroy. Request xác thực kiểm tra user active,
role và ownership ở API, không chỉ ẩn menu. Giáo viên chỉ quản lý nội dung/lớp mình;
Admin có scope toàn hệ thống. Role/status change revoke sessions/tokens, chặn tự
hạ quyền/tự khóa và bảo vệ Admin cuối theo ADR-0009.

Teacher/Student đổi displayName hoặc password của mình; password hiện tại bắt buộc
khi đổi password/email, hash bcrypt cost 12 và giới hạn12 ký tự/72 byte UTF-8.
Username/role không do Settings tự đổi. Password rotation thu hồi mọi phiên.

Email tùy chọn; chỉ email đã xác minh mới khôi phục được. Token 256-bit chỉ lưu
hash; verify 24 giờ/reset 15 phút một lần, POST xác nhận, link fragment xóa khỏi URL trên
trang nhận. Email mới thay email cũ sau verify thành công và unique check trong
transaction. Verify/reset thu hồi phiên; public forgot trả thông báo chung, có
rate limits/cooldown, không đồng nghĩa thư đã tới hộp thư.

SMTP transport đã có cấu hình TLS và kiểm thử mail capture riêng tư. Người dùng
tạm hoãn SMTP thật; không gửi thư thật trong QA và không tuyên bố delivery đã đạt.
Không dùng Admin cấp mã khôi phục hoặc Firebase thay cho policy đã chốt.
Chi tiết ở [account recovery](../account-recovery.md) và ADR-0017.

## 7. Dữ liệu, transaction và API

[ERD/schema](learning-path-data.md) thể hiện đủ 29 model / 51 FK, gồm legacy và
session store. _prisma_migrations là metadata của Prisma, không phải model ứng dụng.
AuthSession không có FK User: userId nằm trong JSON sess; không vẽ quan hệ giả.
Progress PK(userId,levelId) và mode-best PK(userId,levelId,mode), không tách theo lớp.

Không đổi migration đã apply, dùng backup/rehearsal trước migration additive.
Không db push/reset dữ liệu production. Seed demo idempotent không thay lịch sử.
FK Restrict, unique item/key/revision/order và SQL partial index bảo vệ consistency;
role/visibility/published-pointer/JSON validation còn là trách nhiệm API.

| API group /api/v1 | Trách nhiệm |
| --- | --- |
| auth/*; account/* | CSRF/login/logout/register, email verify/reset, own Settings |
| topics; topics/:id/units; units/:id/levels; levels; me/progress | Published path và scope/unlock từ server |
| game-sessions/*; history | Official create/current/submission/finish/abandon, lịch sử riêng |
| cms/* | Nội dung sở hữu, nháp/xuất bản, preview và My Sets |
| classrooms/* | Tạo/tham gia/chia sẻ/đóng lớp, mã và thành viên |
| practice/* | Danh mục/run/answer/finish, lịch sử và báo cáo luyện tập |
| reports; admin/* | Thống kê đúng scope, user/role/status và moderation |
| health | Readiness DB,200 {status:ok} hoặc503 {status:unavailable} |

OpenAPI 3.0.3 hiện có 72 path; JSON serialization cũng là YAML1.2 hợp lệ. Path, method,
body và response thực tế theo [contract](openapi-learning-path.yaml) và source.
Không giữ đề xuất GET /me, /teacher/*, selectedValue:boolean hay create(mode) như
contract hiện hành. API dùng GET/POST; archive là command xóa mềm, không hard DELETE.

Error chính: {error:{code,details?:string[]}}; không khẳng định có message/requestId
toàn hệ thống khi middleware chưa tạo các field đó. RequestId create là khóa
idempotency, không phải request tracing ID. Zod/SyntaxError→400, guard→401/403,
not-found404, conflict409, body-too-large413, content-invalid422, rate429 và
internal500; readiness/mail có503 phù hợp. Không trả error nội bộ/hash/token.

POST timeout là kết quả chưa biết: giữ cùng payload/key, đọc lại trạng thái rồi
retry, không cộng điểm lạc quan hoặc chấm offline. CMS/practice có timeout/request
state và phản hồi dễ hiểu; không mô tả một chính sách backoff thống nhất chưa có.

## 8. Dashboard và lưu lịch sử

Official reports lấy COMPLETED GameSession/Submission, không chỉ best progress.
Có distinct learners, attempts, passed attempts, mean accuracy theo lượt và weighted
accuracy theo tổng units; nhóm mode/Level/QuizSetRevision. Câu cần xem lại xếp tối đa
10 câu, mỗi revision cần ≥5  mẫu; không lẫn số board và số cặp. Counter lỗi Admin có
scope PROCESS_LIFETIME và reset khi restart, không phải hệ monitoring bền vững.

Practice reports mặc định30 ngày, filter lớp/bộ/student/mode/ngày, pagination tối đa
100 và offset4900. Aggregate tối đa 5000 lượt mới nhất, có truncated flag; chỉ ANSWERED
góp vào completed accuracy. Lịch sử học sinh chỉ của chính mình. Official history
hiện lấy50 kết quả hoàn tất gần nhất; không ghi là đã có full pagination mọi route.
Chưa có benchmark tải lớn hoặc dashboard mastery/thích nghi độ khó.

## 9. Triển khai, tái dựng và bằng chứng

- Source/build/schema/migrations/OpenAPI/README và evidence nằm trong GameGiaoDuc.
  Builds là junction được user cho phép tới D:/GameTTS/GameGiaoDuc/Builds; source/
  database/GDD/framework không nằm trong ngoại lệ di chuyển đó.
- ReleaseWindows/ReleaseWebGL là main player BuildOptions.None; KD/MB WebGL riêng.
  Development builds chỉ dùng QA. Backend phục vụ CMS/dist và các player cùng origin.
- Cài dependencies theo lockfile trên OS đích, generate Prisma tại đó. Không copy
  node_modules/Library/.runtime/secret/DB riêng cho đồng đội. Setup/seed dev không
  được chạy như production startup. First Admin production là bootstrap vận hành
  rõ ràng, không tự tạo lúc API bật.
- Linux/Caddy/systemd/env/backup templates ở [deployment/https](../../deployment/https/README.md).
  Secret file ngoài source, backup riêng tư và off-host encryption theo vận hành.
  Không có server/domain, chưa kiểm chứng certificate/renewal/TLS Linux/restore thật.
- Bản ZIP source đã tạo trước lần sửa tài liệu này là snapshot cũ; không tự ghi đè
  archive hay đổi SHA256 manifest để giả nó chứa tài liệu mới. Cần package lại khi
  bàn giao tài liệu cập nhật. Không commit/push trong lần đồng bộ này.

| Bằng chứng đã lưu | Ý nghĩa và giới hạn |
| --- | --- |
| [Backend/email report](../../production/qa/evidence/account-recovery/report.md) | Backend 19/19,5 stress repetitions, email capture/UI/mobile; SMTP thật chưa kiểm chứng |
| [Practice report](../../production/qa/evidence/practice-history/report.md) | Năm trò, same-set return, report47/47, official progress giữ nguyên |
| [Platform result](../../production/qa/evidence/practice-history/platforms/result.json) | Cùng tài khoản Windows/WebGL,6 kết quả ba mode, API/history/progress khớp |
| [Release WebGL](../../production/qa/evidence/practice-history/release-webgl/webgl-result.json) | Canvas thật, login/lớp/ba mode/relogin, không dùng QA hook |
| [Student flow](../../production/qa/evidence/student-flow/report.md) | Resume sau mất response/reload, wrong review read-only, Matching partial và expired |
| [Isolated setup](../../production/qa/evidence/practice-history/onboarding.json) | Cài source/lockfile/DB cô lập cùng máy; không thay xác nhận máy vật lý khác |

Đây là bằng chứng từ các lần chạy trước; việc cập nhật tài liệu không phải chạy
lại test hoặc phê duyệt độc lập. Story011/012 vẫn Ready for Review theo scope cục
bộ; tạm hoãn SMTP không biến delivery thành pass.

## 10. ADR audit hiện hành

18 ADR dưới đây đã Accepted trong phạm vi ghi ở từng tệp; mục Proposed còn trong
tên file không phải status. Phần bị supersede được ghi rõ, không coi mọi đoạn
lịch sử là policy hiện tại.

| ADR | Trạng thái | Quyết định hiện hành |
| --- | --- | --- |
| [0001](adr-0001-stack-and-boundaries.md) | Accepted | Unity/React/Express/PostgreSQL/Prisma và ranh giới client–API–DB |
| [0002](adr-0002-server-session-auth.md) | Accepted | Cookie server session trên Windows/WebGL; CSRF, TTL và thu hồi |
| [0003](adr-0003-authoritative-scoring.md) | Accepted | Server chấm base/speed/combo, accuracy và sao |
| [0004](adr-0004-data-contract-and-snapshots.md) | Accepted | Revision/snapshot, unique và transaction; liên kết nội dung mới mở rộng bởi ADR-0005 |
| [0005](adr-0005-learning-path-v2.md) | Accepted | Topic→Unit→Level, một mode/Level, pin QuizSetRevision |
| [0006](adr-0006-cms-drafts-proposed.md) | Accepted | QuestionDraft/LevelDraft; phần hoãn metadata được ADR-0010 thay thế |
| [0007](adr-0007-true-false-compatible-options.md) | Accepted | True/False dùng option contract tương thích |
| [0008](adr-0008-matching-proposed.md) | Accepted | Matching 5 bảng/45s,3–6 cặp, grace 2000ms và accuracy từng cặp |
| [0009](adr-0009-admin-operations-proposed.md) | Accepted | Admin/RBAC/moderation/report; giới hạn đăng ký cũ được ADR-0011 mở rộng |
| [0010](adr-0010-cms-path-drafts-proposed.md) | Accepted | TopicDraft/UnitDraft, sửa tên, draft ordering và preview |
| [0011](adr-0011-registration-and-classrooms-proposed.md) | Accepted | Tự đăng ký Teacher/Student, giáo trình Admin và chia sẻ qua lớp |
| [0012](adr-0012-student-choice-practice-proposed.md) | Accepted | Học sinh chọn trò; lặp câu arcade; RAM-only được0015 thay thế |
| [0013](adr-0013-my-sets-authoring.md) | Accepted | My Sets, dedicated Topic, publish/share atomic và copy-on-write |
| [0014](adr-0014-teacher-account-settings-proposed.md) | Accepted | Teacher đổi tên/password, xác minh password hiện tại, revoke mọi phiên |
| [0015](adr-0015-practice-history-proposed.md) | Accepted | PracticeRun/Item/Answer bền vững, báo cáo riêng và outcome chưa xác minh |
| [0016](adr-0016-https-deployment-proposed.md) | Accepted | Topology Linux/Caddy HTTPS, proxy loopback; chưa triển khai Internet |
| [0017](adr-0017-account-recovery-proposed.md) | Accepted | Email xác minh/reset tự động, Settings Student; SMTP thật tạm hoãn |
| [0018](adr-0018-admin-curriculum-editor-proposed.md) | Accepted | Editor Admin trong CURRICULUM; phát hành bộ, gắn nháp/preview/xuất bản từng Level tường minh; giữ revision/lịch sử |
| [0019](adr-0019-login-portals.md) | Accepted | Form đúng vai trò; chặn trước tạo phiên; không tự chuyển khu khi có cookie khác vai trò |
| [0020](adr-0020-defense-local-combat.md) | Accepted | Map/độ khó/sáu cú và chiến đấu Defense cục bộ; không đổi điểm học tập |
| [0021](adr-0021-unified-student-unity.md) | Accepted | Mọi UI/gameplay học sinh dùng Unity Windows/WebGL và UI mới nhất; CMS staff giữ web |

Không còn trạng thái “0 ADR Accepted/chưa có backend/chưa pin engine” như v0.2.
Bảng này không cấp approval mới hoặc cho phép implementation vượt ADR đã duyệt.

## 11. Bản đồ yêu cầu v0.2 được giữ để truy vết

Giữ nguyên 40 ID provisional cũ, không tái sử dụng/renumber và không giả có registry.
Mô tả dưới đây đã được đối chiếu GDD v2 + các thay đổi người dùng duyệt; các mục
chưa có bằng chứng hoặc scope cũ được chỉ ra thay vì ghi tất cả “đạt”.
Không dùng dẫn chiếu số mục GDD v1 để thay GDD v2 hiện hành.

| ID provisional được giữ | Hiện trạng / giới hạn | ADR liên quan |
| --- | --- | --- |
| TR-platform-001 | Unity WebGL/Windows cùng API; bằng chứng hai platform | 0001/0002 |
| TR-platform-002 | UI tiếng Việt, pointer/keyboard; layout QA cục bộ, chưa benchmark mọi thiết bị | 0001/0005 |
| TR-auth-001 | Username/password, self-registration và own Settings/email; SMTP thật hoãn | 0002/0011/0014/0017 |
| TR-auth-002 | ADMIN/TEACHER/STUDENT, ownership, khóa user, bảo vệ Admin cuối; PLAYER là legacy | 0009/0011 |
| TR-content-001 | Topic→Unit→Level Published, locked/completed và mode từ LevelRevision | 0005 |
| TR-content-002 | CMS CRUD/My Sets và nội dung sở hữu; không tuyên bố có bộ lọc difficulty v1 | 0006/0010/0013 |
| TR-content-003 | Draft/Published/Archived, validation và archive giữ lịch sử | 0006/0009/0013 |
| TR-content-004 | MCQ2–4 lựa chọn, đúng một, validation cả API và CMS | 0006 |
| TR-content-005 | TF options true/false theo contract0007; không nhận selectedValue:boolean như bản đề xuất cũ | 0007 |
| TR-content-006 | Matching3–6 cặp, một-một, opaque IDs và kiểm tra text | 0008 |
| TR-content-007 | Immutable revisions và snapshot bảo vệ phiên/historical key | 0004/0005 |
| TR-content-008 | Luồng tích hợp lấy nội dung API; prototype độc lập có JSON mẫu | 0001/0005/0012 |
| TR-session-001 | Level quyết định mode; user/createKey unique, pin thứ tự mục; practice chọn trò riêng | 0004/0005/0012 |
| TR-session-002 | Create kiểm tra quyền/unlock/đủ câu; practice có chính sách repeat riêng | 0005/0008/0012 |
| TR-session-003 | GET current-item kích hoạt một lần; deadline server không reset | 0003/0008 |
| TR-session-004 | Submission.itemId unique, row lock và replay canonical/idempotent | 0003/0004 |
| TR-session-005 | Không key trước submit; không tin total/score/timer client | 0003/0004/0008 |
| TR-session-006 | Official ACTIVE/COMPLETED/ABANDONED và timeout từng item; EXPIRED rõ ở practice, không giả có job expire mọi GameSession | 0003/0015 |
| TR-session-007 | Đọc lại server sau mất mạng; retry cùng payload, không chấm offline | 0003/0004/0015 |
| TR-gameplay-001 | MCQ chọn một, khóa submit, sai/timeout reset streak | 0003/0005 |
| TR-gameplay-002 | TF chung lifecycle, option IDs đúng/sai cố định | 0007 |
| TR-gameplay-003 | Matching nộp một bảng, có thể bỏ cặp ở official, accuracy từng cặp | 0008 |
| TR-scoring-001 | Base 100, speed≤50, combo≤50, floor và server authority | 0003 |
| TR-scoring-002 | Streak MCQ/TF theo câu, Matching theo bảng perfect | 0003/0008 |
| TR-scoring-003 | Accuracy gồm sai/trống; unlock không dùng speed/combo | 0003/0008 |
| TR-progress-001 | Mở tuần tự xuyên Unit trong Topic, pass 60; best không giảm | 0003/0005 |
| TR-progress-002 | Sao60/80/90 cố định và snapshot; chưa có editor tùy chỉnh band | 0003/0005 |
| TR-progress-003 | Finish+best+unlock cùng transaction, serialize bằng khóa User | 0004 |
| TR-progress-004 | Khóa vị trí published; title chỉnh qua metadata draft | 0006/0010 |
| TR-history-001 | DB giữ official/practice history; archive thay hard delete; FK Restrict | 0004/0015 |
| TR-analytics-001 | Completed official metrics; top10 câu cần xem lại khi≥5  mẫu, không phải top5 bản v1 | 0009/0015 |
| TR-api-001 | /api/v1, OpenAPI72paths; error.code/details, chưa có requestId/message bắt buộc toàn hệ thống | 0001/0004 |
| TR-api-002 | Zod/ownership,400/401/403/404/409/413/422/429/500 và503 khi phù hợp; lỗi/retry UI | 0002/0006/0017 |
| TR-storage-001 | 29 models,7migration, seed, keys/unique/FK và backup/rehearsal | 0004/0005/0006/0010/0011/0015/0017 |
| TR-security-001 | Cookie/RBAC/key privacy đã kiểm thử; cấu hình HTTPS được duyệt, TLS thật chưa kiểm chứng | 0002/0009/0016 |
| TR-security-002 | Password hashing, bounded input, private config/backup; audit dependency còn follow-up | 0002/0014/0017 |
| TR-ux-001 | Học sinh dùng UI Unity thống nhất, prefab trong Hierarchy; My Sets/CMS staff giữ web | 0005/0013/0014/0015/0017/0021 |
| TR-quality-001 | Chưa có benchmark tải/thiết bị yếu; không chứng nhận mọi NFR hoặc latency<1s | 0001/0016 |
| TR-quality-002 | LP01–20 có mapping cục bộ, Windows/WebGL và isolated setup; máy vật lý khác chưa thử | 0005/0008 |
| TR-delivery-001 | Source/build/schema/OpenAPI/ERD/evidence có; Internet/SMTP còn hoãn, closure Story011/012 còn review | 0001/0015/0016/0017 |

## 12. Các việc còn mở

| Việc | Trạng thái hiện tại |
| --- | --- |
| SMTP/domain email, delivery/spam | User tạm hoãn; config và mail capture có, không có gửi thư thật |
| Máy chủ/domain HTTPS | ADR-0016 đã duyệt; deployment thực và restore/off-host vận hành chưa chạy |
| Thiết bị/máy vật lý khác | Onboarding cô lập cùng máy đã thử; teammate machine/clean Unity import còn chờ |
| Dependency audit | Bằng chứng gần nhất báo4 high trong chuỗi Prisma CLI; chưa force nâng major |
| Một lần test password race cũ | Có assertion fail ban đầu chưa ghi status; không lặp ở các full pass +5 stress; diagnostic được giữ trong test/report |
| Nội dung học thật và performance | Cần mục tiêu khối lớp/môn, giáo viên thẩm định và thiết bị/tải đo cụ thể |
| Thống nhất theme Unity và web hoàn toàn | Slice mới đồng bộ web; không giả đã redesign toàn bộ prefab Unity |
| Story closure / artefact phát hành | Story011/012 chờ review; public readiness và archive tài liệu mới tách khỏi doc sync |

Những vấn đề đã chốt không được đưa lại thành lựa chọn mở: stack, cookie Windows,
TTL, scoring60/80/90, Matching grace, My Sets, lớp học và email tự động.
Nếu thay đổi các cơ chế đó cần ADR superseding/impact/migration và user approval.
Cập nhật sau phải đồng bộ code/contract/schema/ERD/evidence theo đúng phạm vi,
không sửa GDD ngoài dự án hoặc framework CCGS.
