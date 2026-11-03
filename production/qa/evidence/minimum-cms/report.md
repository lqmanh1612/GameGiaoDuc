# Minimum Teacher CMS — observed verification 2026-10-30

Implementation complete, ready for review. Standard workflow/QA, Guided automation,
lean self-review. No independent review or production-release approval claimed.
Scope: Story004, Accepted ADR0001–0006; no new Unity source/build or auth/scoring changes.
No separate sprint-status file found; story and checkpoint track status.

## Observed results

| Acceptance | Evidence |
|---|---|
| LP-01 create/publish and load Unity without rebuild | React UI created10 MCQs, QuizSet, Topic/Unit/Level; screenshots01–09; unchanged WebGL build loaded published lesson |
| Complete published content gameplay | browser.json, screenshot10: session d75c4f67-33cf-4905-bbf4-4b96c85a6b8d, COMPLETED,10/10 correct,1838points,3stars, saved DB |
| LP-07 immutable ongoing sessions | Backend/tests/cms.test.ts deep compares session/items across new publication; old answer key still yields10correct; new session pins new revision |
| LP-08 publication validation | Test rejects short QuizSet with422/no revision; browser rejects empty options and displays detailed error, screenshot01 |
| LP-11 role/ownership | Real PostgreSQL integration: Student403, otherTeacher403; browser Student denial screenshot06 |
| LP-19 draft isolation | Integration checks draft Topic/Level absent, edited title remains old for Student until publish |
| Version/concurrency | Stale question writes/publish409; simultaneous Level publishes200/409; QuizSet identical publish reuses revision; archive/republish restores PUBLISHED |
| Unsaved forms | UI test changes saved question and asserts Publish disabled; Level Preview/Publish and edited QuizSet Publish similarly guarded in source |
| Regression | Backend npm run build PASS; npm test6/6 test groups PASS, including real HTTP loss/timeout, progression, scoring, auth and persistence |
| Frontend | CMS npm exec tsc -- --noEmit PASS; npm run build PASS; Chromium pageErrors=[] |

Browser phases: the final complete CMS UI creation phase used stamp1793366065497.
Continuation with --resume reused that published lesson, logged in through CMS as
Student, opened real Unity topic/level buttons and played all10 answers, verifying
stored result. browser.json describes this combined flow; screenshots01–05 are
from creation and06–10 from continuation. Early failure.json/failure.png are retained
diagnostics, not the final result. Early issues corrected: wrapped label accessible
names, Playwright isolated/owned contexts, and assertion of a private DB field on
the public session DTO. No fake success was substituted for browser interaction.

## Data safety and review

Before migration: consistent REPEATABLE READ READ ONLY gzipJSON snapshot of19
public tables, decompressed equality checked. Private file
Backend/.runtime/backups/before-cms-1793360779656.json.gz,
SHA256 174f07bb1e3875a8e301de71e012d7895a0cf3ff61b03fdb98695fae8ac015ed.
Immediately after migration, protected GameSession/SessionItem/Submission/progress/
bests compared unchanged. Subsequent QA intentionally added new content/results.
Snapshot is logical table JSON, not pg_dump; restore rehearsal NOT VERIFIED.
Do not rerun exact baseline-equality after new games and misinterpret additions as
data loss. SQL migration adds only approved QuestionDraft/LevelDraft, FK Restrict.
Its inherited comment saying outside migrations is stale provenance; actual applied
path is Backend/prisma/migrations/202610300003_cms_drafts/migration.sql.

Self-review checked server role/parent ownership, strict bounded request schemas,
immutable revisions, transaction/row locks, optimistic versions, draft visibility,
CSRF/cookie reuse, no client secrets, React escaping and async busy/error states.
Fixed findings: callable QuizSet state setter, missing CSS type declaration,
unsaved publication, stale editors across account changes, archive/publication
status consistency. No separate reviewer. Unity source unchanged: engine compilation
for CMS N/A; existing pinned6000.3.12f1 WebGL runtime actually exercised.

## Limits

New CMS content on Windows NOT VERIFIED in this change; previous Windows build
and auth evidence retained separately. No claim of latest Windows UI rebuild.
Production HTTPS/deployment, backup restore rehearsal, educator content validation,
mobile/accessibility/full keyboard review and high-volume CMS pagination remain.
QA content is visibly named CMS QA and left for inspection, not accepted curriculum.
No TF/Matching, published Topic/Unit metadata editing/reorder, account management or
advanced reports. Existing GDD and external CCGS framework were not edited.

Run result: OBSERVED — minimal CMS,6 backend test groups, frontend typecheck/build,
and actual WebGL new-content10-question completion verified; Windows new-content
verification remains explicitly unverified.
