# Session checkpoint — Production verification, 2026-11-22

## Final build acceptance — COMPLETE for tested local scope2026-11-24

User requested final Windows/WebGL regression; completed after inactivity resume.
Exact binaries: Builds/DirectCurriculum20261123/Windows and Builds/ReleaseWebGL;
hashes captured/rechecked unchanged, no rebuild. QA API3101/database
gameduc_adr0011_ui_8e7af352af464b0bb81268a414d7de95 and fault proxy3102 stopped;
temporary database removed and verified. Background stdin had closed, so cleanup
verified process IDs/commands/ports, stopped QA only and dropped guarded QA UUID.
Existing3100 healthy/application database untouched. Private credentials and
fixture only in Backend/.runtime/final-builds-20261124.json, never share it.
Evidence folder production/qa/evidence/final-builds-20261124. CMS UI published3
fresh Levels after builds. Windows completed Classic100%/3stars/1610, TF100%/
3stars/1598, Matching80%/2stars/1264 (partial/deadline cases). Windows screenshot
history and best stars show later WebGL results. WebGL actual canvas3 modes,
lost committed submission/finish response, GET failure/retry and expiry/relogin
all passed; webgl-result.json. Windows expiry, GET failure/retry, lost committed
submission/reconcile passed. Native lower replay completed1/10/130/0stars;
best1610/3stars and all unlocks preserved. Both-platform logout observed, native
window closed. Final DB/report proof:7 completions,60 submissions,67/80 units,
6 passed,1 learner; dashboard screenshot matches. final-proof.json and cleanup.json
passed; report.md records tested scope/limitations and minor duplicate result CTA.
No runtime feature/auth/scoring/schema changes, ZIP, commit or push. Remaining
handoff work: reproducible demo/docs/package evidence and previously audited
dependency/other-machine/Internet gaps; this does not close those separate gates.

## Practice login return fix — 2026-11-23

User requested restoring the set/run destination after login. CMS now applies
studentLoginDestination to the existing practice next query, limited to exact
internal /practice/ with query preserved; rejects external/non-practice/traversal
and control/backslash destinations. Ordinary student login still /game/; explicit
Settings/History and Teacher/Admin CMS unchanged. No auth policy/schema/scoring
changes. CMS rebuilt, strict TypeScript and JS syntax checks passed.
New browser regression + --practice-login-return runner flag: reproduced old
redirect to /game/, then final6 groups pass on disposable3101 DB (cleaned up).
Includes actual session revocation at question2, re-login/resume, unchanged1 run/
1 saved answer, results URL, invalid destinations, settings/logout and roles.
Live3100 CMS bundle hash matches; UI re-login returns /practice/. Its QA account
has no shared set, so set/run cases are verified on isolated DB only. Existing
application content/progress untouched. Evidence/report/source hashes/screenshots
under production/qa/evidence/practice-login-return. No API restart, Unity rebuild,
ZIP, commit or push. Other pre-packaging findings remain separate work.

## WebGL handoff configuration — 2026-11-23

User authorized aligning WebGL handoff startup. Backend default GAME_WEB_ROOT is
now ../Builds/ReleaseWebGL relative to Backend, matching both env examples and
the players archive. Explicit development overrides remain supported; no fallback
to PracticeEntryWebGL. start-local.ps1 checks for index.html before database work,
then compares the served /game/ HTML hash with the selected source, rejecting an
older API serving another player. Uses -UseBasicParsing for Windows PowerShell.
README, other-machine instructions and architecture default updated accordingly;
source rebuild instructions use ProductionBuild.Batch plus PracticeWebGlBuild.Build.
Backend typecheck, PowerShell parsing, default/override/env agreement and missing
player preflight passed. Fresh Express on ephemeral loopback served all5 release
HTML/data/framework/loader/Wasm payloads with matching SHA256; live3100 HTML hash
also matches. Evidence: production/qa/evidence/webgl-handoff-config/http-result.json.
No API restart, migration, seed, player rebuild or ZIP created in this task.
Full setup on another physical machine and full native gameplay remain separate.

## Windows package source correction — 2026-11-23

User requested fixing Windows build selection only. scripts/package-players.ps1
now defaults to Builds/DirectCurriculum20261123/Windows while preserving the
archive destination Builds/ReleaseWindows. Optional -WindowsBuild selects an
explicit build relative to Builds; paths outside Builds are rejected. The manifest
records source/destination mappings. -ValidateOnly checks inputs and hashes without
creating a ZIP or manifest. Actual validation passed for206 files; packaged Windows
Assembly-CSharp hash matches DirectCurriculum, with no old ReleaseWindows files.
PowerShell parsing, path guards and git diff --check passed. No players promoted,
rebuilt or packaged; full native authenticated gameplay remains unverified for the
latest build. Other pre-packaging audit findings remain separate work.

## Direct curriculum entry — latest2026-11-23

User requested skipping the redundant two-card student Home. Applies to both
Unity and the matching CMS student landing so they do not funnel into each other.
Runtime Boot/LoginFlow now yield LoadTopics directly; header Home routes to
curriculum. New serialized UiShell.account, displayed only on navigation screens,
opens existing own-account UI at /cms/#student/settings. Path sidebar uses same
OpenAccount method. No auth/session/scoring/data contract or database changes.
Legacy Unity Home screen/prefab retained inactive. Header account authored into
Canvas prefab and scene with before backups, GUIDs retained. Legacy template
Home null reference handled; created historical header root retained inactive.

CMS student default/#student/home now redirects to /game/; #student/settings and
#student/history render focused settings/practice history, no old welcome/cards.
Pre-auth entry/register/recovery and Teacher/Admin CMS retained. Explicit logout
updates hash state so re-login does not accidentally return to stale Settings.
CMS bundle build and strict TypeScript pass; expanded CMS logout/relogin,
settings/history and Teacher/Admin retention suite passed09:47:45UTC. Evidence
production/qa/evidence/direct-curriculum/cms. Earlier authoring error archived.

Final Editor checks09:39:32UTC: existing51 callbacks/16 roots and new header
account visibility/callback/legacy Home inactive pass. Subsequent runtime change
only points account links to dedicated settings page; explicitly refreshed before
build. New outputs Builds/DirectCurriculum20261123 through verified D junction.
Windows succeeded0 errors/138870941 bytes; WebGL0 errors/66220668 bytes, final
09:51:20UTC. Build runner DirectCurriculumBuild, requests/running markers cleared.
Staging3101 navigation passed09:59:23UTC and replayLV1→LV2 passed09:59:44UTC.
Main /game/ now DirectCurriculum build; previous Playful live preserved intact at
Builds/BeforeDirectCurriculum20261123. Main CMS/dist rebuilt separately to remove
web landing; no API3100 restart/config/migration. Core and CMS HTTP payload hashes
match builds, API/Practice/CMS200. Live3100 actual WebGL bootstrap/UI login,
header/classes/history/account popup and1280×720 passed10:02:48UTC, images inspected.

Temporary staging API PID20604 at localhost3101 stopped after verified live pass;
used existing DB/config without seed/migration. Tests: verify-direct-curriculum.mjs for bootstrap,
UI login, header/classes/history/account; verify-direct-curriculum-play.mjs for
replayLV1→LV2 (private reserved QA fixture, no progress reset); CMS focused test
verify-direct-cms-entry.mjs. Report/source hashes/delivery in scoped evidence.
Windows executable Builds/DirectCurriculum20261123/Windows/GameGiaoDuc.exe; full
native authenticated gameplay not repeated. GDD/framework unchanged, no commit/
push/ZIP repack. User can Ctrl+F5 existing game URL; next step UI review, prior
independent/native/full-MVP gaps remain separate. Old Home never used by normal flow.

## Playful learning path UI — latest2026-11-23

User approved generated mockup and authorized implementation. Story017 Ready for
Review locally, Standard/Guided, lean sequential self-review. Authored compact
connected five-node groups (long paths scroll), icon sidebar, chapter banner,
completed check/stars, ready hint, centered locks, result card/next-order action
and lesson intro. JoyfulPathScreen/JoyfulLevelNode bind API state only; existing
Home/login/CMS/arcade preserved. No backend/schema/auth/scoring/unlock policy change.
Scene/prefab GUIDs and source preserved; before backups in scoped evidence.

Reference design/references/playful-learning-path-approved.png. New transparent
StudentPathCompanion sprite generated with built-in imagegen from approved owl;
asset copied into Assets/_Game/UI, prompt saved under design/references. Original
StudentOwl kept for Home/login. Guide docs/unity-hierarchy-authoring.md names
actual objects/prefabs and explicit authoring/check menus. Runtime does not rebuild
static layouts; dynamic nodes/connector templates inspectable in Prefab Mode.

Final actual Editor checks08:25:07UTC: existing51 callbacks/16 stable roots plus
five-node states/face layering/sidebar/Inspector position, real stars/next label,
12-node scroll and locked/unsupported card pass. Earlier colors/layering/capture
timing fixed and rechecked after explicit compile (old in-memory code was stale).
Build request claim race fixed to retry instead of permanently setting busy.
Final Windows138863549 bytes/WebGL66219115 bytes,0 build errors,08:44:41UTC.
Builds/PlayfulLearningPath20261123 through verified D junction. Native production
login visually inspected, startup log checked; full authenticated native gameplay
not repeated. New Windows QA window PID19956 left open. Editor PID23244 remains.

