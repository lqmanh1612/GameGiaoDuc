# Story016 — Student web/Unity visual alignment

Run result: OBSERVED — scoped local implementation and verification, 2026-11-23
(Asia/Saigon). Standard rigor/QA, Guided automation, lean self-review. Ready for
Review; no independent reviewer or formal product sign-off claimed.

## Delivered

Current CMS StudentHome/entry/practice design is the visual reference. Unity
uses teal #087d7a, ink #243f49, muted #637980, white/mint/cream surfaces, rounded
buttons/cards and the existing project-owned owl. Vietnamese TMP LearningSans
retained; hierarchy/tracking aligned without copying system fonts. Rendering is
not pixel-identical to Segoe UI/Arial in the browser.

LearningPath now has16 serialized screen/modal roots including native Home.
Student session bootstrap/login opens Home with Curriculum, My classes, official
history, account-page link and logout. Header Home is hidden on active question,
Matching board and feedback. Teacher/Admin Unity topic entry remains unchanged.
Login, quiz/TF/Matching templates, result/history/error/leave panels share tokens.
Defense/Brawl HUD/controls share branding while arenas/actors keep contrast.

Permanent UI remains editable before Play in scenes/prefabs. The migration
records prefab-instance overrides, retains existing GUIDs/serialized bindings,
and keeps before backups in backups/. Runtime binds data/events. New authored
Home prefab and owl/rounded sprites are project assets. Explicit Editor request
runners are idle when no request exists; completed markers are historical.

## Verification and trace

| Criterion | Observed evidence |
|---|---|
| AC1 palette/authoring | result.txt, unity-home/login/curriculum/quiz/notice.png, web-home/login-reference.png; scene/prefab bindings |
| AC2 Home/navigation | player/result.json and screenshots; real production WebGL authenticated boot→Home→curriculum/classes/history; logout→UI credential entry→login→Home→curriculum, HTTP200 |
| AC3 shared screens | Editor screenshots above, player/webgl-defense.png and webgl-brawl.png; welcome/start screenshots checked visually |
| AC4 compile/build/runtime | hierarchy-authoring/compile-result.txt, queue-result.txt, learning-interactions.txt and arcade Edit/Play checks; build-progress/result.txt; windows-player.log; browser result and promoted hashes |

Unity6000.3.12f1 runtime/Editor Roslyn checks and actual Editor checks passed:
16 roots, existing51 LearningPath callbacks, Home callbacks, arcade bindings,
layout/extra-decoration preservation. Editor screenshots were inspected after
fixing stale scene overrides that initially hid owl art/retained old colors.
The brand uses a sprite to avoid a missing glyph. A failed intermediate
name-based True/False check belongs to Story015 diagnostics; the final identity-
based checks passed. No game rules were changed to make checks pass.

| Production build | Result | Bytes |
|---|---|---:|
| Windows/GameGiaoDuc.exe | Succeeded,0 errors |132208271|
| LearningPath WebGL | Succeeded,0 errors |64880308|
| Knowledge Defense WebGL | Succeeded,0 errors |64792088|
| Monster Brawl WebGL | Succeeded,0 errors |64802299|

BuildOptions.None: these are production players, without development QA hooks.
Windows was launched visibly and its actual login UI inspected. Player log has
no missing authored bindings or managed exception; Direct3D frame-statistics
fallback messages are retained. No native authenticated full gameplay replay
was performed in this UI task. Do not infer Windows end-to-end acceptance from
the successful build/login rendering or from older platform test reports.

Browser checks run on fresh disposable PostgreSQL QA databases via:

```powershell
# In Backend; builds already exist
$env:GAME_WEB_ROOT='../Builds/ReleaseWebGL'
$env:QA_STUDENT_BUILD_ROOT='../Builds/StudentUi20261123'
node --import tsx scripts/verify-completion.mjs --student-ui-player
```

The QA server applies migrations/seeds ONLY to its guarded temporary database;
the runner removes it afterwards. Synthetic account credentials are not logged.
The reference suite also passed using --student-ui-reference. Browser checks use
software WebGL in headless Chromium, actual Unity canvas pointer/keyboard input,
API responses and screenshots; page errors and selected managed exceptions are
checked. This is not hardware performance/browser-matrix acceptance.

During the added arcade start check, an initial click was below the shorter
Brawl button. The corrected click reached Quiz; an intermediate assertion then
incorrectly expected Arena. BrawlRun.Begin explicitly goes Welcome→Quiz, as
shown in the preserved failure.png. The expectation was corrected without
changing gameplay. Final result.json is authoritative; earlier diagnostic files
are retained. Sample starts are smoke checks, not complete arcade/practice runs.

Backend TypeScript --noEmit and new browser-script syntax checks passed. Git
diff --check passed with Unity serializer blank-at-EOL excluded; LF/CRLF notices
are Git checkout warnings. No new package/engine version, ADR, schema, auth,
scoring, progression or API contract was introduced.

## Served local builds

Outputs are under Builds/StudentUi20261123, through the verified Builds junction
to D:/GameTTS/GameGiaoDuc/Builds. Three validated WebGL folders were promoted:

| Existing route | Live build |
|---|---|
| http://localhost:3100/game/ | ReleaseWebGL |
| http://localhost:3100/practice/knowledge-defense/ | KnowledgeDefenseWebGL |
| http://localhost:3100/practice/monster-brawl/ | MonsterBrawlWebGL |

Original three folders were moved intact into
D:/GameTTS/GameGiaoDuc/Builds/BeforeStudentUi20261123; no build was deleted. New
Windows executable: Builds/StudentUi20261123/Windows/GameGiaoDuc.exe. Previous
Windows builds remain older snapshots.

API restarted without migration/seed/user-data writes. The first promotion
health polling timed out; subsequent direct check returned200 with the server
listening. verify-promoted.mjs independently verified all staged/live file
hashes, served entries/loaders, CMS/practice/CSRF routes; see
promoted-build-hashes.json. Promotion must not be rerun over its existing backup.
Reload the browser with Ctrl+F5 to discard cached old player payloads.

## Boundaries and remaining review

Settings and set/minigame selection still use existing web pages. Native Home
history is official history; practice history stays on the web. This task does
not add a native five-mode launcher. VerticalSlice OnGUI is a retained historical
prototype outside these three release scenes. Full native authenticated gameplay,
human UI acceptance, additional devices/browser sizes/performance and independent
review are not newly claimed. Existing SMTP/Internet/other-machine delivery gaps
remain separate. Source ZIP was not repacked. External framework/GDD untouched.
