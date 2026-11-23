# Learning Path + Classic Quiz v2

Status: Scoped technical acceptance complete 2026-10-30. User scope: Learning Path và một Level Classic hoàn chỉnh
trước TF/Matching/CMS. Source: C:/GameTTS/GDD/GDD_QuizLearningPath_v2_0.md.
Workflow standard; QA standard; automation guided; review lean (project.yaml).
ADRs 0001–0004 retained except content linkage superseded by 0005 (2026-10-28).
No manifest/TR registry: use exact GDD LP IDs, not fabricated TR registrations.
WebGL prefab build and real UI network recovery now verified; see
production/qa/evidence/slice-acceptance/report.md. No independent sign-off.

| Story | Type | State |
|---|---|---|
| 002-learning-path-classic.md | Integration, secondary UI/Config | Done (technical scope) |
| story-003-ui-prefabs.md | UI/Integration | Done (technical scope) |

ADR-0006 explicitly approved2026-10-30; minimum CMS implemented, Ready for Review.
See story-004-minimum-cms.md and minimum-cms/report.md. Full MVP remains incomplete.

## Authorized continuation — 2026-11-01
User authorized strict order Windows/docs → CMS/Classic acceptance → TF →
Matching ADR then Matching → Dashboard/Admin → full MVP acceptance.
| Story | Type | State |
|---|---|---|
| story-004-minimum-cms.md | Integration/UI | Done, scoped technical acceptance |
| story-005-true-false.md | Integration/UI | Done, Windows/WebGL technical acceptance |
| story-006-matching.md | Integration/UI | Done, Windows/WebGL technical acceptance |
| story-007-dashboard-admin.md | Integration/UI | Done, scoped API/CMS technical acceptance |
| story-008-mvp-acceptance.md | Integration/UI/Config | Done for agreed local MVP; other-machine AC3 deferred by user exception2026-11-03 |
| story-009-authoring-completion.md | Integration/UI/Data | Done for local CMS scope; ADR-0010 migration applied and browser checks passed |
| story-010-role-entry.md | UI/Integration | Done, scoped technical verification; three roles, CMS/Windows/WebGL |
No central story index or control manifest found; direct GDD LP trace retained.

## Student experience continuation — 2026-11-22

User authorized class→set→play→results→review/resume, account recovery and UI consistency.
See design/quick-specs/student-learning-flow.md; original GDD remains unchanged.

| Story | Type | State |
|---|---|---|
| story-011-student-practice-flow.md | UI/Integration | Ready for Review, local browser and five-mode regression pass |
| story-012-account-recovery.md | Integration | Ready for Review locally; actual SMTP pending, configuration-first per user |
| story-013-admin-curriculum-editor.md | UI/Integration | Ready for Review; ADR0018, Admin editor/Level publication and teacher regression observed |
| story-014-simple-curriculum.md | UI/Integration | Ready for Review; chapter-first shared editor, publication/recovery and regressions observed |
| story-015-hierarchy-authoring.md | UI/Integration | Ready for Review locally; three active scenes/prefabs; follow-up player rebuild and scoped verification recorded in Story016 |
| story-016-student-web-unity.md | UI/Integration | Ready for Review locally; revised to original web Home/login layout after user feedback; Windows startup and WebGL125% navigation/scroll verified, live/game updated |

Latest2026-11-01: CMS/Classic and True/False technical gates complete. Matching
ADR0008 explicitly accepted; Matching Windows/WebGL and shared history verified.
User conditionally approved ADR0009; prerequisite now satisfied. Full MVP not complete.
Story007 now technically complete. User deferred ADR0010 authoring extensions;
retain current CMS and its existing schema. No TopicDraft/UnitDraft migration.
