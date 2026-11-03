# Story 004 — Minimum Teacher CMS
Status: Done (scoped technical acceptance) — 2026-11-01. Sequential self-review; no independent/human production sign-off.
Stack/auth/scoring: ADR-0001–0006; React/TS, Express/TS, Prisma/PostgreSQL,
cookie session/CSRF unchanged. No TF/Matching/admin reports.
AC: Teacher-only ownership, MCQ drafts/publish, quiz set pinning, Topic/Unit/Level
create/preview/publish, optimistic draft version409; student sees only published;
publish new level appears in Unity without rebuild; old session snapshots unchanged.
Backup: private Backend/.runtime/backups, consistent logical JSON table snapshot.
Migration202610300003 applied; protected game history verified unchanged.
Evidence: production/qa/evidence/minimum-cms/report.md and browser.json.
All listed ACs observed through API tests plus actual CMS/Unity WebGL UI.
6/6 backend test groups; frontend strict typecheck/build pass. WebGL CMS lesson
completed10/10,1838points saved. New CMS content on Windows not retested.

Files: Backend/src/cms.ts, errors.ts, app.ts, config.ts; prisma/schema.prisma;
prisma/migrations/202610300003_cms_drafts/migration.sql; tests/cms.test.ts;
scripts/backup-before-cms.ts, seed-teacher.ts, verify-cms-browser.ts; CMS/ source,
lockfile, build, styles, declarations and README; docs/architecture/cms-api.md,
ADR0006/index; AGENTS.md, .gitignore; story/checkpoint/evidence.
No changes to Unity gameplay/client source in this story.

Windows closure: production/qa/evidence/cms-classic-acceptance/report.md,
windows-visible screenshots and auth proof. Explicit user visible-window approval.
CMS lesson completed10/10 on Windows; same account/level/history as WebGL verified.
Initial black hidden screenshots not used as passing evidence.
