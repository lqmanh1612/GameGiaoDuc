# GameGiaoDuc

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

Tested: Unity6000.3.12f1, Node24.15 (Node>=22), PostgreSQL17 via the development
embedded-postgres dependency, Prisma6.19.3. Keep lockfiles. From this project:

```powershell
Set-Location Backend
npm.cmd ci
npm.cmd run dev:setup
npm.cmd run generate
powershell -ExecutionPolicy Bypass -File scripts/start-local.ps1
node --import tsx scripts/seed-teacher.ts
# Explicit optional local Admin bootstrap, never automatic or for production:
node --import tsx scripts/seed-admin.ts
Set-Location ../CMS
npm.cmd ci
npm.cmd run build
```

API binds localhost:3100; persistent development PostgreSQL uses55432.
Open http://localhost:3100/cms/ to register as a student or teacher and to manage
content and classrooms. http://localhost:3100/game/ serves Builds/PracticeEntryWebGL.
Classroom sets opened from Unity lead to the matching set catalogue in
Chơi tự chọn. Classroom topics that have published lessons still open their
learning path.

Student practice is available at http://localhost:3100/practice/. In CMS,
publish a Quiz Set and share its topic with a class. Students join that class,
choose the set and select any compatible minigame. Teacher-authored levels are
optional for this flow. Students can replay the set or switch games. Learning
Path scores, stars and reports use the existing rules. Practice feedback lives
only in the temporary practice run.

For the two Unity practice games, build `PracticeWebGlBuild.Build` in Unity
6000.3.12f1 batch mode with `-buildTarget WebGL`. Express serves
`Builds/KnowledgeDefenseWebGL` and `Builds/MonsterBrawlWebGL` on the same
origin as the lesson catalogue.
Students sign in there to access the curriculum and join classes by code.
See docs/architecture/adr-0011-api.md.
Latest Windows: Builds/ADR0011Windows/GameGiaoDuc.exe. In Unity, open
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

## Source and verification

- Assets/_Game: game scripts, scenes, editable UI prefabs and theme.
- Backend: API, Prisma schema/migrations, persistent development setup and tests.
- CMS: authoring, reports and Admin UI. Admin accounts/role/active changes revoke
  target sessions; no hard deletion. Teacher sees only owned content.
- docs/architecture: ADR0001–0009, OpenAPI and data/ERD documentation.
- docs/ui-prefab-editing.md: where to edit all three minigame screens.
- production/qa/evidence/{cms-classic-acceptance,true-false,matching,dashboard-admin}:
  actual runtime reports, test evidence and screenshots.

Backend: npm.cmd run build and npm.cmd test (11groups currently passed).
CMS: npm.cmd run build; strict TypeScript validation is recorded in the QA report.
Windows/WebGL development builds include QA hooks; production release builds and
low-end performance/educator review are separate gates. Multiplayer/Knowledge
Defense remain future scope.

Keep source/meta/ProjectSettings/Packages and backend/CMS lockfiles when sharing.
Exclude Library,Temp,Logs,node_modules,Backend/.runtime and private backups.
MCP9.6.1-beta.3 is now embedded in Packages/com.coplaydev.unity-mcp with its MIT
license; keep this folder when sharing. Unity package lock resolved it as embedded.
Post-packaging compilation/reconnect and clean-machine startup are still unverified
because the explicit refresh action could not pass automatic approval review due
to usage limits. See docs/third-party-mcp.md. Engine/tool versions were not upgraded.

## Save safety

Game results live in PostgreSQL, not Unity scenes. UI changes live in prefabs and
scripts. Private consistent logical snapshots are under Backend/.runtime/backups.
The before-Matching snapshot was restored and all21tables compared in an isolated
database; see matching/backup-restore.json. JSONv1 restore requires the original
Node timezone (Asia/Saigon here). Never restore an old snapshot over a database
containing newer results. Source recovery snapshots are under production/recovery.

The original GDD remains external at C:/GameTTS/GDD/GDD_QuizLearningPath_v2_0.md;
it has not been rewritten/copied. The external CCGS framework is read-only.

User scope decision2026-11-01: keep the current CMS. Topic/Unit metadata draft
editing, unpublished sorting controls, inline question creation and visual preview
are retained in Story009 backlog. ADR0010 is deferred; no tables were added.
