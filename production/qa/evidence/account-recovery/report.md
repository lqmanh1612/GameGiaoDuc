# ADR0017 email recovery — 22/11/2026

The user explicitly approved the EMAIL revision. Manual Admin verification was
rejected and not implemented. Optional verified email enables automatic recovery;
Student own Settings added. Cookies/CSRF/TTL and gameplay scoring remain unchanged.
User confirmed NO SMTP; prepare configuration only for real delivery.

## AC evidence

1. migration-rehearsal.json: full29-table backup restored to an isolated database,
   every old row compared. Two new User columns remain null; one empty EmailToken
   table added. migration-applied-local.json:28 old application tables unchanged,
   one migration metadata row added. Backup is private under Backend/.runtime.
2. email-recovery.test.ts: server-side one-use hashed token, explicit POST verify,
   email uniqueness, invalid/expired/replayed token and CSRF rejection. No GET
   consumes a token. Public request response same for missing/known accounts;
   SMTP delivery runs asynchronously and response uses a150ms floor, not a claim
   of constant-time behavior. Rate/cooldown restrictions applied by the app.
3. Two simultaneous redeems yield one success; reset invalidates old password and
   all sessions. Password/role/status changes revoke tokens. SMTP send failure
   revokes its token without changing verified email/password or academic results.
4. browser-result.json: legacy Student adds email via current password, verifies,
   requests recovery, resets and logs in with new password. Token removed from
   fragment before screenshot. Settings and recovery mobile layout inspected.
   QA mailbox is private, contains synthetic addresses, and is removed by helper.

Commands: verify-completion.mjs default backend suite, --email-browser,
--student-flow, --practice-browser. Backend/CMS builds and strict CMS TypeScript
pass. sync-openapi.ts validates72 real Express paths. Original migration SQL and
GDD/framework untouched. Runtime/API changes require no Unity player rebuild.
Final backend suite:19/19 pass; log copied to backend-tests.log in this directory.
Five extra concurrency runs pass. Latest email browser includes forgot-mobile.png.
Entry/login regression also passed after these changes. local-smoke.json confirms
the restarted3100 app/static pages and public reset CSRF guard. source-hashes.json
records changed code/docs SHA256 and Git baseline without committing/pushing.

## Self-review and limits

CCGS code-review method: read actual API/data/UI boundaries and Accepted ADRs;
no independent sign-off. Fixed misleading sent-success after concurrent password/
role change by returning ACCOUNT_CHANGED. Added CSRF refresh for logged-out
recovery requests and reset UI state for a newly opened email link.

One early concurrency assertion failed before diagnostic status details were
added; not reproduced by subsequent full-suite passes or five additional fresh
process runs (concurrency-result.json). Do not label that early failed run a pass.
The safe diagnostic remains to identify response status/code if it recurs.

SMTP production, DNS, mailbox delivery/spam and Linux TLS remain NOT VERIFIED.
There is no durable outbound-email retry queue; a process exit while sending can
require resend. No guarantee of account recovery before email verification.

npm audit reports4 high findings in the existing Prisma CLI dependency chain,
not Nodemailer. No forced major upgrade was performed. Dependency remediation
requires separate evaluation before public release. SMTP setup is documented in
docs/account-recovery.md using the official Nodemailer SMTP reference.

Run result: OBSERVED — local API/browser behavior with private mail capture;
NOT VERIFIED — real SMTP delivery and public deployment.
