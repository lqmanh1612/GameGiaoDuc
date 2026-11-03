# ADR-0009 — MVP Admin account and moderation policy

Status: ACCEPTED — 2026-11-01. User explicitly approved this ADR after Matching
passes verification. Prerequisite now evidenced in production/qa/evidence/matching/
report.md and platform-proof.json (Windows/WebGL). Filename retained for links.
Depends on ADR0002/0004/0005/0006 and Matching technical acceptance.
Scope: GDD v2 §§2,7,11,14; Story007. No classroom, registration, password recovery,
hard deletion, ownership transfer or authentication transport replacement.

## Accepted decision

Keep cookie sessions, CSRF, TTL, bcrypt, published revisions and historical results.
Admin may create an account with username, displayName, initial password and an
explicit STUDENT/TEACHER/ADMIN role. Existing account names cannot be overwritten.
Initial password is at least12 characters and at most72 UTF-8 bytes (bcrypt bound),
hashed with cost12; never return/log hashes or credentials. No public registration.
Only Admin may list users or change another account's role/isActive. No password
reset endpoint in this MVP. Admin creation is a privileged operation, never Teacher.

Disallow self-deactivation and self-role-change in this UI/API. Serialize changes
to active Admin rows and reject any operation leaving no active Admin. Read the
actor's current database role inside the transaction; client role/owner fields
cannot authorize an operation. Same-origin CSRF remains required for all POSTs.

After a committed role/active change, revoke all target AuthSession rows in the
same PostgreSQL transaction. Reactivation does not revive those sessions. Require
a fresh login with unchanged credentials. This explicitly extends ADR0002's
security policy; cookie format, idle30m/absolute8h and Windows/WebGL transport stay
unchanged. Existing per-request user-active/role checks remain mandatory.
Requests authorized before an account-change transaction may already be in flight;
the MVP does not promise cancellation of already accepted gameplay writes.

Admin can inspect/edit/publish all owners' CMS content through server-authorized
CMS operations; newly created content belongs to the acting Admin. Do not transfer
ownership of existing content. Teacher remains restricted to own content, Student
to learner APIs. Hide content with existing ARCHIVED status; restore only a
previously published revision through validated publication rules. For safety,
moderation is archive-only in the first Admin UI; restoration uses existing
publish validation rather than a raw status toggle. No record deletion.
Topic/Unit/Level archive removes the corresponding published learner path; QuizSet
archive makes its Levels unavailable; Question archive blocks new sessions using
that revision. Existing active sessions keep snapshots and can finish; completed
history/bests/progress are never deleted or rescored. Existing unlock policy stays
unchanged; archived content can change which nodes are visible, not erase saves.

Bootstrap the first local Admin only through an explicit development CLI command,
creating a new account with a generated password saved in private .runtime. Never
promote/overwrite a pre-existing user, never expose a bootstrap HTTP endpoint,
never enable it implicitly at server startup. Production bootstrap is an operator
task with a supplied secret, not development credentials.

## Reports (read-only, no scoring change)

Teacher sees only sessions associated with owned Topics/Levels/QuizSets; Admin
sees global aggregates. Include only COMPLETED sessions for learner/completion/
pass/accuracy metrics. Distinct learners, completed attempts, passed attempts,
published content counts and groups by mode/Level/QuizSet are explicitly labeled.
Mean accuracy is the arithmetic mean of stored session accuracy; also show
weighted pair/question accuracy =100*sum(correctUnits)/sum(totalUnits), separately.
Never mix raw Matching board counts with question/pair denominators. Historical
session mode and pinned QuizSet revision determine grouping, not current Level mode.
Question difficulty is revision-specific, based on at least5 submitted attempts
in completed sessions; display sample size and mean pair accuracy for Matching.
No Student roster, answer keys, hashes or session secrets in reporting DTOs.
Basic API error counts are process-lifetime counters with start time, not a
durable monitoring guarantee. No new SQL table/migration is proposed.

## Impact, alternatives and approval

Additive protected API/UI, existing User role/isActive and content status fields;
no schema rewrite. Existing Administrator own-content restrictions are extended
to the GDD's global Admin permission. Revoke-on-change avoids stale privileged
sessions after demotion/reactivation; checking only current role permits old
cookies to resume after reactivation, so it is not the proposed policy.
Self-edit prohibition simplifies accidental lockout; another active Admin must
perform a change. No forced sign-out of other learners or reset of game progress.

Approval is required for new account/role/revocation policy under AGENTS.md and
ADR0002 Change Control. Verify Student/Teacher403, foreign-owner403 unchanged,
Admin global CMS access, concurrent last-Admin protection, inactive login401,
target cookies invalid after role/active changes, no secret leaks, archived
new-session rejection with active/history preservation, and LP16 real3-user/
3-Level data matching report aggregates. Do not claim full MVP acceptance here.
