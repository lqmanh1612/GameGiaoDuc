# CMS set removal —2026-11-25

User authorized Teacher/Admin set deletion. Implemented as existing ARCHIVED
policy, not physical deletion; no backend/schema/auth/scoring change or migration.
CMS shared editor/card controls, Admin advanced Quiz Set action, title/unsaved
confirmation, disabled busy/archived controls, readable deleted state and retry.

Validation: CMS TypeScript/build PASS. Focused disposable browser/API QA PASS:
Teacher own draft/shared set, editor unsaved confirmation, cancel writes nothing,
503 preserves row/retry, other Teacher/Student forbidden, Admin curriculum and
other-owner moderation, revision IDs/membership/answers unchanged, historical
summaries readable, new runs blocked, active practice submissions403 under existing
access policy,390px no overflow. Screenshots visually checked. QA stopped/DB dropped.
See result.json/browser/checks.json/screenshots. No live user sets were deleted.

Initial test expectations were corrected for PracticeAnswer's itemId key and
current practice-access revocation policy; menu selector was made unambiguous.
No policy or backend change made to satisfy tests. Official snapshot continuation
uses existing ADR0009; practice continuation is blocked by ADR0015 current access.

My Sets hides archived sets; Admin advanced shows archived records for validated
restore. Topics/Levels/shared questions and their references are retained. Linked
lessons cannot start new attempts until source is restored/replaced, as before.
Compiled CMS is served from dist; no API restart or Unity rebuild necessary.
Live HTML/JS/CSS hashes match compiled dist and API health200; see live-proof.json.