Production WebGL staging3101 passed08:49:14UTC, then only core ReleaseWebGL promoted.
Old live preserved at Builds/BeforePlayfulLearningPath20261123. Delivery hashes of
HTML/loader/framework/data/Wasm match stage/live/HTTP; CMS/Practice/API200. Live
localhost3100 actual canvas replayLV1(10/10,3stars,1775)→results→Học bài2→intro→LV2
session/start passed08:52:17UTC; 1280×1000 and1280×720, DPR1.25 images inspected.
First browser attempt hit CDP body-buffer read failure; fixed test response timing,
no production workaround or duplicate POST. Final transition-result passed;
failure artifacts are earlier diagnostics. Reserved QA progress retained, only QA
play history added and incomplete sessions abandoned. No real learner reset.

Evidence production/qa/evidence/playful-learning-path/report.md, preview.html,
checks/build/player/delivery/source-hashes. Live http://localhost:3100/game/ needs
Ctrl+F5 if an old payload is cached. API3100 not restarted/configured/migrated;
temporary staging API PID36500 stopped after verified live pass. No active request
or running markers. Multi-unit/empty-path visual cases, full native auth gameplay,
independent review and human aesthetic acceptance unclaimed. Source ZIP not repacked.
GDD/framework unchanged, no commit/push. Prior unrelated deployment/SMTP/MVP gaps
remain separate; next relevant step is user review of this actual UI.

## Admin curriculum samples — latest2026-11-23

User requested additional Admin curriculum sets to inspect LV1→LV2 UI. Published
new CURRICULUM topic “Toán cơ bản – Hành trình 5 bài”, one unit, five Classic
sets/levels and50 authored questions using existing Admin CMS REST APIs. No
schema/auth/scoring/progression or Unity layout changes. Source authoring data
design/content/curriculum-five-lessons.mjs; stable IDs/revisions in
production/qa/evidence/curriculum-five-levels/content-manifest.json. Topic ID
5b39f746-9b1b-4e92-a288-918f3612da73. Samples are not educator-approved grade content.

Addition-result passed: original content record hashes preserved; existing
GameSession36/UserLevelProgress14/PracticeRun2 counts+hashes identical across
content publication. Subsequent reserved QA student WebGL play creates separate
QA history/progress: actual canvas10/10 answers, LV1 finished3stars/1780, LV2
unlocked only, Continue→LV2 intro→Start creates correct LV2 session. Final
transition-result passed07:28UTC, screenshots01–08 inspected. Incomplete QA
sessions abandoned, completed QA LV1 retained; no real learner reset. Earlier
failure screenshots are test-harness diagnostics, not final status. Do not rerun
the initial-lock test against the now-completed QA learner without adapting it.

Evidence/report and preview.html in production/qa/evidence/curriculum-five-levels.
Current result-star indicators appear as yellow rounded squares despite correct
3/3 text; documented visual limitation, not fixed in this content-only task.
Windows and completeLV2–LV5 gameplay not repeated. No build needed: reopen
curriculum list on existing live game to fetch new API content. GDD/framework
untouched. Prior Story016 review and deployment/SMTP/other-machine gaps remain.

## Web reference → Unity student UI — latest2026-11-23

Original-web visual revision now Ready for Review locally: user rejected the
first translation and explicitly confirmed the CMS owl/tri thức/two-card web
screenshots. StudentWebFidelity retains authored references and uses web-sized
type, compact raised actions, badges/borders, two-column login, dot art, scrolling
and capped1280px density. Dedicated bundled StudentWebSans removes boldSpacing7;
headings no longer truncate or wrap arrows. Source font settings retained.
Wide background white; WebGL CSS-pixel density at125% display scaling. Native
configuration is separated from registration. No auth/scoring/data contract change.

Evidence production/qa/evidence/student-web-fidelity/report.md. Actual Editor16
roots/51 existing checks plus Home/scroll/mask/reset/edited-URI checks pass20:19UTC.
Invalid endpoint exception was fixed with deferred validation/current field lookup.
Final production Windows132413789 bytes and LearningPath WebGL64905034 bytes,
0 errors,20:33UTC. Visible Windows login inspected; native full authenticated
gameplay not repeated. Final STUDENT_WEB_FIDELITY_PASS at deviceScaleFactor1.25:
actual bootstrap/Home→curriculum/classes/history, logout→UI login, short-window
scroll/click. QA DB removed. Earlier test assumed wheel jumped to bottom; fixed
to click the observed CTA. Diagnostics retained, final player/result.json passed.

Outputs Builds/StudentWebFidelity20261123. Only core ReleaseWebGL promoted to
http://localhost:3100/game/; previous folder moved intact to
Builds/BeforeStudentWebFidelity20261123 on verified D junction. No deletion/API
restart/migration/seed on user DB. Delivery hashes and entry/loader/CMS/practice/
CSRF checks pass. Ctrl+F5 to discard old cached payloads. Current native executable
Builds/StudentWebFidelity20261123/Windows/GameGiaoDuc.exe (visible QA PID27408 when
launched). Old Windows folders are previous UI. Arcade builds retained unchanged.

Guide/spec/story updated. Helpers idle without explicit requests; StudentWebStyle
delegates final layout to Fidelity. Original GDD/framework unchanged, no source
ZIP repack. Human aesthetic acceptance/independent review/native full replay
remain unclaimed; existing SMTP/hosting/other-machine gaps separate.

The paragraphs below describe the first iteration, retained as historical context.

User authorized the current student web UI as reference. Story016 Ready for
Review locally, Standard/Guided with lean self-review. Teal/ink/mint/cream,
rounded buttons/cards and project owl applied to authored Unity screens/arcade
HUD. Existing Vietnamese TMP font retained; not pixel-identical to web fonts.
Native StudentHomeScreen is the16th scene binding; student login/bootstrap now
opens Home→Curriculum/My classes, with official history/logout/web account page.
Header Home hidden during active question/board/feedback. Set/minigame selection,
practice history and Settings remain web surfaces. No API/auth/scoring/schema change.

Runtime/Editor Roslyn, actual16-root/51 callback plus Home/arcade bindings pass.
Production Windows and three WebGL builds succeeded with0 errors. Windows visible
login inspected and startup log saved; authenticated native full gameplay not
replayed. WebGL authenticated bootstrap/Home navigation/history, logout→UI login
and post-login Home→curriculum passed on disposable QA DB; both arcade sample
Welcome→Quiz starts checked. Final STUDENT_STYLE_PLAYER_PASS, QA_DATABASE_REMOVED,
no page/selected managed exceptions. One extra Brawl assertion initially expected
Arena instead of the actual Quiz phase; corrected only the test expectation.

New builds: Builds/StudentUi20261123 through verified junction to D storage.
WebGL promoted to existing ReleaseWebGL/KnowledgeDefenseWebGL/MonsterBrawlWebGL;
former folders preserved at Builds/BeforeStudentUi20261123, no deletion. API
restarted without real DB migration/seed; initial health poll timed out then200.
All staged/live payload hashes and served entry/loader/API/CMS routes pass.
Open http://localhost:3100/game/ (Ctrl+F5); Windows new executable under
Builds/StudentUi20261123/Windows/GameGiaoDuc.exe. Earlier Windows folders are old.

Evidence production/qa/evidence/student-web-unity/report.md, player/result.json,
build-result/progress, promoted-build-hashes and source-hashes. Backups retained;
all explicit Editor queues idle (no request/running marker). Guide updated for16
roots and Apply Student Web Design; reapplying intentionally overwrites styling,
so ordinary artist edits should use Inspector. Legacy VerticalSlice retained.
Independent review/human acceptance/native full replay remain; source ZIP not
repacked. Existing SMTP/hosting/other-machine gaps separate. Framework/GDD untouched.

## Unity Hierarchy authoring — latest2026-11-23

User authorized conversion of current Unity visual work to scene/prefab authoring.
Story015 Ready for Review locally.15 LearningPath screen/modal roots serialized
in scene and reused; dynamic API rows cleared separately, Matching reuse reset.
Defense/Brawl fixed layouts and9 state/loading/error panels each authored into
new Arcade prefabs + scene instances. UiKit binds serialized legacy slots while
preserving RectTransforms; extra static decorations remain visible. Guide:
docs/unity-hierarchy-authoring.md. Original dirty LearningPath scene saved with
before backups; inactive historical layout root preserved. No existing GUID reset.
Runtime/Editor Unity Roslyn checks pass. Actual Editor Edit/Play checks:15 roots,
51 callback tests,265 Defense/390 Brawl UI nodes stable, Inspector layout preserved,
start/answer/continue bindings and extra decoration pass. Three screenshots and
hierarchy dumps in production/qa/evidence/hierarchy-authoring; final queue-result
PASS18:18UTC, no active conversion request. Earlier stale name-based TF check
adapted to serialized identity; final tests pass. MCP execute_code unsupported,
transport reloaded; user reopened Editor. Explicit Editor request runner completed
work without desktop automation. Runner idle without request; returns LearningPath.
No backend/auth/scoring/simulation or schema changes. VerticalSlice OnGUI is a
historical unused prototype outside the three release scenes and retained intact.
Native Windows/WebGL player rebuild/API integration playthrough not done here;
existing builds/ZIP are older snapshots. Independent review/formal closure remain.

## Simple curriculum authoring — latest2026-11-23

