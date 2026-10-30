# UI prefab migration QA — 2026-10-30

16 prefab assets created under Assets/_Game/Prefabs/UI/Screens, plus catalog.
LearningPath scene GUID preserved and linked to catalog and nested Canvas/Auth
preview instances. Before-state copies: production/recovery/ui-prefab-migration.
Static screens now instantiated from prefabs; runtime binds texts/events/data.
Editor-only layout source is used once for migration and not included in player.

Verification:
- Unity compilation passed after fixing migration helper attachment issue.
- Conversion logged UI_PREFAB_CONVERSION_COMPLETE; 11 screens/dialogs, shell,
  topic/unit/level/history templates exist with serialized references.
- Play Mode check passed all screens/dialogs, 12-node path, 2 answers, callback
  binding and root layout preservation. See runtime-check.txt.
- Offline API state rendered through ErrorModal; captured image originally named
  auth-preview.png actually shows the offline modal, not an auth preview.
- Windows development build build-6cf83f7439 succeeded in 135.19s, 195.56 MB.
  Summary reports 11 errors/497 warnings; Editor MCP transport errors were present.
  Do not call this a clean build. Actual player output and runtime verified.
- Real Windows prefab UI login -> path -> 10 questions -> feedback -> result ->
  history -> session expiry -> re-login -> logout passed. Auth flags all true.
- DB result ebfc7e58-fc7f-4f3b-962d-8f4daa07fc0c verified: 298 points, 2/10 correct,
  10 submissions. Smoke deliberately selects first answer; not a pass-threshold test.
- Inspected windows/01-learning-path.png and 03-classic-quiz.png at 1366x768.

Limits: latest prefab change was not rebuilt/tested on WebGL. Existing WebGL and
LearningPathWindows builds predate this change. Test build is Builds/UiPrefabWindows.
No backend/auth/scoring contracts changed; no claim of production release readiness.
Edit source prefabs in Prefab Mode; Apply scene overrides to source for repeated
runtime instances. Do not rerun conversion after hand-editing assets.
