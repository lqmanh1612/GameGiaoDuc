# Story 008 — Full MVP acceptance
Status: Done — local MVP scope reverified2026-11-16 with user-authorized deferral
of AC3 separate-machine setup. That test remains NOT VERIFIED, not passed.
Last Updated2026-11-16. Type Integration/UI/Config, Estimate M. Standard/Guided.
AC1: LP01–LP20 mapped individually to actual tests/evidence; unverified remains explicit.
AC2: Same account Windows/WebGL end-to-end across all3modes, content published without
game rebuild, progress/history persistence, expiry/logout, network failures verified.
AC3: Source/schema/ERD/OpenAPI/setup docs and secret-free examples consistent;
clean-machine onboarding, backup restore rehearsal and end-to-end video recorded.
AC4: Human educator/usability sign-off is separately recorded, never simulated.
Deployment targets/HTTPS must be chosen before claiming hosted production readiness.
No multiplayer/Knowledge Defense/classrooms/CSV import scope expansion.

Scope decision2026-11-01: user retains current CMS; ADR0010/Story009 authoring
extensions are backlog, not blocking feature implementation in this acceptance
scope. Do not call every GDD authoring feature implemented. Stories004–007 have
technical evidence. Final same-path demonstration/video, clean-machine proof and
external educator/usability approval remain explicit unverified delivery gates.
Embedded MCP source/package resolution is prepared; explicit Unity refresh check
was not executed because automatic approval review could not complete (usage
limit). Do not retry through another mechanism to bypass that review.

Latest execution2026-11-03 supersedes that historical limitation: Unity MCP tools
returned, same refresh tool request passed review/executed, compile/reload/reconnect
completed. Editor ready/notcompiling, errorCS0. No alternate bypass used.
AC1 updated matrix. AC2 PASS current same-account/path3modes bothplatforms:
6completed sessions/50submissions, all3stars;3Windows cookie expiry/logout proofs.
AC3 technical rehearsal PASS fresh source/lockfiles npmci, generate/migrate/seed,
backend/CMS builds, isolatedAPI auth/role/logout; fresh backup/restore21tables and
3clip demo playlist. RootREADME missingPrismagenerate fixed. This does not prove
a separate physical machine or fresh Unity install; external confirmation pending.
AC4 PASS user-attested2026-11-03: “Đã xem/chơi, chấp nhận phạm vi MVP hiện tại”.
Reviewer identity/educator status unspecified; no independent educator approval
claimed. User also explicitly reports other-machine setup NOT tested. AC3 remains
open for that item; no waiver inferred. See human-review.md/user-acceptance.json.
Actual new files: Backend/scripts/prepare-mvp-acceptance.ts,verify-mvp-path-webgl.ts,
verify-mvp-windows.ps1,verify-mvp-platforms.ts,verify-isolated-onboarding.ts,
record-mvp-cms.ts,verify-mvp-video.ts; QA-only expiry input option; acceptancebackup/
report options in existing backup helpers; README and QAplan/evidence. No game
source/schema/auth/scoring changes or new binary build. Current state INCOMPLETE
for final acceptance while external-machine setup verification remains.
Run result: OBSERVED — technical local/user acceptance; external-machine AC3 pending.

## Latest scope exception — 2026-11-03
After accepting the current MVP and reporting other-machine setup untested,
the user explicitly requested temporarily skipping it to proceed. Record an
acceptance exception for this test only (acceptance-exception.md), not a test pass.
AC3 installation on this machine remains observed; other physical machine/fresh
Unity install is deferred. No independent educator/production certification.
Close Story008 for the agreed LOCAL MVP scope with this disclosed exception;
retain external-machine validation as a follow-up when a teammate is available.
No gameplay/security/schema decisions or project stage settings changed.
Story009/ADR0010 remain backlog and are not automatically authorized next work.

## Current local regression — 2026-11-16

Classroom regression after ADR-0010 and ADR-0011 passed on the current Windows
and WebGL players. The teacher published and shared three lessons from CMS.
Both learners completed all three modes in order with three stars. The
teacher's class report and student history/progress matched all six sessions.
See [classroom regression evidence](../../qa/evidence/classroom-mvp-local/report.md).
Story009 is now complete for local CMS scope. The separate-machine AC3
exception remains in effect.
