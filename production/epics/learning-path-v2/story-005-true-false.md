# Story 005 — True/False through CMS, API and Unity

Epic: learning-path-v2. Status: Done (scoped technical acceptance) — 2026-11-01; no independent production sign-off.
Layer: content/API/presentation. Type: Integration, secondary UI. Estimate: M.
Last Updated: 2026-11-01. Workflow/QA Standard, Automation Guided; review lean.
Manifest/TR registry absent; trace directly to GDD v2 §§4.4,7 and LP02/07/10/13/15/19.
Engine Unity6000.3.12f1. ADR0001–0006 accepted; existing option DTO and snapshot shape
retained. No database migration, auth/scoring formula/threshold change authorized.
Scope extension explicitly authorized by user2026-11-01 after CMS/Classic acceptance.

Acceptance:
1. Teacher creates TRUE_FALSE question with exactly Đúng/Sai, publishes mixed-type
   QuizSet; Level selects CLASSIC_QUIZ or TRUE_FALSE and requires10 valid matching
   questions. Server rejects wrong type/count/ambiguous answers; Student sees no draft/key.
2. Unity routes from server mode, renders editable TrueFalse screen and two choices,
   uses same timer/feedback/result/retry. Unknown modes remain disabled.
3. Correct/wrong/timeout/replay/concurrent submission preserve scoring, idempotency,
   progress and old snapshots; revision mode switch affects new sessions only.
4. CMS→publish→Unity TF completion on Windows/WebGL evidenced by real runtime,
   TypeScript checks, API integration and screenshots, no fabricated test passes.

QA: Given mixed QuizSet, publishing Classic uses only MCQ, TF only TRUE_FALSE.
Given9TF, Level publish422; given10 validTF, session has10TF snapshots. Given
Question/Level new revision while session active, pinned session remains identical.
Given same item duplicate answer, one row/score; different payload409; timeout0.
Given UI two choices, callback submits true/false canonical option ID only.
Governing serialized shape stays text/options + private optionId, same public request.
No silent Bearer, new table, JSON shape rewrite or historical rescore.

Files planned: Backend/src/cms.ts, app.ts, learning-path.ts, content.ts; CMS/src.tsx;
Unity LearningPathController/View/Catalog and editable TrueFalseScreen prefab;
Backend/tests/true-false.test.ts; docs/contracts/evidence.
Depends on story-004-minimum-cms.md technical closure. Unlocks Story006.
Evidence: production/qa/evidence/true-false (pending). Director gate skipped lean;
readiness review must check actual ADR compatibility before implementation.

Readiness observed: ADR0001–0006 Accepted and dependency closure above. ADR0007
records compatibility adapter under authorized TF scope, no core shape/migration
change. Engine APIs reuse verified prefab/view patterns. LP readiness self-check
adequate; director gate skipped lean. Missing manifest/TR registry noted, not invented.

Actual files: Backend/src/content.ts,cms.ts,app.ts,learning-path.ts;
Backend/tests/true-false.test.ts,cms.test.ts,learning-path.test.ts; CMS/src.tsx;
Unity LearningPathController/View/Catalog, Editor TrueFalseUiSetup/UiPrefabChecks,
TrueFalseScreen prefab+metas/catalog link; Backend/scripts/verify-true-false-*.ts;
sync-openapi.ts; docs/architecture/true-false-contract.md/OpenAPI/ADR0007 and UI guide.
Evidence production/qa/evidence/true-false/report.md, platform-proof.json and screenshots.
All4ACs observed: CMS mixed publication,31UIchecks,7backendgroups, real Windows
10/10 and WebGL8/10 with wrong/timeout/500retry; best/history preserved.
