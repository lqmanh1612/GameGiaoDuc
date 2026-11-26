# Neon Postgres — local integration

Selected by user: org-silent-boat-83268415 / tiny-surf-44690112 / production.
Only Postgres is used. neon.ts has auth disabled; no Functions, Storage, AI Gateway,
Realtime or Data API is enabled. Existing Express/Prisma6/pg/session contracts remain.

From the GameGiaoDuc root:

```powershell
neon login
neon deploy
npm ci
npm run build
npm run db:migrate:neon
npm start
```

Review the Neon plan/selected target before deploying, especially after changing
neon.ts. The migration command uses the direct DATABASE_URL_UNPOOLED and only
applies committed migrations. Never use db push, migrate reset, or dev seed on
the shared branch. Back up a populated branch and rehearse on a child branch first.

CLI puts credentials in the root .env.local, which is ignored by Git. npm start
explicitly loads that file for the backend; app queries use pooled DATABASE_URL.
The existing local .runtime database configuration is kept unchanged. This local
profile defaults to http://localhost:3102/game/ (CMS at /cms/), with a different
port/origin from the regular localhost:3100 application. Avoid concurrent sessions
on these two ports in the same browser profile: browser cookies are host scoped.
Use an isolated browser profile for tests. No database credentials go into Unity.

An empty initialized database has no Admin, teacher questions or published lessons.
Create the first Admin with Backend/scripts/bootstrap-first-admin.ts using a private
environment file and the direct database connection. Do not expose that file, run
the demo seed on the shared branch, or copy workstation accounts there implicitly.

The initial cloud endpoint reports PostgreSQL18.7; the workstation remains17.
No engine/schema version or driver upgrade is introduced. Compatibility results
are recorded in production/qa/evidence/neon-setup/report.md when available.

This connects the application to Neon; neon deploy does not publish the Express,
CMS or Unity WebGL application. Render hosting is a separate step: current server
and ADR0016 still require a reviewed loopback proxy. Do not set trust proxy=true
or bind the existing API publicly to bypass that policy. Real SMTP stays deferred.
