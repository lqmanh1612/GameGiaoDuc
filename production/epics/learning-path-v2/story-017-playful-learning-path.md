# Story017 — Lộ trình học sinh theo ảnh mẫu đã duyệt

Status: Ready for Review locally. Last Updated: 2026-11-23.

Revision completed locally: user requested bypassing the former two-card Home after
seeing the new path UI. Bootstrap/login must land directly in curriculum; global
home navigation must return there. Preserve classes/history/account access and
existing auth/game/progress behavior. Old Home prefab stays inactive for safety.
Revision evidence: production/qa/evidence/direct-curriculum/.

Revision observed: Bootstrap and UI login load curriculum directly on WebGL;
header/classes/history/account navigation pass. Matching CMS web Home also
bypassed; Settings and practice History are focused pages, Teacher/Admin and
recovery retained. CMS strict typecheck/build and browser suite pass; native
Windows/WebGL production builds0 errors. Staged replayLV1→LV2 passed; live3100
navigation/short viewport and delivered payload+CMS hashes pass10:02UTC.
Old Home assets inactive, original root/GUID preserved, source backups retained.
Full native authenticated gameplay and independent review remain unclaimed.
Workflow Standard; QA Standard; Automation Guided; lean sequential self-review.
User approved the generated teal/gold five-lesson path, results and next-lesson
mockup. Depends on observed Story015 authoring and Story016 UI; formal independent
review remains outstanding and is not implied by this task. No architecture or
persisted-contract changes; existing auth/scoring/unlock decisions unchanged.
No central manifest/TR registry or sprint-status present. Direct AC trace.

AC1: Authored LearningPath scene/prefabs provide compact connected five-node
path groups, teal current lesson, gold completed, gray locked, real star sprites,
sidebar navigation and API-derived progress. More than five levels and multiple
units remain scrollable; titles/empty/unsupported states remain readable.
AC2: Results show real stars, concise results, next-lesson action with actual
next order/name; pass/fail/final-level/revoked-access behavior retained. Detail
card has mode/count/time/threshold/best and disabled locked/unsupported state.
AC3: Existing callbacks, locks, replay, next start, logout/history/classes/settings
remain connected; reduced motion respected. No writes to content/schema/auth rules.
AC4: Backups retained; compile and meaningful UI/interaction checks, actual
screenshots and Windows/WebGL build/player verification recorded. Inspector
edits survive runtime binding. No readiness claim for untested surfaces.

Scope: LearningPath, detail and results; existing login/Home/CMS/arcade unchanged.
Reference image: design/references/playful-learning-path-approved.png.
Evidence: production/qa/evidence/playful-learning-path/.

## Observed verification

AC1/AC2/AC3: actual Editor16 stable roots and existing51 callbacks pass; new
five-node states, face layering, sidebar actions, edited Inspector position,
real stars/next label,12-node scroll and locked/unsupported card pass08:25UTC.
Actual WebGL staged and live replayLV1(10/10,3stars)→result→next intro→LV2 start
pass; 1280×1000/720, DPR1.25 screenshots inspected. Live final08:52:17UTC.
Original progress not reset; only reserved QA play sessions added/abandoned.

AC4: Windows138863549 bytes/WebGL66219115 bytes builds0 errors; actual native
login visually inspected and startup checked. Full native authenticated gameplay
not repeated. WebGL delivery hashes match and live3100 updated; previous core
build retained. Multi-unit/empty-path visual cases, independent review and human
aesthetic acceptance are unclaimed. Report details actual scope and limitations;
not formal MVP closure. No source ZIP repack, migration, seed or external publish.

Files: LearningPath scene; LearningPathScreen/LevelNodeRow/UnitHeaderRow/
LevelDetailPanel/ResultScreen prefabs; new LearningPathConnector; JoyfulPathScreen,
JoyfulLevelNode; LearningPathView/Controller presentation bindings;
PlayfulLearningPathAuthoring/Checks/Build explicit Editor tools; Path* icons and
StudentPathCompanion sprites/metas; authoring guide; reference/prompt; backend
scripts verify-playful-learning-path and verify-playful-delivery; QA evidence.
