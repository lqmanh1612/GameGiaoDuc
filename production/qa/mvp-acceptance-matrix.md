# GDD v2 MVP evidence matrix — 2026-11-01

## Current disposition — 2026-11-16

**PASS — local MVP acceptance.** After ADR-0010 and ADR-0011, the classroom
regression covered CMS previews and publication for three modes, joining with a
class code, sequential play on current Windows and WebGL builds, saved progress
and the teacher's report. Each platform completed three levels with three
stars. The class report matched six finished sessions from two learners.
See [classroom regression](evidence/classroom-mvp-local/report.md).

Story008 is Done for local scope. AC3 verification on a separate physical
machine stays deferred and NOT VERIFIED by user direction. Story009 is Done
for local CMS scope, with [browser evidence](evidence/cms-path-drafts/result.json).
The notes below preserve earlier checkpoints.

## Historical checkpoints

Latest scope exception2026-11-03: after user acceptance, user explicitly authorized
temporarily skipping other-machine setup to proceed. Story008 closed for LOCAL
MVP scope with exception; external setup stays NOT VERIFIED, not a pass. See
mvp-acceptance/acceptance-exception.md. Supersedes earlier open-gate notes only
for acceptance disposition; it does not manufacture external test evidence.

Latest user confirmation2026-11-03: viewed/played and accepted current MVP scope.
User/usability sign-off AC4 recorded in mvp-acceptance/user-acceptance.json; no
independent educator certification asserted. User explicitly has NOT tested setup
on another machine. AC3 external setup stays unverified; Story008 remains open.
This supersedes earlier human-review-pending notes, not the other-machine gap.

Update2026-11-03 Story008: current npmtest11/11; same new QA account/path
Classic→TF→Matching completed in WebGL then Windows,6sessions/50submissions,
all3stars; content created after binaries, initial locks true/false/false.
See mvp-acceptance/platform-proof.json,webgl-path.json and windows-0..2.
All3Windows auth proofs passed. Fresh isolated npmci/generate/migrate/seed/build/
API login/role/logout passed; separate physical machine and fresh Unity import
still NOT VERIFIED. Current backup restored21tables/allrows in isolatedDB.
MCP package refresh/compile/reconnect now verified after tools returned:
Editor6000.3.12f1 ready and notcompiling; errorCS filter0. This supersedes the
earlier unavailable-refresh limitation. Actual3clip video playlist decoded;
human review pending. Story009 remains user-deferred. Earlier remaining columns
about final same-path demonstration are satisfied by this new evidence; human
usability and external-machine rows remain open. Story008 is not Done.

Source C:/GameTTS/GDD/GDD_QuizLearningPath_v2_0.md §12. No percentage/full-MVP
acceptance inferred from a passing slice. Sequential self-review; human sign-off separate.

| ID | Current observed coverage | Remaining |
|---|---|---|
| LP01 | Classic/TF/Matching Teacher CMS→API→Windows/WebGL verified | Final single-path delivery demonstration |
| LP02 | All3mode routing and real Windows/WebGL gameplay | Final same-path UI regression |
| LP03 | API tests locked Level and forged start403 | All-mode final UI matrix |
| LP04 | learning-path.test.ts6/10→1star/unlock | Final multi-mode path |
| LP05 | learning-path.test.ts5/10→0star/no unlock despite bonus | Final multi-mode path |
| LP06 | Replay lower score preserves best/unlock in integration | TF platform lower replay preserves3stars verified |
| LP07 | CMS/TF/Matching active snapshots unchanged by new publication | Final delivery audit |
| LP08 | Classic5/10 and Matching4/5→422, no revision | Actual test evidence retained |
| LP09 | Matching exact2000ms grace edges; both-platform45s3/4→300points speed0 | Human usability review separate |
| LP10 | API canonical/concurrent replay; Matching WebGL lost committed response→GET reconcile,5POST/5rows | Covered technical scope |
| LP11 | Student/foreignTeacher403; Admin global CMS/account/moderation and concurrency tested | Covered ADR0009 scope |
| LP12 | QuizSet archive/history; Question archive blocks new while active can finish | Covered technical scope |
| LP13 | Classic/TF faults; Matching lost committed response/timeout actual WebGL; Windows cookie expiry/logout | Final same-path demonstration |
| LP14 | All3modes Windows/WebGL same-account/history; Matching lower replay retainsbest3/2924 | Final delivery audit |
| LP15 | TF mode-revision isolation, all3runtime modes, Matching→Classic successor API | Final UI across all3ononepath |
| LP16 | Real3students×3levels HTTP dataset9completions,95/120units; mean vs weighted; live Teacher/Admin browser UI | Human data presentation review separate |
| LP17 | Prior12node Windows layout fixture and button checks retained | Final supported-mode usability review |
| LP18 | Vietnamese Windows/WebGL;43Unitycallbacks incl6Matchingcards; actual pointer matching/retry | Final usability/educator review |
| LP19 | CMS draft Topic/Level absent from Student; draft edit leaves published unchanged | Final full CMS scope |
| LP20 | Matching4/5boards422 and CMS5board/45s preview/publish passed | Covered technical scope |

Delivery: schema/ERD/OpenAPI/README/env example present and CMS synced. Clean-machine
Unity onboarding still has local MCP package path to resolve. Before-Matching backup
restore rehearsal21tables/allrows passed in isolatedDB; v1 original timezone required.
Educator/usability review, final video and production HTTPS are not claimed complete.
GDD§7 authoring gaps need explicit assessment: published Topic/Unit draft editing/
path controls were deferred by ADR0006; inline question creation and GUI preview
are not yet the complete proposed authoring experience. Locked defaults remain
ADR0003/0005/0008; do not enable tuning or change scoring without approval.

Latest scope decision2026-11-01: user keeps current CMS and explicitly backlogs
ADR0010/Story009 (Topic/Unit drafts, draft sorting, inline question flow, visual
preview). They are deferred requirements, not implemented features or a pending
approval question. No proposed migration applied.
Portable MCP update: same9.6.1-beta.3 source embedded in Packages with MIT license,
552original files SHA256-identical; packages-lock now resolves source=embedded.
Compilation/reconnect after packaging remains unverified: explicit refresh action
did not execute because automatic approval review failed from usage limits.
This supersedes the absolute-path setup warning above; clean-machine proof still pending.