User approved simplified chapter-first flow and shared Teacher editor. Story014
Ready for Review: Admin defaults to Giáo trình, chapter Add lesson, implicit
append order, editor duplicate/collapsed explanation/saved status, preview and
explicit publish. Old tools grouped under Quản lý nâng cao. ADR0018 UX addendum.
Private preview adds source quizSetId; no schema/auth/scoring/Unity changes.
Legacy Level title preserved unless explicitly renamed; lost create-response
recovered from catalogue without duplicate Level. Questions persist before preview;
chapter context is not persisted cross-device until LevelDraft creation.
CMS/Backend checks pass, OpenAPI73 paths, backend19/19 and simple/advanced/Teacher
browser suites pass. Evidence production/qa/evidence/simple-curriculum/report.md.
API restarted, CMS/API200 and served bundle matches latest build. No real data
migration/seed or game build; original framework/GDD untouched. Review/closure
and prior SMTP/hosting/other-machine gaps remain separate. No source ZIP repack.

## Admin curriculum editor — latest 2026-11-22

User approved ADR0018. Implemented shared Admin CURRICULUM editor, explicit
legacy revision→independent draft import and same-screen Level attach/preview/
publish. Teacher class sharing unchanged. Set publish never repins other Levels;
immutable sessions/history/progress retained. No schema/Unity/auth/scoring edits.

Story013 Ready for Review, Standard/Guided, lean self-review. Backend/CMS typechecks,
CMS build and OpenAPI73-path coverage pass. Admin and Teacher browser suites pass;
full backend19/19 on a fresh isolated DB. Combined first attempt18/19 was a QA
fixture-order conflict (existing Admin before first-Admin test), not a product
failure; runner now puts backend tests first when combined. QA DBs removed.
Evidence: production/qa/evidence/admin-curriculum/report.md and source-hashes.json.
API restarted locally with ReleaseWebGL root; CMS/CSRF200, served bundle hash matches.
No migrations/seed/user-content changes on real DB. New source ZIP not generated.
Next: review Admin → Bộ câu hỏi giáo trình; formal Story013 closure remains separate.
Windows/WebGL players were not replayed for this CMS/API-only task. Existing
SMTP/Internet/other-machine gaps remain; framework and original GDD untouched.


## Architecture documentation alignment — latest 2026-11-22

User requested syncing docs/architecture/learning-path-data.md and architecture.md.
ERD now covers all29 Prisma models,186 scalar/enum fields and51 actual FK relations,
in4 domain diagrams. Validated against schema and generated DMMF: every field,
relation, nullable FK, PK/unique and cardinality matches; auth_sessions has no User
FK (sess.userId JSON only). Includes legacy LevelQuestion, class links, drafts,
practice and EmailToken. Retains partial-index/CHECK distinctions from migrations.

Architecture v0.3 describes implemented Production scope, current stack/modules,
official versus practice flows, error envelope, fixed scoring/Matching grace,
17Accepted ADRs and known deployment/SMTP/performance/other-machine gaps. Preserves
all40 old provisional TR IDs without fabricating a registry or claiming40/40 pass.
No new architecture decision, source/schema/migration/database change or approval.

Validation: 46 local document links resolve;4 ERDs and1 topology diagram parsed
and rendered with Mermaid11 in isolated browser; git diff whitespace check clean.
No game build/test rerun for documentation-only work. Existing source ZIP/manifest
remain unchanged snapshots and do not include these later documentation updates;
repackage when handing over the new docs. Framework/GDD left untouched.

## Student flow + email recovery — latest 2026-11-22

User authorized student class→set→game→result→review/resume then recovery/UI.
ADR0017 APPROVED for automatic VERIFIED EMAIL, after user rejected manual Admin
verification. User has NO SMTP; explicitly selected configuration-first handoff.
Do not add manual Admin reset, send real mail without configuration, or claim SMTP.

Implemented web practice run URLs, GET-based quiz resume, read-only wrong-answer
review including partial Matching, history result/resume links, consistent teal
shell/back navigation, Student own Settings. Arcade battle state not persisted.
Added optional registration email, verify24h/reset15m single-use256-bit hashed
tokens, current-password email changes, Student/Teacher profile/password, token
revocation on password/role/status, CSRF/Origin and all-session revocation.

Migration202611220007 rehearsed against all29 old tables and applied locally;
28 old app tables identical, new User columns null. Backup private:
Backend/.runtime/backups/mvp-acceptance-1795337071414.json.gz.
Nodemailer10.6.1/types8.0.2 added intentionally, no other version upgrade.
Audit4high findings in existing Prisma CLI chain; separate dependency review
before Internet release, no force update. SMTP templates in Backend/.env.example
and deployment/https/api.env.example; instructions docs/account-recovery.md.

Observed: backend19/19, five fresh concurrency repeats, student flow browser,
email capture browser/mobile and all-five-game regression pass. OpenAPI72 paths,
Backend/CMS builds pass. Source hashes and reports under qa/evidence/student-flow
and account-recovery. One initial password race assertion not reproduced after
diagnostics/full suite/stress; retain report note. QA mail capture private and
removed by helper; no capture endpoint in app. Formal stories011/012 Ready for
Review; real SMTP remains NOT VERIFIED. Engine/source/assets unchanged this slice.
API3100 restarted with final current code PID21356, ReleaseWebGL root. Local smoke
passed health/CMS/practice/game200, anonymous account401 and reset without CSRF403.
New source delivery: GameGiaoDuc-source-20261122-student-flow-email.zip, reuse
unchanged player ZIP. No Git commit/push; original GDD/CCGS framework unchanged.

## Previous production checkpoint

ADR0015 and ADR0016 APPROVED. Practice history implemented and additive migration
202611220006 applied locally after full-copy rehearsal; all old rows preserved.
Original backup remains private in Backend/.runtime/backups. See
production/qa/evidence/practice-history/report.md and JSON evidence.

18 backend tests pass, Backend/CMS typechecks/build pass, OpenAPI68 paths valid.
Fresh isolated install passes on THIS machine only. Entry/account/network retry
QA passes. Same student Windows then WebGL: all three official modes, six results,
100%/3stars and API/history/progress cross-check PASS (platforms/result.json).
Five-mode practice browser PASS, student and teacher histories agree47/47, official
progress unchanged. Teacher filter and student history screenshots visually checked.
Both Unity batches finished successfully: Development Windows/main WebGL and
Release KD/MB; separate Release main WebGL/Windows. No engine/dependency upgrades.
Real canvas Release WebGL three-mode login/class/join/results/relogin PASS; see
practice-history/release-webgl/webgl-result.json and verify-release-webgl.mjs.log.

API3100 restarted PID13232 with GAME_WEB_ROOT=../Builds/ReleaseWebGL; health/CMS/
practice/game200, anonymous account401. PostgreSQL55432 remains running.
No Internet deployment exists: user has NO server/domain. deployment/https contains
accepted Linux/Caddy/systemd/private env/backup templates and explicit first-Admin
bootstrap. Application proxy/cookie/CSRF tests pass, actual Linux/public TLS pending.

Source and player ZIP packagers are in scripts/. Player ZIP prepared; final source
ZIP generated with the completed report and SHA256 manifest. Includes untracked source, excludes private data/caches.
No Git commit/push. Physical other-machine verification still needs a teammate.
Builds junction checked -> D:/GameTTS/GameGiaoDuc/Builds. No incidental Unity settings
diff remains; preserve any user edits. Original GDD and CCGS framework unchanged.

## Historical checkpoints (later decisions above take precedence)

## Teacher CMS redesign — 2026-11-18

TeacherWorkspace early return in CMS/src.tsx gives teachers a purple sidebar:
Create, My Sets, History, Settings; secondary class management link preserved.
MySetsPanel has createRequest focus/reset and card covers; original authoring
and sharing APIs reused. History uses existing official reports and lists each
authored set. ADR0012 practice remains temporary; no practice reports invented.
User explicitly approved ADR0014; Settings now supports own profile/name and
password change. Backend account router checks current password, CSRF, input
bounds, rate limit, CAS under User lock and revokes all sessions. Login serializes
session creation with password rotation. 14 existing backend tests + new account
security test pass on isolated QA DB; UI rotation and second-session revocation
also pass. Backend3100 restarted and responds to new account route (401 anon).
CMS build/tsc and expanded isolated browser QA passed; live3100 bundle matches.
Evidence: production/qa/evidence/entry-access/teacher-redesign-report.md.

## Trang chính học sinh — 2026-11-18

Đã đổi đích sau đăng nhập STUDENT từ tự chuyển practice thành
/cms/#student/home. StudentHome có Giáo trình → /game/ và Lớp của tôi →
/practice/. Practice có đường quay về trang chính. next từ đăng nhập cũ
không tự bỏ qua trang chính. CMS build/TypeScript đạt; browser QA đạt
ENTRY_ACCESS_PASS cho đăng nhập, reload, vào lớp, quay về, logout và mobile.
Giáo viên/Admin vẫn giữ CMS. Bằng chứng ở qa/evidence/entry-access/report.md
và student-home*.png. Không build hay chơi lại Unity trong đợt này.

## Tích hợp giao diện đăng nhập bản mẫu — 2026-11-18

