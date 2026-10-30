# Session checkpoint — Learning Path + Classic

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
