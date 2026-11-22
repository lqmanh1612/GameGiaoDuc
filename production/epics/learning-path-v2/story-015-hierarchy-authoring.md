# Story015 — Unity authoring in Hierarchy

Status: Ready for Review locally. User authorized2026-11-23. Standard/Guided, lean self-review.
Use unity-mcp-orchestrator and CCGS dev-story; no independent review claimed.
Unity6000.3.12f1, no package upgrade. Source existing scenes/prefabs and user
Hierarchy requirement. Auth/scoring/schema/ADRs unchanged, no backend work.
No TR registry/manifest, legacy ADR stamps unversioned. Earlier Unity functional
evidence is prerequisite context; new authoring work must be validated separately.

AC1: Learning Path screens/modals exist before Play, switch without destroying
authored roots; API rows use editable prefab templates with cleared runtime items.
AC2: Defense/Brawl fixed HUD and state panels exist in scene/prefabs before Play;
runtime binds data/events, preserves Inspector layout, no full runtime UI creation.
AC3: Preserve authored overrides/GUIDs and unsaved scene work; named hierarchy,
serialized bindings, dynamic objects remain inspectable in Play.
AC4: Compile, tests and actual Editor play checks/screenshots, unchanged game
rules/API; report target builds not rerun rather than infer release acceptance.

AC1 observed:15 serialized screen/modal bindings in LearningPath; repeated
login/class/topic/quiz/Matching/error keeps root IDs. Matching clears transient
cards/maps on reuse; runtime list items tracked/cleared without destroying roots.
AC2 observed: authored arcade prefabs/scene instances;9 phase/loading/error
panels each.265 Defense and390 Brawl RectTransforms remain stable across all
phases. Inspector position and added unbound static decoration preserved.
AC3 observed: scene backups retained before conversion, existing arcade layouts
skipped on subsequent runs, existing scene/prefab GUIDs preserved. Serialized
slots let artist move/rename nodes; font dynamic glyph cache serialized by TMP.
AC4 observed: Unity6000.3.12f1 Roslyn runtime/Editor compilation exit0;
actual Editor Edit/Play checks and three screenshots;51 Learning Path callback
checks and arcade start/answer/continue callbacks pass. No independent sign-off.

Evidence: production/qa/evidence/hierarchy-authoring/report.md and source-hashes.json.
Files: three active scenes; new Arcade UI prefabs; AuthoredUiLayout,
LearningSceneScreens/Controls; LearningPathView,UiScreen,UiKit,MatchingBoardView;
Defense/BrawlScreen; HierarchyAuthoring/Queue,UiPrefabChecks; TMP glyph cache,
authoring guide, this story/epic/checkpoint/evidence. No backend/data migration.
Legacy VerticalSlice OnGUI prototype retained outside current release scenes.
At the original Story015 checkpoint, players were not rebuilt. Follow-up
Story016 now records Windows plus three WebGL rebuilds and scoped player checks;
full native authenticated gameplay and independent acceptance are not implied.
No control manifest/TR registry/sprint-status; direct user→AC trace. Legacy ADR
versions unversioned/trusted-unverified. Engine/API/layer self-review scoped to
UI authoring and reuse; no game-rule/auth/scoring changes. Closure separate.
