# GameGiaoDuc

## Trạng thái hiện tại — 23/11/2026

Luồng học sinh: Trang vào → Đăng nhập → Giáo trình; mở Lớp của tôi từ điều hướng.
CMS giáo viên: Create / My Sets / History / Settings; có quản lý lớp, đổi tên hiển
thị và đổi mật khẩu. Đổi mật khẩu thu hồi tất cả phiên theo ADR-0014.

Chơi tự chọn có Classic, Đúng/Sai, Matching, Knowledge Defense và Monster Brawl.
ADR-0015 bổ sung lưu lượt luyện tập và báo cáo riêng; không cộng điểm/sao hoặc
mở khóa giáo trình. History phân biệt luyện tập với bài học chính thức. Kết quả
thắng/thua arcade là thông tin client chưa xác minh. Lượt RAM cũ không được bịa
lại thành lịch sử. Xem [hướng dẫn lịch sử](docs/practice-history.md).

Build Windows mới nhất: Builds/DirectCurriculum20261123/Windows/GameGiaoDuc.exe;
script đóng gói đưa bản này vào Builds/ReleaseWindows trong ZIP.
WebGL bàn giao: Builds/ReleaseWebGL, KnowledgeDefenseWebGL, MonsterBrawlWebGL.
Build release từ source bằng ProductionBuild.Batch và PracticeWebGlBuild.Build
trên Unity đã khóa phiên bản. CompletionBuild.Batch dành cho bản phát triển/QA.
Đây là milestone Production/kiểm chứng, không tự coi là bản phát hành Internet.

Đã chọn phương án HTTPS theo ADR-0016; chưa có máy chủ/tên miền. Cấu hình bàn giao
ở [deployment/https](deployment/https/README.md); chưa chứng minh public HTTPS/Linux.
Kiểm thử trên một máy vật lý khác vẫn cần thành viên nhóm xác nhận.

Tạo gói source có cả file mới chưa Git-track bằng scripts/package-source.ps1.
Gói không chứa database/secret, node_modules, Library, build hay GDD gốc bên ngoài.
Chưa commit/push không có nghĩa GitHub đã chứa các thay đổi mới.

## Teacher My Sets

Open `/cms/?portal=teacher` and sign in as a teacher. **Bộ câu hỏi của tôi**
opens by default. Enter a set title, choose **Tạo bộ**, then author questions
inside the set using **Lưu câu** or **Lưu và thêm tiếp**. Choose **Chia sẻ
cho lớp**, tick the classes, and choose **Lưu và chia sẻ** to publish all
saved questions together. Students open the set through `/practice/`.
If a question is incomplete, the publication transaction returns numbered
validation errors. Students continue using the previous published revision.
Older sets that share a topic or a learning path offer **Tạo bản riêng để
soạn**. This creates a separate draft copy with its own classroom sharing.

Unity educational single-player MVP: Learning Path, Classic Quiz, True/False,
Matching Pairs, Express API/PostgreSQL, React Teacher CMS and Admin/reporting.
Current technical gates: Stories004–007 passed. Full GDD/delivery acceptance is
tracked separately; do not infer it from a successful build.
Story008 technical run2026-11-03 passed same-path3mode Windows/WebGL,11backend
groups, isolated installation and backup restore. User accepted current MVP after
viewing/playing2026-11-03 and authorized temporarily deferring other-machine setup.
Story008 is closed for local MVP scope with that exception; portability is still
untested. See production/qa/evidence/mvp-acceptance/acceptance-exception.md and report.md
and mvp-demo.html (three original video clips in a playable playlist).

## Run locally

Final build regression24/11/2026: current Windows and ReleaseWebGL passed
CMS publication → three official modes → saved results, two-way same-account
history/progress, session recovery, network faults and lower replay. Database
and dashboard matched7 completed attempts/60 submissions. See
[final build evidence](production/qa/evidence/final-builds-20261124/report.md)
for exact binaries, results and scope limits. QA database/services were removed.

Tested: Unity6000.3.12f1, Node24.15 (Node>=22), PostgreSQL17 via the development
embedded-postgres dependency, Prisma6.19.3. Keep lockfiles. Extract source and
players archives into the same destination first, preserving GameGiaoDuc/Backend,
CMS and Builds siblings. If using source only, build ProductionBuild.Batch and
PracticeWebGlBuild.Build in Unity before starting the complete local system.
From the project root:

