# Story 003 — Editable screen prefabs

Status: Done — scoped technical acceptance 2026-10-30; not production release or human sign-off.
User authorized converting current runtime-generated UI into editable prefabs.
No auth/scoring/API/database change. Preserve existing scene GUID and backups.

Acceptance:
- Shell and all 11 screens/dialogs are real prefab assets with serialized bindings.
- Topic/unit/level/history and answer templates remain editable, data comes from API.
- Runtime updates data/events and dynamic collection layout; does not recreate static rectangles/styles.
- Conversion refuses to overwrite an existing catalog; Prepare Scene preserves authored UI.
- Scene shows a prefab preview in Edit Mode. Validate all screens, callback binding,
  dynamic path/question layout and a real Play Mode flow; report build limits.

Rollback snapshots: production/recovery/ui-prefab-migration/.

Evidence: production/qa/evidence/ui-prefabs/report.md. WebGL not rebuilt for this
change; previous builds retained. Windows test output Builds/UiPrefabWindows.

Final superseding evidence: production/qa/evidence/slice-acceptance/report.md.
WebGL now rebuilt and real UI recovery tested. Motion label fixed; 27 interaction
checks, 5 backend test groups pass. Earlier WebGL-pending statement is historical.
CMS/independent usability/production release are outside this technical closure.
