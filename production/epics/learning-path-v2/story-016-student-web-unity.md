# Story016 — Đồng bộ UI học sinh web và Unity

Status: Ready for Review locally — original web layout revision2026-11-23. Standard/Guided, lean self-review.
Source: CMS/StudentHome.tsx, entry.css and practice.css; user selected current
web student design as reference. Depends on Story015 observed authoring checks;
formal independent review not implied. Existing ADR auth/scoring/data unchanged.
Unity6000.3.12f1 unchanged. No central manifest/TR registry; direct AC trace.

AC1: Web teal/ink/muted/surface/button/card typography applied to current Unity
student scene/templates, authored in Hierarchy. Existing Vietnamese font fallback.
AC2: Student login/session bootstrap opens Home with Curriculum/Class destinations,
history/settings access; home navigation cannot bypass active question/feedback.
AC3: Modern student login, notification/modal/list/result styles; arcade HUD
uses common branding/controls while preserving readable gameplay arena/actors.
AC4: Editor compile/callbacks/visual checks, actual screenshots and current
build limitations recorded. Preserve scene/prefab IDs and user work via backups.

Revision acceptance: user rejected the first Unity visual translation and
explicitly selected the original owl/tri thức web screenshots. Match their
spacing, typography scale, compact raised actions, badges, bordered cards and
two-column login. Use authored scrolling at shorter viewport heights rather
than compressing the whole page into16:9. New evidence student-web-fidelity;
the evidence below describes the first iteration, not approval of its aesthetics.

Revision observed: dedicated bundled font with boldSpacing0, web-sized type,
compact raised buttons/badges/borders, two-column login and authored scrolling;
capped viewport density, white wide background and CSS-pixel WebGL layout.
Actual Editor16 roots/51 existing callbacks plus Home/password/edited-URI checks
pass. Final production Windows and LearningPath WebGL builds succeeded with0
errors. Visible Windows login inspected; WebGL125% bootstrap/navigation/history,
UI logout/relogin and short-window scroll action pass on disposable QA DB.
New evidence production/qa/evidence/student-web-fidelity/report.md and delivery.json.
Live/game updated; previous build preserved at Builds/BeforeStudentWebFidelity20261123.
Windows: Builds/StudentWebFidelity20261123/Windows/GameGiaoDuc.exe. Other gameplay/
arcade templates retained in this revision. Native full gameplay/independent
review/human aesthetic acceptance not implied. No auth/scoring/data changes.

## First iteration — retained evidence

AC1 observed: common teal/ink/surface, rounded cards/buttons and Vietnamese TMP
hierarchy; shared owl art, retained editable scenes/prefabs and artist overrides.
AC2 observed: native StudentHomeScreen is the16th serialized root; authenticated
WebGL boot and UI login open Home. Actual Home→curriculum/classes/history,
logout→UI relogin→curriculum pass with200 API replies on disposable QA database.
Header Home hidden during active question/board/feedback; Editor binding checks.
AC3 observed: Editor login/quiz/modal screenshots, WebGL Home/login/history/class
screenshots and both arcade welcome HUDs inspected. Arena contrast retained.
AC4 observed: runtime/Editor Roslyn compile and actual51 callback/arcade binding
checks pass. Production Windows plus three WebGL builds succeeded with0 errors.
Windows visible login observed, startup log retained; native authenticated full
gameplay was not repeated. Browser production clients boot/navigation pass.

Evidence: production/qa/evidence/student-web-unity/report.md, result.txt,
build-progress.txt, build-result.txt, player/result.json and promoted-build-hashes.json.
New WebGL builds now served on existing local routes; former builds preserved at
D:/GameTTS/GameGiaoDuc/Builds/BeforeStudentUi20261123. New Windows executable is
Builds/StudentUi20261123/Windows/GameGiaoDuc.exe; previous Windows builds retained.
No auth/scoring/schema/API contract or real user data changed. Existing web
settings/set/minigame selection retained; typography is aligned, not pixel-identical.
Legacy VerticalSlice excluded; source ZIP not repacked. Independent review and
formal closure remain separate. No new TR registry/control manifest fabricated.
