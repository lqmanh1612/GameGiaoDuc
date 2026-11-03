# Story007 — Dashboard/Admin technical acceptance

OBSERVED2026-11-01. Matching prerequisite passed before implementation; user
approved ADR0009 conditionally and activation was recorded. Standard/Guided,
QAstandard, lean sequential self-review. Director gates skipped under lean;
no independent reviewer/human sign-off claimed. Manual AGENTS closure because
compatible story-done is not installed. No external GDD/framework edits.

Backend11/11 test groups PASS,0fail9354.138ms, including all previous modes.
New admin-reports.test.ts uses real HTTP and PostgreSQL, not mocked metrics:
3students each complete3levels (Classic/TF/Matching) =9completed attempts,
3distinct learners,7passes,95/120correct units, weighted79.1667%, mean700/9%.
Groups by mode/Level/pinned QuizSet revision match; foreign Teacher sees0;
Student403; difficulty hidden at3samples and appears only at5completed attempts.
Question archive blocks new sessions while an already pinned active session
finishes and history remains. Admin edits/publishes Teacher content without
changing owner; Teacher foreign403. User create never returns hash; duplicate409,
72byte bound400, optimistic409, self-change409, concurrent mutual demotion leaves
one fixture Admin active and rejects the stale actor. Role/active changes revoke
target cookies; inactive login401; reactivation does not restore old session.
Test cleanup affects only new fixture UUIDs, never existing game data.

CMS strict TypeScript and esbuild PASS; Backend typecheck PASS. Browser test
verify-admin-browser.ts PASS: Teacher loading/500error/retry, owned reports,
Admin system dashboard, account creation with cleared password field, promotion
revokes old browser cookie, inactive revokes cookie, fresh login after reactivation,
self-edit controls disabled, archive only a new QA Topic. Browser pageErrors[].
03Teacher reports and07Admin users/moderation screenshots opened/inspected.
Teacher live data8completions/1learner with actual Classic/TF/Matching history;
the explicit3user/3level acceptance dataset is isolated integration data above.
QA browser account/Topic deleted after capture; local Admin remains for user use.

BeforeAdmin backup21tables SHA831b4642ad257210fa01b2341cad6cc0008341bb8582b6a8f0e6de4f3b432348.
No SQL migration/schema change. Existing auth cookie transport, CSRF and TTL
unchanged; revoke-on-change is the explicitly approved security extension.
Backend actual API restartedPID20016 with persistent PG; no database reset.
Explicit seed-admin.ts creates only a new local Admin and refuses overwrite/
promotion or production. Credentials only in private .runtime/config.json.

Self-review: current database actor checked after activeAdmin row locks on writes;
target optimistic check and cookie revocation in same transaction; SQL dynamic
identifier restricted to closed Zod enum, values parameterized. Public user/report
DTOs omit hashes/sessions/keys. Read-only reports use stored completed accuracy,
mode/revision references; Matching pair denominator distinct from board count.
No verified required defect found for Story007 scope. Reports scan local MVP data;
no high-volume performance benchmark or durable monitoring claim. Basic error
counters label process start/reset. Admin archive can be restored through existing
publication checks; it is not a separate permanent moderation-lock state.

Full GDD/MVP delivery still needs separate assessment: Topic/Unit published
metadata draft design was explicitly deferred by ADR0006; authoring conveniences,
portable Unity package setup, full delivery video and external educator/usability
review are not proved by this feature gate.
Run result: OBSERVED — scoped Teacher Reports/Admin operations verified.
