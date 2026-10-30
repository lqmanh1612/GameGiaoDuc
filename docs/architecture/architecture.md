# Kiến trúc GameGiaoDuc

## Document Status

- Phiên bản: 0.2 — DRAFT, ngày 28/10/2026.
- Workflow: create-architecture; standard, guided, density balanced, review lean.
- Nguồn cấu hình: project.yaml; density/review suy ra từ rigor standard.
- Giai đoạn vẫn là Systems Design; chưa vượt gate hay sẵn sàng viết code.
- TD-ARCHITECTURE: skipped — Lean mode. LP-FEASIBILITY: skipped — Lean mode.
- Phương pháp: tự rà soát tài liệu, không có phê duyệt độc lập hay build/test pass.
- Người dùng đã duyệt stack React + TypeScript, Express + TypeScript,
  PostgreSQL, Prisma và server-side session cho MVP trong chat ngày 28/10/2026.
- Deployment, phiên bản toolchain và chi tiết session còn mở; việc duyệt stack
  không đồng nghĩa duyệt toàn bộ kiến trúc hoặc đã có Accepted ADR trên đĩa.
- Quyết định người dùng trong chat: Matching giữ điểm cặp đúng đã nộp trong hạn;
  speed bonus bằng 0 tại deadline. Chi tiết grace period còn mở.

## Nguồn yêu cầu và điều kiện đầu vào

GDD duy nhất: [GDD gốc](../../../GDD/GDD_Quiz_Minigame_Education_MVP.md),
v1.0, 28/10/2026; SHA256:
`5C956EDC2ED4D481545FF264AE5EBB39CFB4400621B2B336EFB1F9A13744B7AB`.
GDD vẫn nằm tại C:/GameTTS/GDD; không sao chép, viết lại hoặc sửa tệp đó.
Các quyết định bổ sung của người dùng được ghi riêng trong tài liệu này.

Không có game-concept.md, systems-index.md, ADR, TR registry hoặc control manifest
trong dự án. GDD có nội dung tương đương concept/index, được ánh xạ dưới đây để
đọc nguồn trực tiếp. Đây là điều chỉnh đầu vào theo yêu cầu giữ GDD gốc, không
phải tuyên bố các tệp prerequisite đã tồn tại. Cần duyệt ánh xạ trước khi hoàn tất
kiến trúc; không chạy vượt prerequisite sang stories/implementation.

| Đầu vào logic | Nguồn GDD | Hệ thống sử dụng |
| --- | --- | --- |
| Concept, pillars, MVP/exclusions | §0–2 | Toàn dự án |
| Core loop và modes | §3–4 | Session, scoring, ba minigame |
| Nội dung và CMS | §5 | Catalog, revision, publish, admin, dashboard |
| Trải nghiệm | §6 | Unity UI, CMS UI, lỗi và điều hướng |
| Danh mục module và ranh giới | §7–10 | Auth, content, session, progress, analytics, shared |
| NFR và nghiệm thu | §11–12 | Build, API, bảo mật, dữ liệu và QA |
| Thứ tự tích hợp và bàn giao | §13, §15–18 | Vertical slice, demo, docs và rủi ro |
| Tương lai | §14 | Chỉ ranh giới mở rộng; không triển khai realtime/defense |

AGENTS.md thống nhất phạm vi lớn nhưng chưa dẫn GDD, thiếu một số yêu cầu chi tiết
và còn thông tin skill trống đã lỗi thời. Không sửa AGENTS.md trong lần này.
Backend/CMS chưa có source; Assets/Packages không tìm thấy mã C# do game tự viết.

## Engine Context và Knowledge Gaps

Unity pin: 6000.3.12f1 từ ProjectSettings/ProjectVersion.txt; C#, WebGL ưu tiên,
Windows x64 bổ sung; desktop Chrome/Edge, UI tiếng Việt. Không nâng engine/package.
Packages/manifest.json có uGUI 2.0.0, Input System 1.19.0, URP 17.3.0,
Test Framework 1.6.0. Chưa kiểm chứng font, serializer/AOT, scene UI hoặc WebGL build.