```powershell
Set-Location Backend
npm.cmd ci
npm.cmd run dev:setup
npm.cmd run generate
Set-Location ../CMS
npm.cmd ci
npm.cmd run build
Set-Location ../Backend
powershell -ExecutionPolicy Bypass -File scripts/start-local.ps1
node --import tsx scripts/seed-teacher.ts
# Explicit optional local Admin bootstrap, never automatic or for production:
node --import tsx scripts/seed-admin.ts
```

API binds localhost:3100; persistent development PostgreSQL uses55432.
Open http://localhost:3100/cms/ to register as a student or teacher and to manage
content and classrooms. http://localhost:3100/game/ serves Builds/ReleaseWebGL
by default, matching the players archive. No Unity Editor is needed to run the
provided builds. Do not open the WebGL index.html directly from the filesystem.
The startup script checks that index.html exists and matches the served page;
if an older API is already running with another build, stop it and rerun setup.
Classroom sets opened from Unity lead to the matching set catalogue in
Chơi tự chọn. Classroom topics that have published lessons still open their
learning path.

Student practice is available at http://localhost:3100/practice/. In CMS,
create a set in My Sets and use Chia sẻ cho lớp → Lưu và chia sẻ. Students join that class,
choose the set and select any compatible minigame. Teacher-authored levels are
optional for this flow. Students can replay the set or switch games. Learning
Path scores, stars and reports use the existing rules. Practice answers/history now persist separately under ADR-0015.

If practice requires login again, the student returns to the same set, active run
or results URL after signing in. Only internal `/practice/` return destinations
are accepted. Ordinary student login still opens the curriculum; Teacher/Admin
continue to their CMS. Regression: from Backend, run
`node --import tsx scripts/verify-completion.mjs --practice-login-return` (temporary QA DB).

For the two Unity practice games, build `PracticeWebGlBuild.Build` in Unity
6000.3.12f1 batch mode with `-buildTarget WebGL`. Express serves
`Builds/KnowledgeDefenseWebGL` and `Builds/MonsterBrawlWebGL` on the same
origin as the lesson catalogue.
Students sign in there to access the curriculum and join classes by code.
See docs/architecture/adr-0011-api.md.
Windows in the extracted players archive: Builds/ReleaseWindows/GameGiaoDuc.exe.
Development Windows for automated QA: Builds/LearningPathWindows/GameGiaoDuc.exe. In Unity, open
Assets/_Game/Scenes/LearningPath.unity and Play with the backend running.
On this machine Builds is a junction to D:/GameTTS/GameGiaoDuc/Builds; existing
paths and localhost/game/ remain valid and future output under Builds goes to D.
See docs/build-storage.md. Compilation caches in Library/Temp still use C.
Credentials are generated privately in Backend/.runtime/config.json (DEMO_*,
TEACHER_*, ADMIN_*). Do not commit/share that file or a colleague's database.
Each teammate runs setup for a separate database/credentials; CMS content is
database data and does not transfer automatically with source files.
Use `docs/verify-on-another-machine.md` to record setup and build verification
on a separate machine.

Backend/.env.example documents process variables; the server does not auto-load
.env. Both clients use server cookie sessions and CSRF. No Bearer/JWT or credentials
in PlayerPrefs. Production HTTPS/deployment is not configured by the local scripts.

GAME_WEB_ROOT is optional and resolves relative to Backend, independent of the
shell directory. Its default and both environment examples use
`../Builds/ReleaseWebGL`. For explicit development/QA only, set
`$env:GAME_WEB_ROOT='../Builds/PracticeEntryWebGL'` before starting the API; remove
that override with `Remove-Item Env:GAME_WEB_ROOT -ErrorAction SilentlyContinue`
to return to the delivery build. No automatic fallback to a Development player.

## Source and verification

- Assets/_Game: game scripts, scenes, editable UI prefabs and theme.
- Backend: API, Prisma schema/migrations, persistent development setup and tests.
- CMS: authoring, reports and Admin UI. Admin accounts/role/active changes revoke
  target sessions; no hard deletion. Teacher sees only owned content.
