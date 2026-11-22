# Story012 — Khôi phục tài khoản và Settings học sinh

Epic: learning-path-v2. Status: Ready for Review for local/capture scope;
real SMTP delivery NOT VERIFIED (user has no SMTP, chose configuration first).
Last Updated: 2026-11-22. Layer: API/Data/Presentation. Type: Integration.
Estimate: L. Manifest/TR registry: absent; direct user requirement trace.
Workflow/QA standard, automation guided, review lean; no independent gate claimed.

Source: docs/architecture/adr-0017-account-recovery-proposed.md and user request.
Governing ADR0017 email revision Accepted2026-11-22; ADR0002/0004/0009/0014 Accepted.
Legacy versions unversioned, read directly; stamps trusted-unverified. No manifest.
Engine Unity6000.3.12f1 unchanged; web/API work, engine risk N/A.

## Acceptance criteria

1. Rehearsed additive migration preserves all old application rows.
2. Optional email registration and authenticated current-password email updates;
   explicit single-use24h verification, email uniqueness, CSRF/cooldown/rate limits.
3. Reset valid code once, atomic concurrent guard and all-session revocation;
   expired/revoked/used/wrong codes fail generically and do not change results.
4. Forgot-password and Student own Settings UI have accessible error/retry/success;
   no secret in URL/log/evidence. Cookie/TTL/scoring unchanged.

Files: Prisma schema/migration202611220007, src/email-recovery.ts,account.ts,
registration.ts,admin.ts,app.ts; CMS/AccountRecovery.tsx,TeacherSettings.tsx,
StudentHome.tsx,EntryAccess.tsx,RegistrationForm.tsx,src.tsx; email recovery backend
and browser tests, SMTP templates, OpenAPI and documentation. No Unity source edit.
QA cases derive from ADR0017. Dependencies: accepted ADR0017. Real SMTP NOT VERIFIED;
local integration checks in production/qa/evidence/account-recovery. No independent
review claimed; lean gate skipped. See final report for actual AC evidence.

Observed: full-copy rehearsal29 tables and actual migration preserving28 old app
tables; backend19/19; five extra concurrency repetitions; browser email/reset and
Student settings at desktop/mobile. Source hashes and report identify evidence.
