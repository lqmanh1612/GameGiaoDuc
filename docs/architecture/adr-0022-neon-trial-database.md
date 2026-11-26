# ADR0022 — Neon Postgres trial integration

Status: Accepted for the limited database setup explicitly requested by the user
on2026-11-26. Does not authorize a new Render proxy/security policy.

The user selected org-silent-boat-83268415/project tiny-surf-44690112/production,
services postgres, and requested CLI init/deploy, env wiring and end-to-end proof.
For this trial, use Neon hosted PostgreSQL with the existing Prisma6 and pg stack.
This replaces ADR0016's host-local database assumption only for the Neon trial;
existing cookie/CSRF/TTL/roles/scoring, immutable revisions and migrations remain.
No Better Auth, Functions, Storage, Realtime, AI Gateway or client database access.

Load ignored root .env.local explicitly through the local npm start profile.
Runtime uses pooled DATABASE_URL, migrations use direct DATABASE_URL_UNPOOLED.
Preserve TLS validation. Cloud credentials remain backend/CLI only. Destination
Postgres18.7 was observed, not an upgrade of local17 or the Prisma package pin.
Use committed migrations, rehearse on isolated QA branches, preserve shared data.

The current local integration runs separately on3102; normal3100 retains its
database. Shared users/content are not implicitly copied or seeded. The existing
loopback HTTPS proxy restriction remains in force for any production server.
Render ingress/public hosting requires its own concrete review before changes.

Evidence: production/qa/evidence/neon-setup/report.md. Local cloud tests are not
proof of SMTP delivery, public HTTPS ingress or hosted Unity browser acceptance.
