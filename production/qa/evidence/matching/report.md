# Matching Pairs — technical verification

State: OBSERVED — scoped technical acceptance complete,2026-11-01.
Story006 evidence gates passed on Windows/WebGL. Full MVP remains incomplete.
Source: external GDD v2 §§4.5,5,7 and LP02/09/10/13/15/18/20.
ADR0008 explicitly accepted in chat before implementation. Standard/Guided,
lean sequential self-review; no independent reviewer or human approval simulated.

## Implemented and observed

Backend mode-specific board validation, opaque remapped/shuffled snapshots,
canonical pairs, strict request bounds, complete-body timestamp before session/
authorization/row-lock waits, exact2000ms inclusive grace, per-pair score/accuracy,
perfect-board streak and one stored submission per board. No schema migration.
Source compatibility check proves cookie auth block, score function bodies and
Prisma schema unchanged. GDD hash unchanged. Existing version1 MCQ/TF paths retained.

Backend build and10/10 test groups passed. Matching tests cover malformed and
ambiguous boards, insufficient4/5boards publication422, unauthorized item access,
same-map different-order concurrent replay, different-map409, blank/wrong/late
boards, snapshot isolation after republish,14/22 weighted accuracy/pass, idempotent
finish, archive/history, and early-header/late-body HTTP. Additional Matching→
Classic successor test passed after adding10published MCQs: locked before pass,
unlocked after14/22, QUESTION DTO and15-second timer preserved. Exact grace
0/-1999/-2000/-2001ms and combo/speed bounds covered by pure evaluator tests.

CMS actual Chromium UI created5Matching boards with4fraction pairs each, previewed
5boards/45seconds and published a Matching Level. No page errors. See
cms-content.json and01–03screenshots; content is QA material, not educator sign-off.
Unity editable MatchingScreen/MatchingCard/MatchingFeedbackScreen and catalog
bindings added.43PlayMode callback/layout assertions passed, including6cards,
reassignment/unpair, lines, payload, locked input and partial-timeout feedback.
Those checks invoke UI callbacks; separate browser clicks verify pointer input.

## Windows

Unity6000.3.12f1 development build96d3215d70 succeeded322.739s,195.61MB,
2logged errors/511warnings. Build report retained; package/transport warnings
still require production delivery review. Output Builds/MatchingWindows/GameGiaoDuc.exe.
Visible native QA used real UnityWebRequest, CMS-authored Level
bfceeae0-9db2-47f9-925b-a8cb8c65807f, known local textual answers only in private
QA input. First board selected3/4 then waited for the normal45-second controller
timer; automatic submission retained300points, speed0 and75% board accuracy.
Final session9f2cec35-5495-4c4d-bce7-83b762b94164 completed19/20pairs,2924points,
95%,3stars. PostgreSQL verified5stored submissions. Actual screenshots03/04
opened and inspected: shuffled columns, visible connecting lines, correct timeout
feedback/answer mapping. All five auth flags true: login/authenticated/expired/
relogin/logout using WindowsPlayer UnityWebRequest cookie. QA window closed normally.

## WebGL and shared progress

Build73e8fd656f succeeded1067.054s,118.47MB,0logged errors370warnings. Actual
Chromium pointer gameplay completed17241c5e-ea23-40fb-a5c6-dd117f8e2b42:
17/20pairs,2446points,85%,2stars; exactly5requests and5stored submissions.
First board waited the real45-second timeout:3/4,300points,speed0. Board2 lost
the response AFTER the upstream200commit; Retry reconciled GETsession, displayed
4/4feedback and did not send another submission. Board3 deliberately swapped two
right cards and scored2/4. Remaining boards perfect. No browser page errors.
Screenshots07(lines),10(recovered),12(result) opened/inspected. Same wasm serves
normal/game/; development qa.html only supplies the capture viewport/harness.

Initial run stopped because Chrome DevTools evicted an API response body after
largeWASM load, although game displayed Topics. Failure artifact retained. Harness
now observes response.clone().json() in browser fetch, with no extra request and
no product build/source change. Full rerun passed; fault injection remains scoped
to the intentional single lost-response case. Separate platform proof passed:
same account/Level, both saved sessions in history, Windows3stars/best2924remain
after WebGL lower replay. This is technical verification, not educator sign-off.

Self-review found no verified required defect in scoped Matching code: explicit
mode/rule version dispatch, bounded board DTOs and one-to-one validation,
server-controlled complete-body grace, canonical locked writes, immutable
snapshots and separate board/pair counts match ADR0008. Engine APIs verified
against installed UGUI source; source compiled and both target builds ran. Rendering
uses cached mesh arrays; no performance benchmark or low-end-device claim.
CCGS standard/QAstandard/lean self-review applied. Compatible story-done skill
is absent; closure uses AGENTS.md AC/evidence checks, not a claimed skill run.
ADR0009 conditional prerequisite is now satisfied; activate for Story007.
Run result: OBSERVED — Matching CMS/API/Windows/WebGL technical scope verified.

## Backup rehearsal

Before-Matching logical snapshot restored into a newly created isolated PostgreSQL
database using all3actual migrations; all21tables and every row compared to the
snapshot, PASS. Temporary database dropped by guarded cleanup; application DB
was never restored/truncated/dropped. See backup-restore.json and
Backend/scripts/rehearse-backup-restore.ts. The first rehearsal caught a restore
harness timestamp conversion problem: v1 backup serialized node-postgres Date
objects for timestamp WITHOUT zone. Inserting ISO text as wall time shifted7hours.
Harness now requires the backup's original Node timezone and rehydrates Date
parameters; rerun with Asia/Saigon passed all rows. This does not rewrite existing
backups or game data. v1 requires known original timezone; do not assume portable
restore across timezones or restore over the live DB. No private rows/secrets are
included in the public evidence report.