CMS dùng EntryAccess mới từ thiết kế entry-login, có trang /cms/#home,
đăng nhập và đăng ký thật cho học sinh/giáo viên, lối vào Admin riêng.
Học sinh đăng nhập xong mở Chơi tự chọn; practice yêu cầu đăng nhập chuyển
sang cổng chung và giữ query bộ/lớp. Giáo viên/Admin dùng quyền tài khoản
thực tế để mở CMS. Không thay auth API/cookie/schema. CMS build và tsc đạt.
Browser QA trên DB riêng đạt ENTRY_ACCESS_PASS, có đăng ký hai vai trò,
đăng nhập ba vai trò, sai mật khẩu, đăng xuất, mobile không tràn ngang.
Bằng chứng: production/qa/evidence/entry-access/report.md.
Localhost:3100 đã phục vụ tài nguyên mới. Giao diện đăng nhập bên trong
Unity /game/, Editor và Windows chưa thay trong đợt cổng web này.

## Nút trở về bộ câu hỏi — 2026-11-18

Đã thêm nút Trở về bộ câu hỏi vào màn kết quả Monster Brawl và Knowledge
Defense cho lượt Chơi tự chọn. PracticeRunClient tạo URL giữ classroomId
và quizSetId; WebGL dùng PracticeNavigation.jslib để điều hướng cùng tab.
Các kết quả Classic/TF/Matching cũng dùng nhãn Trở về bộ câu hỏi.
Hai build WebGL thành công, mỗi build 0 lỗi, 353 cảnh báo. Browser QA đạt:
chơi hết cả hai trò, bấm nút ở màn kết quả và về đúng classroomId/quizSetId
trong cùng tab, giữ phiên. Classic/TF/Matching cũng đạt; lịch sử và tiến độ
chính thức không đổi. Database QA riêng đã được dọn sau kiểm thử.
Bằng chứng: production/qa/evidence/practice-return/report.md.
Chưa build/kiểm thử Windows cho thay đổi này.

## Sửa đường mở bộ từ Unity — 2026-11-18

User báo TestLopHoc mở màn lộ trình rỗng. Đã đọc DB cục bộ: hai bộ cùng tên
TestLopHoc (bản riêng), mỗi bộ PUBLISHED với 3 câu và 0 Level. Đã thêm
practiceUrl cho topic của lớp không có bài xuất bản, Unity mở URL đó để
chọn bộ/minigame. Trang luyện tập nhận classroomId và topicId. CMS giáo
viên hiển thị tên và số câu của các bộ đã chia sẻ thay giao diện gắn chủ đề.
Đã chuyển template LearningPathQA về Assets/WebGLTemplates cùng meta gốc.
Build mới ở Builds/PracticeEntryWebGL thành công, 0 lỗi. Backend/CMS build
đạt và 14 backend tests đạt. Browser QA --unity-entry đã bấm từ lớp trong
Unity tới đúng trang chọn bộ/minigame và giữ phiên học sinh. API 3100 đã
làm mới, /game/ phục vụ bản mới. [Bằng chứng](../qa/evidence/practice-entry/report.md).
Chưa build lại Windows cho thay đổi điều hướng này.

## Bộ câu hỏi của tôi — 2026-11-18

Luồng My Sets mới đã có trong CMS. Giáo viên mặc định mở danh sách bộ,
tạo bộ theo tên, thêm/sửa các loại câu trong một màn hình rồi chọn lớp
và Lưu và chia sẻ. Bộ mới có topic riêng được tạo tự động bằng schema
hiện có. Bộ cũ dùng chung chủ đề/lộ trình có nút tạo bản riêng.
[ADR-0013](../../docs/architecture/adr-0013-my-sets-authoring.md).
Backend/CMS build thành công, 14/14 backend tests và browser QA đạt.
[Bằng chứng](../qa/evidence/my-sets/report.md). Database QA đã dọn.

## Lặp câu hỏi luyện tập — 2026-11-18

Người dùng chốt Monster Brawl, Knowledge Defense và trò mới về sau cho
phép lặp ngẫu nhiên khi thiếu câu. Hai mode hiện tại chỉ cần một câu
trắc nghiệm, máy chủ dùng vòng xáo trộn để điền đủ 3/9 lượt hỏi.
API, danh mục và ADR-0012 đã cập nhật. Kiểm thử thuần 2/2 và tích hợp
lớp 1/1 đạt. [Bằng chứng](../qa/evidence/practice-question-repeat/report.md).

## Học sinh chọn bộ câu hỏi và minigame