- docs/architecture: ADR0001–0016, OpenAPI and data/ERD documentation.
- docs/ui-prefab-editing.md: where to edit all three minigame screens.
- production/qa/evidence/{cms-classic-acceptance,true-false,matching,dashboard-admin}:
  actual runtime reports, test evidence and screenshots.

Backend: npm.cmd run build. Run node --import tsx scripts/verify-completion.mjs for the current isolated QA suite.
CMS: npm.cmd run build; strict TypeScript validation is recorded in the QA report.
Windows/WebGL development builds include QA hooks; production release builds and
low-end performance/educator review are separate gates. Multiplayer remains future scope; Knowledge Defense and Monster Brawl are authorized practice extensions.

Keep source/meta/ProjectSettings/Packages and backend/CMS lockfiles when sharing.
Exclude Library,Temp,Logs,node_modules,Backend/.runtime and private backups.
MCP9.6.1-beta.3 is now embedded in Packages/com.coplaydev.unity-mcp with its MIT
license; keep this folder when sharing. Unity package lock resolved it as embedded.
Post-packaging compilation/reconnect was verified in Story008 and the current
player builds compile successfully. Fresh Unity import on another physical machine
remains unverified. See docs/third-party-mcp.md. Engine/tool versions were not upgraded.

## Save safety

Game results live in PostgreSQL, not Unity scenes. UI changes live in prefabs and
scripts. Private consistent logical snapshots are under Backend/.runtime/backups.
The before-Matching snapshot was restored and all21tables compared in an isolated
database; see matching/backup-restore.json. JSONv1 restore requires the original
Node timezone (Asia/Saigon here). Never restore an old snapshot over a database
containing newer results. Source recovery snapshots are under production/recovery.

The original GDD remains external at C:/GameTTS/GDD/GDD_QuizLearningPath_v2_0.md;
it has not been rewritten/copied. The external CCGS framework is read-only.

The earlier CMS deferral was superseded by explicit approval of ADR-0010.
TopicDraft/UnitDraft migration 202611160005 is applied; title editing through
draft/publish, unpublished sorting and previews are implemented. Published order
remains locked. Teacher My Sets is the primary simplified authoring flow.

## HTTPS handoff — 2026-11-22

## Student flow and automatic recovery — 2026-11-22

Student Home → My classes → Quiz Set → Minigame → Results → read-only wrong-answer
review / replay / back to the same set. Classic/TF/Matching resume a still-active
run after reload through its run URL or personal History. Arcade battle state is
not saved; its submitted answers remain readable. Official scores/stars/unlocks
are unchanged. Design: design/quick-specs/student-learning-flow.md.

ADR0017 email recovery is approved. Student Home now has account Settings; Teacher
Settings remains. Optional email registration, current-password verified email
updates, explicit verification and single-use reset links are implemented.
Email must be verified BEFORE losing access. SMTP is not configured yet: see
docs/account-recovery.md and deployment/https/api.env.example. QA mail capture
is private and proves no real SMTP delivery. Do not share secrets in chat/source.
New migration202611220007 was rehearsed against a full copy before local apply;
all old application data preserved. No Unity source/engine/player rebuild in this
web/API slice. Existing Release player archives remain usable with the new API.

## HTTPS deployment package

ADR-0016 is accepted. See deployment/https/README.md for Linux/Caddy templates,
explicit migrations, first-Admin bootstrap, backups and real-server acceptance.
No server/domain exists yet: Internet deployment is not verified. Main public
WebGL must use Builds/ReleaseWebGL via GAME_WEB_ROOT; development builds retain
QA hooks. All shipped players are created with BuildOptions.None.

Create source ZIP with `powershell -File scripts/package-source.ps1` and player ZIP
with `powershell -File scripts/package-players.ps1` on this build workstation.
After verifying a new `ProductionBuild.Batch` output, select it explicitly with
`-WindowsBuild ReleaseWindows`; the current script default pins the verified
DirectCurriculum20261123/Windows output. Use `-ValidateOnly` to inspect inputs.
Extract BOTH archives into the same destination, preserving GameGiaoDuc/Backend,
CMS and Builds siblings. Each includes a SHA256 manifest. Private credentials,
local DB, node_modules and Unity caches are excluded; run clean setup on the target.
Neither packaging nor this handoff commits or pushes Git changes.
