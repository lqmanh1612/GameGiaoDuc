# Human acceptance checklist — Story008

Status: ACCEPTED BY USER — 2026-11-03, current MVP scope.
Reviewer: user in this chat; name and educator status not supplied.
Source: explicit response to the review question after report/video/checklist delivery:
“Đã xem/chơi, chấp nhận phạm vi MVP hiện tại”. This is user-attested review,
not an independent educator certification. AC4 user/usability sign-off recorded.
Separate-machine setup: user explicitly answered “Chưa kiểm tra trên máy khác”.
AC3 remains incomplete for this item; no waiver or successful run is inferred.

Subsequent explicit user request2026-11-03 authorizes temporarily skipping this
remaining test to proceed. Waiver is now recorded in acceptance-exception.md;
no successful run is claimed. User acceptance above remains valid.

Open mvp-demo.html in this folder to watch3original recordings: Teacher preview,
WebGL3-mode path, Teacher reports. This is a playlist, not uninterrupted video;
content was published through Teacher API before gameplay. Actual CMS write UI
was separately tested in earlier feature evidence. No simulated human approval.

Review on Windows (Builds/MatchingWindows/GameGiaoDuc.exe) and WebGL
(http://localhost:3100/game/). Use your normal local account or the dedicated
QA account in Backend/.runtime/mvp-acceptance.json; never share its password in
this checklist. QA Topic: MVP acceptance1793694375515 (IDs in content.json).

1. Read instructions and play Classic, True/False and Matching. Confirm labels,
   Vietnamese text and controls are readable; Matching edit/unpair behavior clear.
2. Try a wrong answer and a timeout. Confirm feedback/explanation and partial
   Matching timeout points make sense; do not mistake speed for learning mastery.
3. Return to path, relogin and switch clients; confirm saved stars/history persist.
4. Review questions/keys/explanations for educational correctness. Current content
   is QA/demo material, not a formally approved curriculum or age-targeted course.
5. Review Teacher reports and Admin behavior within accepted ADR0009. Current CMS
   is retained; ADR0010/Story009 authoring additions remain backlog.

Reply with platform(s), reviewer role, accepted/issues and concrete repro if any.
Separately, have a teammate follow root README from source/lockfiles with their
own database/config. Record Node/Unity versions and success/errors. Current
onboarding.json proves isolated installation on this machine only, not another
physical machine or fresh Unity dependency download/import.

No production HTTPS/hosting, multiplayer/Knowledge Defense or new CMS schema is
included in this local MVP acceptance. Project stage settings remain unchanged
until separately agreed; recorded technical progress does not edit them.