Không có bộ engine-reference VERSION/breaking/deprecated/modules trong dự án:
đánh giá toàn diện engine risk = NOT ASSESSED. Kiểm tra tài liệu chính thức Unity
6000.3 xác nhận UnityWebRequest qua Fetch chịu CORS và không được chờ mạng bằng
vòng lặp chặn; giới hạn C# threads/AOT cần được tính đến. Chỉ thiết kế HTTP bất
đồng bộ, không phụ thuộc native socket, runtime code generation hoặc background
C# thread. Đây là kiểm chứng tài liệu, chưa chứng minh bản build hoạt động.

Nguồn: [Web networking](https://docs.unity3d.com/6000.3/Documentation/Manual/webgl-networking.html),
[Technical limitations](https://docs.unity3d.com/6000.3/Documentation/Manual/webgl-technical-overview.html).

| Rủi ro dự án | Ảnh hưởng | Kiểm chứng bắt buộc sau khi duyệt thiết kế |
| --- | --- | --- |
| HTTP/auth trong browser khác Windows | Cao | Login/API thật trên cả hai build; cookie/headers/CORS |
| AOT/JSON và Unicode | Trung bình | Deserialize DTO từng mode, font tiếng Việt, build WebGL |
| Timer và tab nền/mất mạng | Cao | Deadline server, reconnect, tab background, duplicate POST |
| MCP package trỏ file:D:/UnityMCP/unity-mcp-beta/MCPForUnity | Cao cho tái dựng | Chốt cách cung cấp dependency dev trên máy sạch; chưa sửa manifest |
| Chưa có benchmark | Chưa đo | Thiết bị/network demo; không giả định đã đạt NFR-05 |

## Technical Requirements Baseline

Một GDD đã được xét, đủ §0–19. Có 40 nhóm yêu cầu kỹ thuật dưới đây, 0 ID đã đăng
ký; tất cả ID là PROVISIONAL, không phải registry chính thức. Mỗi nhóm giữ liên
kết nguồn; GDD vẫn quyết định chi tiết bên trong nhóm. Không có Accepted ADR:
coverage theo ADR = 0/40, kể cả những yêu cầu đã có phương án trong bản nháp.

| ID provisional | Yêu cầu / ràng buộc | GDD | Module đề xuất |
| --- | --- | --- | --- |
| TR-platform-001 | Unity WebGL HTTP(S) và Windows x64 dùng chung API | §0,2,11 | Client/Deployment |
| TR-platform-002 | UI desktop 16:9, Vietnamese/Unicode, keyboard/pointer, feedback ngoài màu | §0,6,11 | Presentation |
| TR-auth-001 | Register/login/logout, profile, username unique, password hash | §2,5.4,8.1,10.3 | Auth |
| TR-auth-002 | ADMIN/PLAYER, ownership, khóa user có hiệu lực API, bảo vệ admin cuối | §0.2,5.3–4,9.1 | Auth/Admin |
| TR-content-001 | Published topics/ordered levels, modes khả dụng và locked state | §3.3,5.1,8.1 | Catalog/Progress |
| TR-content-002 | Admin CRUD, filter type/topic/difficulty/status, assign questions | §2,5,8.3 | Content/CMS |
| TR-content-003 | Draft/Published/Archived, publish validation, soft deletion | §5.2–3 | Content |
| TR-content-004 | MCQ 2–4 lựa chọn, đúng chính xác một, không trùng sau chuẩn hóa | §4.1,5.3 | Validation |
| TR-content-005 | True/False có boolean key, không tùy tiện hai free-text options | §4.2,5.3 | Validation |
| TR-content-006 | Matching 3–6 cặp, text trái/phải duy nhất, mapping an toàn | §4.3,5.3 | Validation/Session |
| TR-content-007 | Revision immutable; publish mới không thay session/historical key | §5.2,5.6,9 | Content/Session |
| TR-content-008 | Nội dung từ DB/API, đủ seed ba mode, không câu hỏi hard-code | §0,2,11–13 | Content/Deployment |
| TR-session-001 | Một user/level/mode, chọn Published revisions không lặp, cố định order | §3.2,10.1 | Session |
| TR-session-002 | Validate unlock, mode enabled, đủ câu hỏi khi create | §3.3,8.2 | Session/Content |
| TR-session-003 | Server lưu activation/deadline; GET không reset timer | §4.4,8.2,10 | Session |
| TR-session-004 | Submit một lần/item, idempotency chống cộng điểm trùng | §4,8.2,10.1 | Session |
| TR-session-005 | Không lộ key trước submit, không tin score/timer client | §3.2,7.4,10 | Session/Auth |
| TR-session-006 | Completed/Abandoned/Expired; bỏ lượt không unlock | §3.2,10 | Session |
| TR-session-007 | Mất mạng khóa submit mới, sync trạng thái server, không offline play | §10.2 | Client/Session |
| TR-gameplay-001 | MCQ một lựa chọn, khóa thao tác sau submit, timeout sai/reset | §4.1 | Session/Quiz UI |
| TR-gameplay-002 | True/False chung timer/scoring lifecycle | §4.2 | Session/TF UI |
| TR-gameplay-003 | Matching sửa nối trước nộp, nộp cả bảng, accuracy từng cặp | §4.3 | Session/Matching UI |
| TR-scoring-001 | Base/speed/combo có bounds, floor, không âm, server authority | §4.4 | Scoring |
| TR-scoring-002 | MCQ/TF streak theo câu, Matching theo bảng perfect | §4.3–4 | Scoring |
| TR-scoring-003 | Accuracy gồm mọi đơn vị sai/bỏ trống, không dùng bonus để unlock | §4.4–5 | Scoring/Progress |
| TR-progress-001 | Level đầu mỗi topic mở sẵn; một mode đạt ngưỡng mở level sau | §0.2,4.5 | Progress |
| TR-progress-002 | Star thresholds tăng dần, cấu hình và snapshot cho session | §0.2,4.5,10.1 | Content/Progress |
| TR-progress-003 | Finish+progress atomic; best max, không thu hồi unlock | §3.2,4.5,10.1 | Session/Progress |
| TR-progress-004 | Khóa reorder Published level đã có lượt; giữ progress qua revision | §4.5 | Content/Progress |
| TR-history-001 | History server bền qua login/build; revision refs không cascade-delete | §2,9,11 | History |
| TR-analytics-001 | Dashboard completed sessions: counts, accuracy, pass rate, top-5 sai | §5.5,9.2 | Analytics |
| TR-api-001 | /api/v1, DTO theo mode, OpenAPI, error envelope/requestId | §8 | HTTP/API |
| TR-api-002 | Input validation, 401/403/409/422/429, retry GET an toàn | §7.4,8.4,10 | HTTP/API |
| TR-storage-001 | PostgreSQL: keys/FKs/unique, rules schema, migration, seed | §9,13,17 | Persistence |
| TR-security-001 | HTTPS, RBAC/ownership, không secrets/token/key trong log/build | §7.4,10.3 | Auth/Deployment |
| TR-security-002 | CMS text/input an toàn, password handling, backup/dump demo | §5.4,10.3 | CMS/Operations |
| TR-ux-001 | Các màn Unity/CMS, loading/empty/error/retry/expired/results/replay | §6 | Presentation |
| TR-quality-001 | NFR-01..10; API catalog mục tiêu <1s ở môi trường demo | §11 | QA/Operations |
| TR-quality-002 | ACC-01..16, critical paths, WebGL slice sớm và clean setup | §12–13 | QA |
| TR-delivery-001 | Source, ERD, OpenAPI, Test Plan/evidence, README, video, báo cáo | §1.2,17 | Delivery |

Phạm vi cố định: ba mode; không Tower/Enemy/Wave/room/lobby/chat/payment/media
editor/classroom/import CSV trong MVP (§2.2,14). Chỉ dự kiến ranh giới mode chung,
không xây extension framework cho tương lai. §18 learner age/curriculum/art/dataset
còn mở; không biến thành yêu cầu đã chốt.

## System Layer Map và Module Ownership

Đề xuất một API ứng dụng dạng modular monolith, một PostgreSQL, một CMS riêng và
hai build Unity. Đây là bố cục để duyệt; không cần microservices/queue/realtime MVP.

```mermaid
flowchart LR
  U[Unity WebGL / Windows] -->|HTTPS /api/v1| H[Express + TypeScript API / Server session guards]
  C[React + TypeScript CMS] -->|HTTPS admin routes| H
  H --> A[Application services]
  A --> D[Session / Scoring / Progress / Content rules]
  A --> P[Prisma persistence adapters]
  P --> DB[(PostgreSQL)]
```

Các layer là phân loại trách nhiệm, không đồng nghĩa service triển khai riêng.
Platform (Unity runtime/browser/OS/PostgreSQL engine) không có epic game riêng.

| Layer | Module | Owns | Exposes / consumes |
| --- | --- | --- | --- |
| Foundation | Client transport, runtime config, composition | HTTP lifecycle, base URL, auth transport adapter, cleanup/cancel | DTO/errors cho client application; UnityWebRequest chỉ trong adapter |
| Foundation | API boundary, Auth, Persistence | request parsing, identity/roles, secret config, DB access/migrations | principal, checked commands, transaction; không giao DB/key cho client |
| Core | Session application | session lifecycle, sequence, item activation, deadline, submission orchestration | create/current/submit/finish/abandon; gọi rules và repository |
| Core | Scoring rules | correctness/units, floor/clamp, streak và score calculation | Hàm thuần từ snapshot+server elapsed+validated answer; không I/O |
| Core | Progress rules | pass/stars/next eligible level và best-max semantics | Progress delta do finish transaction áp dụng; không tự commit |
| Feature | Content/catalog/publishing | topic, level rules, revisions, assignments, publish validation | catalog DTO và pinned session snapshot; không cho CMS tự ghi DB |
| Feature | History/analytics/admin users | authorized read models, dashboard aggregation, management use cases | paginated history/dashboard/admin commands; guards và repositories |
| Presentation | Unity screens và ba controllers | điều hướng, transient selection, timer display, feedback | SessionClient + CatalogClient; không tự quyết định score/unlock |
| Presentation | CMS forms/dashboard | draft form state, feedback validation, admin navigation | Admin API; client validation hỗ trợ, server quyết định cuối |

Domain không import UI/HTTP/ORM. Application định nghĩa các port cần thiết;
adapter thực thi port; composition root ghép phụ thuộc. Không tạo interface cho
mọi class. Content không gọi ngược UI; Analytics không sửa lịch sử. Session
orchestrates Scoring/Progress; không để Progress gọi ngược Session gây vòng lặp.
Unity có thể dùng code thuần C# cho state/presentation, nhưng công thức server
TypeScript và client không được trở thành hai nguồn quyết định điểm.

Đường dẫn tương lai: Assets/_Game/Scripts/{Application,Infrastructure,Presentation},
Assets/_Game/Tests/{EditMode,PlayMode}, Backend/, CMS/, docs/architecture/,
production/qa/evidence/, Builds/{WebGL,Desktop}. Đây là kế hoạch, chưa tạo source.

## Data Flow và tính nhất quán

### Bootstrap và catalog

Runtime config → HTTP adapter → auth state → topics → levels/progress → chọn mode.
Không có session giả nếu API lỗi. UI chuyển trạng thái loading/error/empty/retry.
Windows dùng cùng contract; backend quyết định quyền/unlock kể cả client sửa UI.

### Publish và tạo phiên

CMS draft → validate server → publish immutable revision. Session create kiểm tra
ownership/level availability và chọn đủ revisions Published không lặp. Cố định
order, option shuffle/mapping, scoring/timer/star/pass rules trong snapshot server.
Chỉ trình bày item hiện tại; revision mới/archive không thay snapshot đang chơi.
Đề xuất create-session idempotency để double-click/retry không tạo hai lượt ngoài ý
muốn; chưa chốt contract/key. Cần chốt chính sách nhiều phiên ACTIVE/user.

### Chơi, chấm và Matching

Input UI → lựa chọn tạm → submit command → server validate → chấm snapshot →
persist submission/streak/score trong transaction → feedback → next item.
Timer UI chỉ hiển thị deadline và serverTime, không là bằng chứng speed.
Không tính điểm ở vòng Update; mọi API là bất đồng bộ. Timer không reset do GET,
refresh hoặc reconnect. Chính sách lúc active item kế tiếp cần chốt trước code.

Matching trả leftId/rightId opaque độc lập, không dùng pair_id chung ở hai cột,
không lộ hidden mapping qua thứ tự hoặc ID. Submit phải là partial one-to-one
mapping trong item hiện tại; ID ngoại lai/duplicate-left/duplicate-right bị từ chối.
Mỗi cặp đúng là một đơn vị. Một item chỉ có một submission hợp lệ.

Quyết định người dùng: giữ điểm cặp đúng trong bài nộp hợp lệ trước/ở deadline;
speed bonus = 0 ở deadline. Tính base+combo theo snapshot; chỉ bảng perfect tăng
streak, còn lại reset. Request đến sau deadline không được tự coi là đã nộp trước:
grace period/late acceptance vẫn OPEN. Nếu không có submission server đã nhận,
server không biết mapping cục bộ; đề xuất timeout empty = 0 correct, không giả
lập auto-submit thành công khi mất mạng. Không thêm autosave từng drag vào MVP
khi chưa được duyệt.

### Finish, history và analytics

Một transaction xác nhận mọi item đã chấm/timeout, kết thúc session, lưu totals,
upsert best/max và mở next eligible level. Unique submission(item_id), khóa/CAS
session và upsert/row locking cần được thiết kế theo ORM; hai finish đồng thời
không được ghi twice hoặc hạ best score. Retry trả kết quả đã commit, không tính lại.
Không gọi network từ trong transaction. History immutable; progress là aggregate.
Dashboard đọc completed history, không chỉ bảng progress. Cần quy định weighting
accuracy và đơn vị top-5 Matching để tránh thống kê sai khi board size khác nhau.

### Mất kết nối và lỗi

GET retry có giới hạn/backoff; POST timeout là kết quả chưa biết, không phải thất
bại chắc chắn. Query session/item rồi replay bằng cùng idempotency key nếu contract
cho phép. Không cộng điểm lạc quan. Reconnect giữ deadline server, session hết hạn
quay về replay. Phiên xác thực hết hạn: khóa action và giữ gameplay session ID để sync sau auth;
không tự gia hạn gameplay. Poll/reload sau restart cần materialize timeout bằng
server rules; không mặc định chỉ client mới có thể kết thúc item.

## API Boundaries (bản nháp contract, chưa là OpenAPI)

Giữ endpoint GDD §8, /api/v1. Các field và cơ chế idempotency dưới đây là đề xuất
để rà soát, không tuyên bố contract đã chốt. Authenticated principal luôn từ server.

| Boundary | Input | Output / invariant |
| --- | --- | --- |
| Auth | register/login/logout, profile update | server session identity/role, browser cookie hoặc Windows adapter; không trả password_hash |
| Catalog | topics, levels và me/progress | Published metadata, allowed modes, unlocked, best stars; không key câu hỏi |
| Create session | levelId, mode; request key nếu chọn | sessionId, status, snapshot version; validate đủ data/unlock |
| Current item | sessionId thuộc principal | itemId, type, sequence, serverTime/deadline, public presentation; không reset timer |
| MCQ submit | itemId + selectedOptionId | accepted verdict, score breakdown, accuracy units, state; options thuộc item |
| TF submit | itemId + selectedValue:boolean | cùng verdict lifecycle |
| Matching submit | itemId + matches[{leftId,rightId}] | correctUnits/totalUnits, board streak result; mapping thật chỉ server |
| Finish | sessionId + idempotency context | completed immutable result + progress; không nhận total client |
| Abandon | sessionId | trạng thái terminal không unlock; transition hợp lệ |
| Admin content | draft CRUD/publish/archive/assign | authoritative validation và revision identity; RBAC |
| History/dashboard | filters + pagination | scoped history hoặc admin aggregates; denominator rõ |

Session clock, UTC/date serialization, UUID format, pagination, request size,
feedback key exposure sau submit, status-transition errors và việc submit trả next
item hay client GET tiếp đều chưa là contract cuối. Preserve error envelope
`error: {code,message,details,requestId}` (§8.4). Replay cùng key+payload trả lại
kết quả đã lưu; cùng key nhưng payload khác đề xuất 409. Cần finalize response
codes của duplicate-success thay vì vừa success vừa lỗi tùy route.

### Bổ sung ERD cần thiết

Giữ entities và unique/FK trong GDD §9. Session cần persist rule snapshots/version,
mode availability và randomization; answer mapping tách khỏi public presentation.
Progress cần xác định best_score theo mode để tránh so 10 câu với 20 cặp; best_stars
có thể tổng hợp level. Đề xuất session/mode best riêng nhưng chưa chốt thay schema.
Question revision giữ answer key protected; payload size/schema cụ thể phải validate.
Không sửa ERD gốc và chưa tạo migration trong workflow kiến trúc.

## Công nghệ đã duyệt và cơ sở lựa chọn

Các lựa chọn dưới đây đã được người dùng duyệt ngày 28/10/2026. Những phương án
khác trong bảng chỉ giải thích trade-off; không còn là lựa chọn đang chờ duyệt.
Chưa pin phiên bản hay cài package. Đây không phải kết quả benchmark.

| Thành phần | Lựa chọn đã duyệt | Phạm vi |
| --- | --- | --- |
| CMS | React + TypeScript | Form quản trị, publish, dashboard qua Admin API |
| Backend | Node.js + Express + TypeScript | REST /api/v1; modular monolith theo đề xuất |
| Database | PostgreSQL | Content/revision, lịch sử, tiến độ và dữ liệu session |
| ORM | Prisma | Persistence/migrations, transaction có ràng buộc DB |
| Xác thực | Server-side session | Browser cookie bảo vệ; Windows adapter cùng backend xác thực |

Authentication session khác GAME_SESSION: một phiên đăng nhập xác định identity,
còn GAME_SESSION ghi một lượt chơi. Logout/thu hồi đăng nhập không tự xóa lịch sử
hoặc tự hoàn tất lượt chơi. Mỗi request vẫn kiểm tra user active, role và ownership.

### CMS và backend

| Lựa chọn | Lợi ích cho MVP | Chi phí / khi nên chọn |
| --- | --- | --- |
| React + TypeScript, CMS riêng | UI component hợp các form MCQ/TF/Matching, publish preview và dashboard theo GDD | Tự làm forms/permissions/error states; React không cung cấp sẵn CMS/RBAC |
| CMS/headless sản phẩm sẵn có | CRUD/auth quản trị có thể có sẵn | Phải kiểm chứng revision/publish/session snapshots và role ownership; không tự động thay thế scoring API |
| Express + TypeScript modular monolith | Theo stack GDD, router/middleware nhỏ, linh hoạt cho một API MVP | Nhóm tự thống nhất DI/validation/error/RBAC/module layout; cần test chống bỏ sót guard |
| NestJS trên Node/TypeScript | Modules/providers/DI có cấu trúc rõ cho auth/content/session/progress | Thêm decorators/conventions và chi phí học; phù hợp khi đội quen Nest hoặc scope lớn hơn |

Đã chọn React + TypeScript và Express + TypeScript như GDD,
modular monolith với validation/auth/error middleware dùng thống nhất. Không cần
SSR/SEO hay microservices cho CMS nội bộ. Nest là phương án có cấu trúc tốt nếu
đội muốn DI/conventions mạnh; không có bằng chứng hiệu năng để chọn hơn Express.
Các runtime/library major versions phải pin khi chọn toolchain, không đoán theo GDD.

Nguồn: [React components/state](https://react.dev/learn/thinking-in-react),
[Express security responsibilities](https://expressjs.com/en/advanced/best-practice-security/),
[Nest modules](https://docs.nestjs.com/modules).

### PostgreSQL và ORM

PostgreSQL khớp relational history/revision/progress, FKs/unique constraints;
đã nằm trong kết luận phạm vi GDD. JSON rules vẫn cần schema validation; JSON
không thay thế integrity constraints. Không đề xuất đổi DB ở bước này.

| Lựa chọn | Lợi ích | Chi phí / điểm kiểm chứng |
| --- | --- | --- |
| Prisma | Schema/query tooling và migration workflow; có transaction API | Pin major version trước thiết kế adapter; generated API/behavior thay đổi theo phiên bản; advanced locking/query có thể cần SQL |
| Drizzle | Hướng SQL/TypeScript, thuận kiểm soát truy vấn dashboard và transactions | Đội phải nắm SQL, transaction isolation và migration review; không tự giải quyết race |
| SQL trực tiếp với driver | Kiểm soát câu lệnh/locking rõ | Tự quản migrations, mapping và type safety; nhiều phần phải duy trì cho CRUD MVP |

Đã chọn Prisma cho CRUD/schema của MVP. Drizzle là phương án đã cân nhắc khi
ưu tiên kiểm soát SQL. Cả hai có transactions; lựa chọn
ORM không thay thế unique constraints, serialization/CAS hay bài test concurrent finish.
Tài liệu Prisma hiện tại đã khác nhiều ví dụ cũ: chưa pin cú pháp/API theo trí nhớ.

Nguồn: [Prisma transactions](https://www.prisma.io/docs/orm/fundamentals/transactions),
[Drizzle transactions](https://orm.drizzle.team/docs/transactions),
[PostgreSQL constraints](https://www.postgresql.org/docs/current/ddl-constraints.html).

### Xác thực: token format khác transport/storage

JWT là format token; cookie là cách vận chuyển/lưu trữ. JWT cũng có thể nằm trong
cookie, session ID cũng có thể dùng bearer transport trên desktop. Không đồng
nhất JWT với localStorage hoặc cho rằng cookie luôn loại trừ Windows.

| Phương án | Lợi ích | Chi phí và rủi ro |
| --- | --- | --- |
| Server-side opaque session | Thu hồi/logout/khóa user rõ bằng server session store; browser dùng HttpOnly cookie | Windows cần adapter session credentials; phải chọn cookie persistence; DB session lookup và CSRF cho cookie writes |
| JWT access + refresh | Bearer API thuận cho Windows và mở rộng nhiều client; access verification có thể không cần session lookup | Refresh rotation/reuse detection, revocation và role changes khó hơn; logout không tự làm access JWT hết hiệu lực |
| Browser cookie session, Windows bearer adapter chung session backend | Giữ secret browser khỏi JavaScript, desktop transport phù hợp | Hai transport cần tests/guards chung, quản lý vòng đời thống nhất; là đề xuất cần kiểm chứng trong slice |

Đã chọn opaque session server-side cho MVP ưu tiên WebGL; thiết kế theo đề xuất browser
same-origin HttpOnly/Secure/SameSite cookie và CSRF protection; Windows adapter
cùng identity/session store. Không thêm Redis mặc định: đánh giá PostgreSQL session
store đủ cho môi trường demo trước. JWT access+refresh không được chọn cho MVP.
Nếu Windows dùng bearer transport thì credential là opaque session credential,
không tự chuyển thành JWT hay thêm refresh-token protocol.

Chi tiết cần hoàn thiện trước auth code: schema/session store adapter phù hợp
Express và Prisma, hash credential lưu server, TTL idle/absolute, regenerate ID
khi login/thay quyền, revoke/logout và hiệu lực khóa user. Browser cookie policy,
CSRF và Windows credential transport cần được thể hiện trong contract và kiểm thử.
Chưa tự chọn package session middleware/store hoặc tạo bảng/migration.

Browser không lưu credential/token dài hạn trong localStorage/sessionStorage
hoặc PlayerPrefs. Windows MVP có thể chỉ giữ credential phiên trong memory,
đăng nhập lại khi mở app; nếu cần remember-me phải dùng secure storage được duyệt.
Browser refresh persistence, cookie transport WebGL và Windows đều phải thử thật;
không hứa tương thích chỉ từ Editor. Không mặc định admin dùng chung phiên player.

Nguồn: [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html),
[OWASP REST security](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html).

## ADR Audit và Required ADRs

Không tìm thấy ADR hoặc registry: 0 Accepted, 0 Proposed trên đĩa; 40/40 nhóm
TR chưa có Accepted ADR. Các mục dưới đây là danh sách quyết định cần viết sau,
không phải ADR đã được tạo hoặc số ID đã dành riêng.

| Ưu tiên | Quyết định cần ghi nhận | TR liên quan | Chặn phần việc |
| --- | --- | --- | --- |
| Foundation 1 | Stack/toolchain, layout modular monolith, HTTP adapter, deployment origins | platform, api, storage | Setup backend/CMS và tích hợp browser |
| Foundation 2 | Auth transport/store, logout/revocation/roles, CSRF, session concurrency | auth, security | Auth và admin API |
| Core 1 | Session activation/deadline/grace/idempotency, server scoring và Matching timeout | session, scoring, gameplay | Gameplay submit/timeout/reconnect |
| Core 2 | Revision+rules snapshots, transaction/locking, progress best theo mode | content-007, progress, history, storage | Publish/session/history/progress |
| Feature | Dashboard denominators, filters/timezones, top-5 unit semantics | analytics, quality | Dashboard chính xác |
| Presentation | UI navigation/accessibility, DTO presentation, input adapter | platform-002, ux | UI production và visual QA |

Phải giải quyết Foundation/Core trước code tương ứng. Workflow ADR authoring,
acceptance, architecture-review/registry và control-manifest chưa được chuyển
thành Codex skills; thực hiện riêng theo yêu cầu, không gọi giả các command đó.

## Architecture Principles

1. GDD gốc và quyết định người dùng có provenance; giả định không thành Accepted ADR.
2. Server quyết định correctness/time/score/unlock; client chỉ điều khiển trải nghiệm.
3. Snapshot bất biến bảo vệ lịch sử khi CMS thay đổi; atomic writes bảo vệ progress.
4. Kiểm chứng WebGL thật sớm; Editor success không thay browser/build evidence.
5. Ba minigame chia sẻ session contract, không kéo future multiplayer/defense vào MVP.

## Open Questions và bước tiếp theo

| ID | Vấn đề | Trạng thái / tác động |
| --- | --- | --- |
| QQ-01 | Stack và phiên bản toolchain | Đã duyệt React/TypeScript + Express/TypeScript + PostgreSQL + Prisma; còn pin versions |
| QQ-02 | Server session details và deployment origins | Đã chọn server session; còn store adapter/schema, TTL/regeneration/revocation, cookie/CSRF và Windows transport |
| QQ-03 | Matching cặp đúng tại deadline | Quy tắc điểm đã chốt trong chat; grace và unsent mappings còn mở |
| QQ-04 | Item activation, auto-advance, EXPIRED/ABANDONED, nhiều phiên ACTIVE | Trước session contract |
| QQ-05 | best_score theo mode; dashboard accuracy weighting/top-5 matching | Trước schema/analytics |
| QQ-06 | Learner age/curriculum/art, demo seed count, performance hardware | Có thể refine sau; cần trước UX/demo acceptance |
| QQ-07 | Tham chiếu GDD external thay concept/index files | Cần duyệt ánh xạ; không duplicate GDD |
| QQ-08 | Endpoint publish topic, DTO limits, admin password reset | Trước OpenAPI cuối và admin stories |
| QQ-09 | Tái dựng MCP dev dependency từ D: | Trước clean-checkout acceptance; không sửa tự động |

Bước tiếp theo: hoàn thiện chi tiết session/transaction và duyệt layer/module map;
ghi các lựa chọn stack/auth đã chốt thành ADR theo luồng riêng, cùng các quyết
định Foundation/Core còn lại. Sau đó rà soát traceability,
control manifest, test setup, UX và mới create-epics/create-stories/qa-plan.
Chưa chạy gate pre-production, chưa build/test, chưa tạo game features.
