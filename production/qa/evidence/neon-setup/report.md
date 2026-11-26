# Neon setup — 26/11/2026

Status: Postgres integration verified. Express/CMS/WebGL public hosting and real
SMTP are separate, unfinished deployment steps.

User explicitly selected org-silent-boat-83268415, tiny-surf-44690112, production,
Postgres only. CLI9.10.0 installed; browser sign-in completed by user. init wrote
.neon, neon.ts, root package/lockfile and installed Neon agent tooling. Config plan
and deploy both reported "No changes — branch production already matches the policy"
and "Utilized services: Postgres". Five env vars pulled into ignored .env.local;
the Functions hostname suffix is metadata, not an enabled Function service.

Existing Prisma6/pg preserved; no auth provider/driver/schema rewrite. Local runner
loads pooled DATABASE_URL; manual migration uses DATABASE_URL_UNPOOLED and verifies
the selected branch. Existing localhost database settings remain unchanged.
Root npm run build builds Backend and CMS. npm start runs the Neon profile on3102.

## Actual evidence

- Root npm run build exit0: Backend tsc --noEmit, CMS node build.mjs.
- Initial destination: publicTables0, PostgreSQL18.7 (workstation17 unchanged).
- Seven committed Prisma migrations rehearsed on a separate Neon QA branch,
  then applied to production: "All migrations have been successfully applied".
- Full suite on QA:22/24 passed. The first interrupted attempt left QA Admins,
  causing first-Admin test failure on reuse. Email failure assertion raced the
  asynchronous revocation write. See full-suite-summary.txt; not a24/24 full run.
- Two regression cases rerun on a fresh QA database:2/2 passed, fail0. Changed
  only the email test to wait, with a10s bound, for persisted background revocation;
  authentication/recovery policy and production application logic are unchanged.
  See regressions-summary.txt. First-Admin concurrency and existing-user protection
  passed without weakening the test or clearing shared production accounts.
- Real HTTP/API/Prisma flow passed: teacher register/login, CMS question create/
  publish, revision read, session and content retained after API restart, logout.
  See flow.json. This fixture ran only on the disposable QA branch.
- Live localhost3102: API /api/v1/health200 and /game/200; seven production migrations.
  Pooled/direct endpoints agree. One existing production user was observed and
  preserved; it matches neither this setup's proof-account nor seed-account marker.
  A prior audit wrongly assumed user count must remain0; corrected to verify the
  migration count and preserve existing users rather than delete any account.
- Root .env.local, node_modules and private QA URLs confirmed ignored by Git.
- QA branch br-damp-tree-bidrqcql deleted after evidence capture. No demo seed
  or local database import was run on production. No commit/push/public release.

The initial120s cloud test timeout was too short; with300s per test the Admin
reporting case passed in233s. Full suite took756s; these timings reflect live
database round trips. SMTP failure uses the injected fake sender and does not
prove email delivery. Unity browser gameplay was not replayed on Neon this turn;
API tests covered the existing three official and five practice modes.

## Use and next step

See deployment/neon/README.md. App: http://localhost:3102/game/, staff CMS:/cms/.
Use a separate browser profile from3100 because cookies are host scoped.
Render deployment still needs packaging of the verified WebGL, the reviewed ingress
proxy configuration and public end-to-end acceptance. neon deploy provisions Neon
services; it does not publish the current Express/Unity application to the Internet.
