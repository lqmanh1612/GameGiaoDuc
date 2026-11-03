# Story 007 — Scoped reports and Admin operations
Status: Done — scoped technical acceptance2026-11-01. Story006 gates passed;
user-approved ADR0009 activated. Standard/Guided, QAstandard, reviewlean self-review.
Last Updated2026-11-01. Type Integration/UI, Estimate L. Standard/Guided.
GDD v2 §§2,11, LP11/16. ADR0002 auth and0004 history remain binding.
AC1: Teacher statistics from COMPLETED sessions/submissions for owned content only:
distinct learners, completions, pass count, accuracy by Level/mode/QuizSet.
AC2: Admin users/roles/active flags/moderation with server authorization; never expose
hashes/session secrets; define last-active-Admin protection before account edits.
AC3: Student only personal history, Teacher other-owner403, true3user/3level dataset
matches DB; UI loading/empty/error verified. No classrooms/multiplayer/CSV.
AC4: Account/revoke behavior follows approved policy; no new authentication transport.
Schema or unapproved policy changes need concrete ADR and approval before writes.
Plan: Backend scoped report/admin routers; existing cms ownership helpers accept
an explicit server-derived Admin actor without weakening Teacher checks. Admin
global CMS reads/edits preserve existing owner IDs. Add bounded create/update
account DTOs, transaction-locked active Admin protection and same-transaction
target auth_sessions revocation. Existing content statuses implement archive-only
moderation; no new schema. Inactive/role changes never erase game history.
CMS separate Teacher Reports and Admin Users/Moderation/System Dashboard panels;
read-only metrics from stored COMPLETED snapshots, labeled mean vs weighted
accuracy and per-revision difficulty with minimum5attempts. No raw secrets.
Test LP16 actual3user/3level dataset, Student/Teacher403, Admin global CMS,
concurrent role changes, no-self-lockout, inactive login and cookie revocation,
archive blocks new sessions but preserves active/history, browser loading/error.
Files planned: Backend/src/reporting.ts,admin.ts,cms.ts,app.ts; relevant tests;
CMS reports/admin components; local explicit Admin bootstrap CLI and docs.
Technical acceptance must distinguish authentication policy extension authorized
by ADR0009 from unchanged cookie transport, TTL, scoring and historical results.

Actual files: Backend/src/{admin,reporting,cms,app,learning-path}.ts;
Backend/tests/admin-reports.test.ts; scripts/{seed-admin,backup-before-admin,
verify-admin-browser,sync-openapi}.ts; CMS/{AdminPanel,ReportsPanel,src}.tsx/style.css;
architecture/API/setup docs. AC1–4 PASS:11backendgroups incl real3learners/3modes,
owned/global metrics, authorization/concurrency/revocation/archive; CMS strictTS/
build; actual browser loading/error/retry/account/role/active/moderation flows.
Evidence production/qa/evidence/dashboard-admin/report.md and browser-result.json.
No independent or human sign-off. Full MVP remains incomplete.
Run result: OBSERVED — scoped Dashboard/Admin technical acceptance complete.