Người dùng xác nhận luồng giáo viên soạn bộ câu hỏi và học sinh chọn bộ,
sau đó tự chọn minigame. [ADR-0012](../../docs/architecture/adr-0012-student-choice-practice-proposed.md)
đã chốt phạm vi chỉ luyện tập. Trang [Chơi tự chọn](http://localhost:3100/practice/)
đã chạy. Chromium hoàn thành cả năm trò với cùng một bộ do giáo viên xuất
bản và kiểm tra chơi lại trong Classic, Knowledge Defense và Monster Brawl.
Backend và CMS build thành công, OpenAPI khớp 56 đường dẫn, kiểm thử lớp
học 1/1. Cả hai Unity WebGL build 0 lỗi. Lịch sử, điểm/sao và báo cáo lớp
giữ tách riêng. [Bằng chứng](../qa/evidence/student-practice/report.md).

## Monster Brawl WebGL — Vườn tinh thể

Bản thử chơi đơn ở [localhost:3122](http://localhost:3122/) lấy cảm hứng
từ vòng chơi Monster Brawl của Blooket. Unity build Release thành công.
Chromium đã xác nhận điều khiển bằng phím và chuột, hai mốc câu hỏi XP,
chọn nâng cấp Tia mạnh, thắng, thua và chơi lại. [Đặc tả](../../design/quick-specs/monster-brawl-prototype.md)
và [báo cáo](../qa/evidence/monster-brawl-prototype/report.md).
Phạm vi sau MVP với câu hỏi mẫu riêng về chu vi và diện tích.

## Knowledge Defense WebGL — 2026-11-17

Bản thử chơi đơn có một bản đồ, hai loại tháp và chín câu hỏi mẫu về phân số
trước ba đợt quái. Unity 6000.3.12f1 build thành công. Chromium xác nhận lượt
thắng 9/9 câu đúng, 3/3 đợt và 5/5 máu. Nút chơi lại, phản hồi sai và màn thua
cũng đã qua kiểm thử. Chơi cục bộ tại [localhost:3121](http://localhost:3121/).
Xem [đặc tả](../../design/quick-specs/knowledge-defense-prototype.md) và
[bằng chứng](../qa/evidence/knowledge-defense-prototype/report.md).
Phạm vi sau MVP. Màn thử dùng dữ liệu riêng trong bộ nhớ trình duyệt.

## Nghiệm thu cục bộ sau ADR-0010 và ADR-0011 — 2026-11-16

PASS. CMS hiện hành tạo và xuất bản ba bài, xem trước và gắn chủ đề vào lớp.
Windows và WebGL hoàn thành Classic, True/False và Matching theo thứ tự, mỗi
bài 3 sao. Sau khi đăng nhập lại, lớp và tiến độ vẫn được lưu. CMS giáo viên
hiển thị 2 học sinh và 6 lượt hoàn thành, khớp lịch sử và tiến độ qua API.
[Báo cáo và bằng chứng](../qa/evidence/classroom-mvp-local/report.md).
Story008 Done cục bộ. Kiểm thử AC3 trên máy khác tạm hoãn và chưa xác minh.

## ADR-0010 đã hoàn tất CMS cục bộ

Người dùng đã duyệt ADR-0010. CMS hỗ trợ đổi tên chủ đề/chương qua lưu nháp
và xuất bản, cùng sắp xếp hai chương hoặc hai bài nháp liền kề.
Chromium QA đã kiểm tra dữ liệu nháp riêng tư, tên sau xuất bản, đổi thứ tự,
khóa vị trí đã xuất bản và xung đột phiên bản. Hồi quy backend đạt 12/12.
Prisma migration 202611160005_cms_path_drafts đã áp dụng trên gameduc sau
khi sao lưu. 24 bảng cũ khớp trước/sau, gồm 33 lượt chơi, 238 bài nộp và
12 bản ghi tiến độ. API 3100 phục vụ CMS mới và đã qua smoke với giáo viên.
Story009 hoàn tất trong phạm vi CMS cục bộ. Kiểm thử trên máy thành viên
khác AC3 tiếp tục chờ kết quả thực tế. Bằng chứng:
production/qa/evidence/cms-path-drafts.

## Công việc GDD còn lại

OpenAPI đã đồng bộ ADR-0011, kiểm tra khớp 46 đường dẫn. Story009 AC3/AC4
đã triển khai và qua browser QA trên database riêng: tạo câu hỏi từ Quiz Set,
chặn cập nhật nháp khi hash cũ, giữ revision đang phát hành, xem trước 3 mode
và không gọi API tạo/nộp lượt chơi. Bằng chứng ở
production/qa/evidence/cms-authoring/result.json.
AC1/AC2 cần duyệt thay đổi dữ liệu ADR-0010 (TopicDraft, UnitDraft).
Story008 AC3 cần chạy trên máy khác. Hướng dẫn ở
docs/verify-on-another-machine.md, kết quả máy thứ hai chưa có.

## Đường dẫn WebGL ADR-0011 đã chuyển

Backend cổng 3100 phục vụ /game/ từ Builds/ADR0011WebGL. Đã kiểm tra trong Chromium
rằng WASM mới tải được, Unity khởi động tới màn hình đăng nhập có nút đăng ký và
CMS hiển thị biểu mẫu tạo tài khoản. Báo cáo tại
production/qa/evidence/adr-0011/platforms/live-web-route.json.

## ADR-0011 đã áp dụng trên PostgreSQL cục bộ

Ngày 15/11/2026 đã sao lưu database gameduc, áp dụng Prisma migration
`202611150004_registration_and_classrooms` và khởi động lại API cổng 3100.
8 UUID khớp danh sách đã chốt. Toàn bộ dữ liệu trên các cột cũ của 21 bảng
khớp, gồm 32 lượt chơi, 228 bài nộp và 11 bản ghi tiến độ.
API đã kiểm tra đăng nhập, hai chủ đề Giáo trình, danh sách lớp, chặn chủ
đề chưa gắn lớp, lịch sử và đăng xuất. Bằng chứng ở
production/qa/evidence/adr-0011/migration-applied-local.json.
Build ADR-0011 đã QA nằm tại Builds/ADR0011Windows và Builds/ADR0011WebGL.

## ADR-0011 đã nối CMS và Unity

CMS đã có đăng ký thật và quản lý lớp. Unity có lối đăng ký học sinh, Giáo
trình, Lớp của tôi, nhập mã và chơi bài theo phạm vi lớp. Hai build QA nằm
tại Builds/ADR0011Windows và Builds/ADR0011WebGL.

Đã chạy luồng Classic trên PostgreSQL QA tách riêng cổng 3101, tạo lớp trong
CMS, hoàn thành trên Windows (1840 điểm), WebGL (1820 điểm), mỗi lượt 10/10
và 3 sao. Cả hai thấy lại lớp sau đăng nhập. CMS hạch toán đúng hai thành
viên và hai lượt hoàn thành, API lịch sử và tiến độ khớp cho từng tài khoản.
Xem production/qa/evidence/adr-0011/platforms/report.md. Máy chủ và database
QA đã được dọn. PostgreSQL đang dùng chưa áp dụng migration ADR-0011.

## Backend ADR-0011 đã tích hợp và kiểm thử

Schema và migration chính thức `202611150004_registration_and_classrooms`
đã được tích hợp. Backend có đăng ký STUDENT/TEACHER, mã lớp và thành viên,
phân phối bài theo lớp, bảo vệ đường dẫn trực tiếp và ghi ngữ cảnh lớp khi
mở lượt chơi. Chủ lớp/Admin xem sĩ số và thống kê tổng hợp. Hợp đồng API nằm
tại docs/architecture/adr-0011-api.md.

Prisma deploy đã qua kiểm thử trên database mới và bản sao của dữ liệu hiện
tại. Bản sao khớp cả 21 bảng cũ theo mọi cột cũ, và 2/6 chủ đề được phân loại.
Bộ kiểm thử backend đạt 12/12 trên database tạm. Kiểm tra chênh lệch schema
chỉ báo khác biệt ON UPDATE đã có của QuestionDraft và LevelDraft.
Database đang dùng chưa chạy migration mới. Bước tiếp theo là nối CMS/Unity
và kiểm tra luồng trên Windows/WebGL.

## ADR-0011 đã thử migration trên bản sao

Đối chiếu lại PostgreSQL khớp 8 UUID đã chốt. Dùng truy vấn chỉ đọc để lấy
snapshot nhất quán rồi khôi phục vào database tạm riêng. SQL tại
Backend/prisma/rehearsals/adr-0011.sql đã chạy thành công trên bản sao.
Cả 21 bảng cũ khớp toàn bộ dữ liệu trên các cột có sẵn. Hai chủ đề được
phân loại Giáo trình và sáu chủ đề vào nội dung lớp. Cả 32 lượt chơi cũ có
classroomId trống. Bản sao tạm đã được dọn. Xem
production/qa/evidence/adr-0011/migration-rehearsal.json.
SQL hiện nằm ngoài đường dẫn Prisma tự áp dụng. Còn tích hợp migration và
Prisma schema với backend ADR-0011 trước khi chuyển database thật.

## ADR-0011 đã duyệt

Người dùng duyệt ADR-0011 và yêu cầu chốt phân loại. Ngày 15/11/2026 đã đối
chiếu PostgreSQL cục bộ với backup 03/11 và chốt bảng theo UUID tại
docs/architecture/adr-0011-legacy-topic-mapping.md. Hai chủ đề seed vào Giáo
trình. Sáu chủ đề QA/nghiệm thu vào nội dung lớp, giữ trạng thái nháp hoặc
đã xuất bản và chưa gắn lớp. Chủ đề MVP acceptance tăng từ 6 lên 9 lượt chơi
và từ 3 lên 6 bản ghi tiến độ. Kiểm tra lại UUID và thử migration trên bản sao
trước khi chuyển dữ liệu.
Backend, schema và migration tính năng mới chưa được triển khai ở bước này.

## Bản mẫu mở rộng đăng ký và lớp học

Preview cục bộ tại http://localhost:3120/. Học sinh và giáo viên có thể thử
biểu mẫu đăng ký, đăng nhập mẫu và vào khu vực theo vai trò. Giáo viên tạo lớp,
chọn chủ đề và nhận mã. Học sinh xem Giáo trình hoặc nhập mã một lần trong
Lớp của tôi. Mã có sẵn TOAN7HOC24. Lớp và danh sách thành viên mẫu lưu trong
cùng trình duyệt. Không có tài khoản thật hoặc mật khẩu lưu lại.

## Latest product decisions: self-registration and classes2026-11-03

User confirms Teacher self-registers and uses CMS immediately (no Admin review).
Two content sources: Admin-authored curriculum and Teacher-authored lessons via
class code. Explicit async answer: join ONCE, persist membership and show “Lớp
của tôi” on subsequent logins. Do not ask these settled product questions again.
ADR0011 at docs/architecture/adr-0011-registration-and-classrooms-proposed.md
records decisions and a reviewable technical proposal: roles allowlist, same
cookie/CSRF/TTL, classroom/enrollment/topic links, explicit distribution kind,
server access checks everywhere, migration mapping and historical preservation.
Details such as whole-topic sharing, shared progress, code rotation/removal,
class-session attribution and old-data mapping remain proposals to approve.
No registration/backend/schema/class implementation or prototype changes yet in
this task. Existing published topics are globally listed; merely hiding UI is
insufficient. Next: review ADR/UX, then authorized stories; no ADR0010 reopening.

## Latest task: entry/login design prototype2026-11-03

User requested prototype landing/login before applying a Blooket-inspired visual
direction. Complete standalone files design/prototypes/entry-login/index.html,
style.css,app.js andREADME. Original teal/mint/yellow owl/book artwork, proposed
“tri thức” wordmark, Student/Teacher CTAs, separate Admin entry, role-specific
login, password toggle/account-help/local-only submit dialog. No actual auth.
Preview http://localhost:3120/ via Backend/scripts/serve-ui-prototype.mjs
(localhost only; PID in .runtime/ui-prototype.pid). Can open index.html directly.
CMS/API/Unity source/binaries unchanged in this task. Source remains inside game
root; no external GDD/framework edits. CUA browser QA routes/forms/dialogs PASS,
responsive320/390/768/1440 no overflow, screenshots and report in
production/qa/evidence/entry-login-prototype. JavaScript syntax checks PASS.
Prototype ready for design feedback; no approval to apply this design inferred.
Story010 actual role-entry feature below remains complete; ADRs and backlog intact.

## Current task2026-11-03: Story010 role entry

User requests clear Student/Teacher/Admin flows before more features. Implemented
CMS three-role entry, issued-account guidance, actual-role workspace defaults,
friendly Student redirect, accurate report label (completed learners, not enrollment).
Root / redirects /cms/; no API/auth/scoring/schema changes. Unity Auth prefab has
Teacher/Admin portal links, empty username and desktop advanced endpoint control.
CMS role browser QA PASS, backend11groups PASS, Unity refreshed PlayMode51checks
PASS. Windows build build-2617cac0b5 succeeded218.19s; native layout inspected,
Classic10/10score1840 persisted, cookie login/auth/expiry/relogin/logout PASS.
WebGL build-8c71654f37 succeeded511.29s to Builds/WebGL through D junction;
actual canvas Teacher/Admin CMS popups and Student login/auth topics PASS,
pageerrors0, layout inspected with desktop controls hidden. Story010 now Done
for scoped technical verification; no new human usability sign-off invented.
Both build summaries include nonfatal error/warning counts, with MCP disposed-
stream errors captured, not a zero-error build claim. Old WebGL preserved in
Builds/BeforeRoleEntryWebGL. C free2.8GB; no cleanup authorization. Evidence
production/qa/evidence/role-entry; source backup production/recovery/before-role-entry.
No registration/classrooms/teacher-individual-tracking added.
ADR0010/Story009 deferred, Story008 local acceptance exception persists. Latest
historical checkpoint below predates this current task.

Updated: 2026-10-29 Asia/Saigon. Work in progress; do not mark Done yet.

- Authorized: GDD v2 Learning Path UI + one complete Classic level first.
- Source: C:/GameTTS/GDD/GDD_QuizLearningPath_v2_0.md, preserved.
  SHA256 223FF43DC17A5B48CDEC6707B55E839DAA79FE7B0AF05036A7DD34D7F2059642.
- External CCGS framework read-only. All authored work inside GameGiaoDuc.
- Decisions: ADR-0002 cookie server session BOTH Windows/WebGL, no Bearer;
  ADR-0003 scoring unchanged; ADR-0005 accepted additive hierarchy/revisions.
  GDD Windows Bearer proposal explicitly NOT approved in gdd-v2-conflicts.md.
- Backend migration 202610280002 applied. Baseline verified old 3 sessions and
  9 submissions unchanged immediately after migration. Baseline in QA evidence.
- New seed: Khám phá phân số / Làm quen với phân số / Nhận biết phân số,
  10 unique questions, 15s, Classic. Legacy 3-question content retained.
- TS build and four real PostgreSQL/scoring test groups PASS, including new
  revision publication immutability check. Tests cover 5/10 vs 6/10, cross-Unit
  unlock, replay preservation, duplicate submit/finish, expiry, draft visibility.
- Windows build succeeded with zero errors before latest UI polish. Actual
  UnityWebRequest cookie login/authenticated/expiry/relogin/logout PASS.
  windows-visible result bc59665b-9372-4430-ae4c-ed6c5a757ca2: 298 points,
  2/10 correct, 10 persisted submissions, verified against PostgreSQL.
- Evidence: production/qa/evidence/learning-path-v2/windows-visible/ and
  windows-visible.log. windows/ images are BLACK from hidden launch, not UI proof.
- Windows visible screenshots inspected: Vietnamese path/question render.
  Latest unverified changes: single-sprite import fixes sliced corners; lock
  icons; longer node title area; development-only 12-node/long-question QA.
- Scene: Assets/_Game/Scenes/LearningPath.unity. Build editor helper queues build
  in delayCall to avoid MCP timeout retry creating repeated builds. New guard
  checks errors and actual output, because old WebGL report misleadingly said
  Succeeded errors=2 while no output existed (module not loaded in running Editor).
- WebGL module installed successfully. Restart Editor safely after compilation
  through GameGiaoDuc/Learning Path/Restart Editor Safely (refuses dirty scenes).
  Then Prepare Scene and build WebGL, inspect actual output and browser runtime.
- Active API localhost:3100, PostgreSQL localhost:55432; verify availability.
  Secrets Backend/.runtime/config.json gitignored, never print or copy to docs.
- QA helper Backend/scripts/player-auth-expiry.ts watches specified player log
  for LP_AUTH_READY_FOR_EXPIRY then expires ONLY demo sessions via PostgreSQL.
  --now for browser phase, no bypass endpoint. Player smoke waits 20s Windows,
  QA browser form waits 90s, then asserts expiry/relogin/logout in LP_AUTH_PROOF.
- New docs: docs/architecture/openapi-learning-path.yaml (YAML parsed, 16 routes),
  learning-path-data.md ERD/contract, ADR-0005, conflicts. AGENTS and README updated.
- Remaining: finish compilation/restart, Prepare Scene, rebuild both platforms,
  inspect layout QA (--path-layout-qa plus --path-evidence), test WebGL actual
  cookie flow and same account history, write final QA report/story status.
- Full CMS, TF/Matching, educator review and production deployment deferred.
- project.yaml/stage.txt remain Systems Design standard/guided; no Git repo.

## Continuation 2026-10-29, late morning
- Latest real PostgreSQL tests: 4/4 pass including unsupported-mode DISABLED/409.
- Prior batch WebGL log stopped at asset import; no verified WebGL output.
- User reopened Editor (new PID 22588); MCP sees GameGiaoDuc on port6401 but
  requests fail (disposed transport/connection failure). No new build was started.
- Asked user to SAVE and CLOSE Editor, keep it closed for official batch build.
- Prepared Backend/scripts/build-learning-path.ps1, refuses an open Editor,
  logs batch progress, checks exit/output/build marker. Run from Backend:
  pwsh -File scripts/build-learning-path.ps1 -Target WebGL
  then Windows; inspect actual WebGL browser and latest Windows layout fixtures.
- Do not claim WebGL pass or story Done. Cookie auth/scoring unchanged.

## Current handoff decision — 2026-10-29
User selected temporary Windows handoff. WebGL work deferred; do not run further
builds until resumed. Deliver Builds/LearningPathWindows/GameGiaoDuc.exe together
with its entire folder. The verified executable predates latest source UI polish;
rebuild/layout QA remain outstanding. Story is NOT Done. Windows cookie auth and
10-question result persistence verified in windows-visible/ evidence. Backend
four groups pass. WebGL module installed, but no verified WebGL build/browser pass.

## Resumed full validation — 2026-10-29
User explicitly selected completing BOTH Windows and WebGL. Prior temporary
handoff deferral is revoked for this task. MCP accepted Windows build job
build-5fa72c0bf1; status requests can time out during build/domain reload, so
inspect actual output/log before retrying. API/PostgreSQL restarted; migrations
up to date and idempotent seed passed. Remaining: verify rebuilt Windows layout,
real cookie smoke, WebGL build/browser smoke, then update QA/story status.

## Active validation checkpoint
Windows new build and runtime verified: windows-final/windows-auth.json all true;
DB result b1c9d0a6-5d7e-4ef9-b8b4-cc4250674f58, 10 submissions, 298 points.
Layout fixture latest inspected at 1366x768, long path bottom + long question;
VietnameseMissing=0. Player closed after successful validation.
WebGL job build-bdcfbc07ba accepted; still processing target imports/assemblies.
Do not start another build or close Editor while this job is active. Inspect
Editor.log and actual Builds/WebGL output; MCP status may time out on domain reload.
Next: WebGL browser QA form, real cookie expiry/relogin/logout, DB result check;
then final report and story acceptance. User explicitly resumed both platforms.

## Current final state — 2026-10-29
Both platforms built and runtime cookie smoke PASSED on latest source. WebGL
build-bdcfbc07ba output exists and browser ran 10 questions + saved result/history.
webgl-auth.json and windows-final/windows-auth.json all flags true. DB verification
passed and both results share user/history. No Bearer or scoring change.
Windows layout fixture latest inspected (12 nodes, long text, no missing VN glyphs).
Story ready for review; remaining manual error-injection/accessibility/educator
and production QA listed in report.md. Do not confuse earlier failed/deferred
attempts with this final successful runtime verification. Normal browser /game/;
qa.html development harness separate. API3100 and PostgreSQL55432 running.

## Active task — 2026-10-30
Convert all Learning Path UI screens into editable prefabs. Backed up old view
and scene under production/recovery/ui-prefab-migration. Runtime view rewritten
for LearningUiCatalog + UiScreen/UiShell serialized bindings. Editor-only legacy
layout source + UiPrefabMigration build initial assets once, refuse overwrite.
Compilation/reload in progress. NEXT: check errors, run Convert Existing Screens
To Prefabs menu on saved LearningPath scene; run Play Mode prefab runtime checks,
real flow and inspect scene/prefabs. Do not claim conversion completed until
assets exist and validated. Backend/auth/scoring unchanged; old builds predate UI.

## Completed UI prefab conversion — 2026-10-30
16 real editable prefab assets + LearningUiCatalog now in Assets/_Game/Prefabs/UI/Screens.
LearningPath scene linked, same GUID; Edit Mode Canvas/Auth preview visible.
Runtime LearningPathView binds data/events, instantiates prefabs, no static layout
reconstruction. Dynamic data rows use templates/layout groups. Editor-only legacy
layout source retained for one-time conversion; refuses overwrite; Prepare safe.
Play Mode all-screen checks passed. Separate Windows player Builds/UiPrefabWindows
ran full API smoke and cookie expiry/logout; DB result verified. QA report:
production/qa/evidence/ui-prefabs/report.md. Latest WebGL was NOT rebuilt for this UI
change; previous Windows/WebGL builds retained. Editing guide docs/ui-prefab-editing.md.
Scene/source before-state backup production/recovery/ui-prefab-migration/.

## Slice acceptance hardening — user authorized 2026-10-30
Order: fix label -> interaction/network recovery tests -> rebuild/test WebGL ->
accept slice -> minimal CMS. CMS must wait for evidence gates. Motion label now
reads saved preference at Initialize. Extended UiPrefabChecks passed 27 actual
button/label/layout checks in Play Mode; interaction-check.txt. These are UI
callbacks, NOT real transport fault-injection proof. WebGL rebuild being started.
Remaining: real dropped response/500/timeout recovery including no duplicate
submission/finish, WebGL runtime latest UI, review/closure, then CMS minimal.
No auth/scoring/schema changes in this hardening phase.

## Slice hardening verified — 2026-10-30
27 interaction checks PASS, TS PASS, 5/5 backend test groups PASS. WebGL latest
built job build-49be03eba7; actual Chromium UI recovery test PASS after harness
wait-for-login correction. Result683e1ef6-e0ec-451f-b98e-090b8ac20eb9, 12 HTTP
submission attempts but 10 stored rows, one finish request, no page errors.
Technical acceptance report production/qa/evidence/slice-acceptance/report.md.
No independent/human release approval claimed. CMS blocked only on required
specific schema approval: docs/architecture/adr-0006-cms-drafts-proposed.md plus
proposals/cms-draft-schema.sql. No schema/migration/CMS implementation applied.
User authorized sequence; next action after approval is CMS minimum Teacher
content chain. Auth/scoring/snapshots unchanged. Do not use old Windows player
as proof of latest motion label; WebGL/source and Editor have the fix.

## CMS implementation authorized — 2026-10-30
User accepted ADR-0006 and CMS. Status updated Accepted in ADR (filename retained).
Applied additive202610300003_cms_drafts after verified private transactional JSON
backup of19 public tables. Compared GameSession/SessionItem/Submission/progress/
bests unchanged after migration. Backup lives Backend/.runtime/backups (private).
Schema has QuestionDraft + LevelDraft, no other data contract changes. React19.3.1,
ReactDOM19.3.1/esbuild0.28.2 pinned from npm official metadata. API/UI/tests pending,
Story004 In Progress. Do not claim CMS complete; next implement role/owner/draft/
publish API, React workflow, regression and browser/Unity dynamic-content proof.

## Current handoff — minimum CMS implemented 2026-10-30
ADR-0006 approved, migration applied. API3100/PG55432 running; React CMS at
http://localhost:3100/cms/. Teacher credentials private Backend/.runtime/config.json.
Story004 Ready for Review. Six backend groups pass; CMS strict TS/build pass.
Actual CMS UI published10 MCQs and full chain; same WebGL loaded without rebuild
and completed10/10,1838points; session d75c4f67-33cf-4905-bbf4-4b96c85a6b8d.
Report production/qa/evidence/minimum-cms/report.md; browser.json latest pass.
Source hashes in source-sha256.json. Early failure files retained, superseded.
Teacher QA content retained labeledCMS QA; do not delete user data.
Auth/scoring/history contracts unchanged; approved two draft tables only.
New CMS content on Windows NOT RETESTED; independent/production release review
not done. Next: review minimum CMS with user/educator and Windows new-content
smoke; do not expand to TF/Matching/full CMS or change schema without approval.
No Git repo. External framework/GDD unchanged. Prior checkpoint sections historical.

## Editor connection recovery — 2026-11-01
User reported connection error in Unity Editor. localhost:3100 refused connection;
local PostgreSQL/API were not available. Ran Backend/scripts/start-local.ps1:
PostgreSQL55432 and API3100 ready, no pending migrations, existing seed preserved.
Verified GET /api/v1/auth/csrf HTTP200. Entered Play Mode on LearningPath scene;
MCP hierarchy confirms runtime AuthScreen(Clone) active, Overlay inactive.
Left Editor in Play Mode at login for user. No source/auth/scoring/schema changes.
MCP execute_code unsupported by installed editor package; used hierarchy instead.
To resume after machine restart, run Backend/scripts/start-local.ps1 before Play.

## MVP continuation checkpoint — 2026-11-01
User authorized full ordered MVP continuation. Current gate CMS/Classic Windows
visual proof still pending: build34bc062e0b succeeded195.56MB128.69s,22logged
errors487warnings (not clean production). First build79d1507ec9 failed Editor/player
SmokeInput layout mismatch; forced script refresh resolved it. New Windows
player13092 tested exact CMSlevel b86bd5ad-565b-4b38-b3ab-1497e81eb156, result
164b6faa-20a7-43eb-8960-a1273e4395a1 completed10/10,1840points verifiedDB.
Cookie login/auth/expiry/relogin/logout alltrue. BUT all screenshots black from
hidden window; NOT visual acceptance. Asked asynchronously permission for visible
interactive window; await answer before visible launch. No True/False code yet.
Docs README/OpenAPI34paths/ERD/env example synchronized. Duplicate MCQ answertext
validation fixed API+CMS;6backendgroupspass,frontendTS/buildpass. ADR0007 records
TF adapter with same option/snapshot shape; ADR0008 Matching proposed pending
explicit grace/payload approval. Stories005–008 planned, no false completion.

Final current gate: source-sha256.json and report.md at cms-classic-acceptance.
verify-cms-platforms.ts PASS same account/level/history; visualVerified=false.
Asynchronous user question still pending visible interactive launch permission.
Do not confuse black images or planned stories with accepted/implemented work.

## Current True/False continuation — 2026-11-01
User approved visible Windows QA. CMS/Classic closed technically: visible run
280f2dfd-0d71-48ba-83fb-ac3161bef45d,10/10,1840points; allcookieflags true;
Windows/WebGL sameaccount/level/history verified. Story004 Done technical scope.
TF implemented using existing option/key JSON, no newmigration/schema/auth/scoring
change. API/CMS support typeTRUE_FALSE and modeTRUE_FALSE, mixed QuizSets publish
>=1valid question; each Level requires10matchingtype. Existing MCQ regressions
adapted: insufficient5checked at Level publication, unsupportedfixture nowMatching.
7backendtestgroups PASS, frontendTS/build PASS, QA browser scripts TS pass with
--ignoreConfig --types node.31UnityPlayMode button/layout checks PASS; actual
TrueFalseScreen prefab generated by TrueFalseUiSetup menu, preserves authoredasset.
CMSUI created10TF+1MCQset/newtopic, publicfixture true-false/cms-content.json.
TFWindows build63dfcd384e succeeded195.58MB275.49s (5errors491warnings, notclean).
TFWindows visibleQA result2e459fd4-0b40-42fa-aae9-17ea2972d36f,10/10,1840,verified
DB; screenshots inspected twoĐúng/Sai buttons and result, allcookieflags true.
TFWebGL build5c36c17cf2 currently pending. Old build preserved
Builds/ClassicWebGLBeforeTrueFalse; qa.html points Build/WebGL files and remains.
Cfree~1.8GB while build running; do not delete user data or assumebuildsuccess.
Next wait for WebGLbuild, run Backend/scripts/verify-true-false-webgl.ts; actual
UI script expects8/10 (onewrong,onetimeout), inject500/retry, recordsDB10rows.
Then verify TFplatformhistory, self-review/docs/evidence closure. ADR0008 Matching
stillPROPOSED; ask user to approve concrete2000msgrace/pairJSON/rulesv2 only after
TF gate. Dashboard/Admin and fullMVP not implemented. No subagents, noGit repo.

## FINAL current handoff — True/False complete2026-11-01
CMS/Classic and Story005 TF closed technically, sequential self-review only.
TF WebGL build5c36c17cf2 succeeded590.17s118.34MB0errors370warnings; current
/game/ and Windows TrueFalseWindows have TF. Actual browser clicked10answers
includingwrong,auto-timeout,500retry; c3656bbf-3830-401e-a38f-174ac805f00a
completed8/10,1389points,2stars,11HTTPrequests/10rows, pageErrors[]. First harness
run response-body protocol issue fixed by persisted timeout verification; no
gameplay change. Screenshots inspected. TFWindows2e459fd4...10/10,1840,3stars,
authflags alltrue. Platformproof PASS sameaccount/level/history and preservedbest.
7backendgroups PASS including correctfalse/newrevision/abandon;31PlayModeUIchecks;
CMS TS/build and scripts TS pass. Report true-false/report.md; hashes source-sha256.json.
Cfree~8GB after user freed space; no user data deleted. OldClassicWebGL preserved.
Asked asynchronously to approve ADR0008 Matching (5boards45s3–6pairs,grace2sec,
pairJSON/rulesv2/per-pairaccuracy). Waiting answer; do not implement untilapproved.
Matching/Dashboard/Admin/fullMVP remain incomplete. Source artifacts all GameGiaoDuc;
externalGDD/framework untouched; noGit repo/subagents. API18380/PG19180running.
Editor open notplaying, buildtargetWebGL; testplayers wecreatedclosed.
# Matching continuation — 2026-11-01
User explicitly approved ADR-0008 and implementation. ADR filename retained;
status ACCEPTED. Story006 In Progress. No SQL migration, auth transport change,
old-result mutation or external framework/GDD change.
Backend build and all10 test groups passed, including canonical replay, grace
edges and delayed complete-body receipt. Before-Matching DB backup verified;
protected baseline history unchanged before new live QA. CMS real browser create,
preview and publish passed: production/qa/evidence/matching/cms-content.json.
Unity Matching prefabs generated; waiting for Editor Play Mode domain reload to
run expanded UI callback checks, then Windows/WebGL builds and real gameplay.
Matching must not be marked accepted before both platform gates pass.

Update:43Unity PlayMode UI checks passed. Windows build96d3215d70 succeeded
322.739s195.61MB(2loggederrors511warnings); visible real runtime completed
9f2cec35-5495-4c4d-bce7-83b762b94164,19/20pairs2924points3stars. Firstboard
real45second timeout kept3/4pairs300points speed0. DB5submissions verified;
all5cookie auth flags true. QA window closed normally. WebGL build73e8fd656f
running; originalTFWebGL preserved in Builds/TrueFalseWebGLBeforeMatching.
Added Matching→Classic locked/unlocked successor integration test, PASS.
ADR0009 user APPROVED CONDITIONALLY on Matching passing verification; do not
implement Admin/report policies until that gate. Story007 plan prepared.
Isolated backup restore rehearsal underway; never overwrite application DB.

Latest2026-11-01: Matching complete technical. WebGL73e8fd656f succeeded1067.054s,
118.47MB0errors370warnings. Browser17241c5e...17/20,2446,2stars,5requests/5rows,
45second partialtimeout300speed0, wrongpairs, committed-response-loss GETretry,
pageErrors[]. Platformproofsameaccount/level/historybest3/2924preserved. Report
matching/report.md; Story006Done. InitialCDPbodyeviction fixedinharnessfetchclone,
no productchange; failureartifactsretained. Backuprestore21tablesallrowspassed
isolatedDB; v1 Date rehydration requiresAsia/Saigon, no liveDBoverwrite.
ADR0009 activatedACCEPTED afteruserconditionalapproval andMatchinggatespassed.
Story007InProgress: Backend admin.ts/reporting.ts; cms globalAdmin/Teacheractor;
app diagnostics/routes/new-sessionQuestionarchiveguard; path archivedQuestion
availability; CMS ReportsPanel/AdminPanel, explicitdevonlyseed-adminCLI.
ALL11backendgroups PASS9354ms; BackendTSC/CMSstrictTS+build PASS. BrowserQA
verify-admin-browser.ts PASS withloading/500retry/scopedreports/globaldashboard,
newQAaccountrole/activecookie revocation, freshloginreactivation,selfdisabled,
archiveQA Topic; ownfixturesdeletedaftertest. Images03/07opened/inspected.
LocalAdmincreatedexplicitly, secretsONLYBackend/.runtime/config.json. No existing
user promoted/overwritten. APIrestartedPID20016;PG19180persistent. Cfree~2.8GB;
userexplicitlychosecontinuewithcurrentdisk; no deletionofuserdata. No new Unity
source changes afterMatchingbuilds. ADR0009 reports read-only and adminpolicy
extendsauthsecurityONLY asapproved; no transport/TTL/scoring/schema change.
BeforeAdminDBsnapshot before-admin-1793527641863.json.gz SHA831b4642ad257210fa01b2341cad6cc0008341bb8582b6a8f0e6de4f3b432348.
Next: finishOpenAPI/docs/Story007self-review+evidenceclosure; auditfullGDD/MVPmatrix
and delivery(onboarding,video,etc). Do not call fullMVPcomplete: GDD§7 authoring
gaps still need explicit assessment (Topic/Unitmetadata/reorder,inlinequestions,
previewGUI vs text); defaults10/15/pass60 andMatching5/45 remainADRlocked.
No externalframework/GDDedits, noGit/subagents. Story008notcomplete; human
educator/usabilitysignoff mustremainexternal. Standard/Guided QAstandard lean;
compatible story-done absent, manualAGENTSclosure. Do not use anyoldwaitingapproval
paragraph above ascurrentstate; latestentries supersede them.

Latest user steering2026-11-01: KEEP CURRENT CMS; backlog ADR0010/Story009.
ADR0010 markedDeferred, NOTAccepted; TopicDraft/UnitDraft DDL proposal only,
no schema/migration/source implementation. Do not ask for that approval again
unless user reopens it. Stories006Matching and007Dashboard/Admin technicallyDone;
reports/evidence/manualclosure updated. OpenAPI2.3 actual38paths validated.
AdmincompatibilityPASS: Prisma/schema and scoreRules unchanged, cookie/CSRF/TTL
block identical, all5gameplay/history/progress tables exactly match beforeAdmin
backup after fixture cleanup. RootREADMEcreated; externalGDD/frameworkuntouched.
MCP portability: copied same9.6.1-beta.3 package552originalfiles SHA256identical
fromD: into Packages/com.coplaydev.unity-mcp, includedMITlicense; removedabsolute
manifestentry. Unity auto-updatedpackages-lock sourceembedded/file:com.coplaydev.
Explicit refresh_unity was NOTexecuted: automaticapprovalreviewfailed dueusage
limit (notunsafeverdict). Do notbypassviaalternateactions. PostpackagingEditor
compilation/MCP reconnect stillNOTVERIFIED; no newgamebuildrequiredclaimed.
User chosecontinuewithavailabledisk; last~2.8GBfree. API20016/PG19180 remainrunning.
Pending delivery: finalsamepath3modedemonstration/video, cleanmachineproof and
externaleducator/usabilitysignoff. Do notmarkfullMVPcomplete orchangeprojectstage
settingssilently. NoactiveQAprocessesknown; onlyintentionalAPI/PG/Editor services.

Build storage relocation — user explicitly authorized2026-11-01:
All9existingbuildfolders moved fromC:\GameTTS\GameGiaoDuc\Builds to
D:\GameTTS\GameGiaoDuc\Builds. CBuilds nowJunction→Dtarget; AGENTS scope exception
recorded.1959files/1604079352bytes SHA256verified atsource,destination,andthrough
junction before deleting ONLY the renamedoriginalCdirectory. Allolderbuildsretained
onD. No source/database/docs/GDD/framework/cache moved. Backendconfig/menuBuilds
paths unchanged; futurewritesunderBuilds reachD. No Editorrefresh/buildneeded.
VerificationPASS: write-throughprobeD,loaderHTTP200SHAequal,wasmHEAD200,Windows
exeaccessibleviaCpath. Evidenceproduction/qa/evidence/build-storage/*.json;
docs/build-storage.md andREADMEupdated. Cfree4.16GiB,Dfree66.67GiB atverification.
Library/Bee/Artifacts/PackageCache/Temp/systempaging remainC; do notclaimallbuild
temporarystorage moved. API/PGnotrestarted. Neverrecursive-deleteBuildsjunction
assumingordinaryCdirectory; inspectrealpaths. Source/Data scopeotherwiseunchanged.

Story008 acceptance execution2026-11-03 — IN PROGRESS, not Done:
User explicitly requested Story008. Standard/Guided QAstandard lean self-review;
manualclosurebecausecompatible story-doneabsent. QAplan-story008-2026-11-03.md.
Backend11/11freshgroups8623ms PASS. Newprivatefixture .runtime/mvp-acceptance.json:
freshStudentQA andTeacher-published mixed25questions Topic1/Unit1/Levels3modes.
Existingbinariesunchanged: WebGLmouse/keyboardinitiallocks[T,F,F], sequential
Classic10/10→TF10/10→Matching20/20,all3stars. NativevisiblecurrentMatchingWindows
exe replayed sameaccount/path3modes,6completedtotal/50storedsubmissions verifiedDB.
Windows scores1840,1840,3380; all5authflags eachmode true afterfixture-onlyexpiry.
Windows player windowsclosednormally; API/PG/Editor leftrunning. Demo/original
user sessionsnotexpired; helperoptionalinputcredentials parameter targetsQAuser.
WebGLharnessinitialAuthbootrace fixedbywaitingauth/me (notgame/authchange).
Video3originalclips CMSpreview→WebGLwholepath→Teacherreports, mvp-demo.html;
decodedChromium clips6.32/53.72/6.12seconds. No claimuninterruptedpublishrecording.
BundledFFmpegconcatunsupported; keptoriginalplayableplaylist. Screenshots04path
andNativeMatchingresultopened/inspected. Report/matrix/EPIC/Story008updated.
MCPUnitytoolsreturned; readskillorchestrator, pinnedGameGiaoDuc@f1709031, normal
refresh/compile requestPASSED/executed; afterreloadready/notcompiling/notpending,
errorCSfilter0. Postembeddedpackagecompilation/reconnectgapresolved. Do nottreat
historicalNovember1usagereviewfailureascurrentblock. No Assets/_Game mtimesafter
existingWebGLbuild; native/wasmSHA matchbuild-storageoriginalmanifest.
Freshisolatedsource/lockfilesinstallationPASS Backend/CMSnpmci,Prismagenerate,
3migrations,seed/Teacher,Backendtypecheck,CMSbuild,isolated3101APIauth/role/logout.
NewUTF8localeCtestDBdropped; liveDBuntouched. Notphysicalothermachine/Unityfresh
importproof. RootREADMEfixedmissingdev:setup/generate. Harnessoriginaltemplate
WIN1258initializationwrong (sourcehelperalreadyUTF8) fixed.5owntempinstallfolders
cleanedwithverifiedpaths, main.runtime/postgrespreserved. NewQAhelpersTSCpass.
Freshprivatebackup mvp-acceptance-1793695829379.json.gz SHAce97fcbe7a1608fc902305470944ff332403bf4107ff4776b6fb040d45492b24:
restoredNEWisolatedDBall21tables/allrowsPASS incl29GameSessions; no liveoverwrite.
Evidence production/qa/evidence/mvp-acceptance/ platform-proof, onboarding,
unity-compile,backup-restore,video-verification,build-baseline-check JSONs.
Askedasync2REQUIREDexternalconfirmations afterconcretereport/video/checklistready:
humanplayed/reviewedacceptance and teammateother-machine setup outcome. Noanswer
isnotapproval; keepAC4pending,AC3physicalproofunverified. Do notcloseStory008or
markfullMVPcompletewithoutrealfeedback/explicitscopewaiver. ADR0010/Story009still
backlogperuser;no implementation. Stageprojectyaml/stage.txt unchangedSystemsDesign.
No deployments/commits/sourcegameplaychanges/externalframeworkGDDwrites/subagents.

Latest user confirmation2026-11-03: explicit “Đã xem/chơi, chấp nhận phạm vi MVP
hiện tại” completes AC4 USER/usability sign-off. Do not invent reviewer name,
educator role or independent certification. Also explicit “Chưa kiểm tra trên máy
khác”: AC3 separate-machine setup remains unverified, no waiver. Story008 remains
In Progress, NOT Done. Report, human-review, user-acceptance.json, matrix, EPIC and
README updated. Next required step is teammate source/lockfile setup with private
DB/config on another machine and factual outcome; no repeated human approval
request needed for already-accepted current scope. ADR0010/Story009 still backlog.

Latest user steering2026-11-03: explicitly requests temporarily skipping the
other-machine check to proceed. Acceptance exception recorded, not a PASS.
Story008 now Done for agreed LOCAL MVP scope with AC3 other-machine setup deferred;
original test remains NOT VERIFIED and follow-up retained. Evidence acceptance-
exception.md and updated user-acceptance.json/report/EPIC/README/matrix. No schema,
auth/scoring, game source or stage settings changed. ADR0010/Story009 still
backlog; no automatic implementation. Next recommended work is preparing a
Windows/WebGL demo/handoff package from current verified builds with secret-free
setup notes, rather than reopening deferred authoring or claiming production
deployment. Separate-machine follow-up resumes when teammate available.

