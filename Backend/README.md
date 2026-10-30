# GameGiaoDuc Learning Path + Classic API

Node.js 22+; Express + TypeScript; PostgreSQL 17; Prisma 6.19.3. Versions are
locked in package-lock.json. React CMS is deferred; seed creates published demo
content and a random-password `demo` account without embedding credentials in Unity.

## Local Windows setup

For this already-installed handoff, run `pwsh -File scripts/start-local.ps1`
from Backend to start/reuse local PostgreSQL and the API in background. The
script applies pending migrations and idempotent seed, checks API readiness,
and stores process IDs/logs in .runtime. It never prints passwords. Then open
`../Builds/LearningPathWindows/GameGiaoDuc.exe`. First-time installation steps follow.

Run in `C:\GameTTS\GameGiaoDuc\Backend`:

```powershell
npm.cmd ci
npm.cmd run dev:setup
npm.cmd run generate
npm.cmd run dev:database
```

Keep the database terminal running. In another terminal:

```powershell
npx.cmd tsx scripts/migrate-local.ts
npm.cmd run seed
npm.cmd run build
npm.cmd test
npm.cmd start
```

Database binds `127.0.0.1:55432`, API binds `127.0.0.1:3100`. Database files and
generated secrets live in `.runtime/` and are gitignored. Read `DEMO_USERNAME`
and `DEMO_PASSWORD` locally in `.runtime/config.json`; never commit or share
that file. Re-running setup/seed preserves existing credentials, revisions and results.
Use Ctrl+C to stop the API and database gracefully. UTF-8 is explicit so Windows
locale cannot corrupt Vietnamese text. External PostgreSQL can instead be used
by setting `DATABASE_URL` and `SESSION_SECRET` in the process environment.

## Unity builds

Open the existing project using Unity `6000.3.12f1`.
Menu `GameGiaoDuc > Learning Path > Prepare Scene`, then `Build Windows` or `Build WebGL`.
If TMP resources import on first preparation, wait for import and run Prepare again.
These build helpers include only `Assets/_Game/Scenes/LearningPath.unity`, preserve
the existing SampleScene and restore temporary WebGL compression settings.
Install the matching WebGL Build Support module if absent. No engine upgrade.

- Windows: `Builds/LearningPathWindows/GameGiaoDuc.exe`, API URL shown on the login screen.
- WebGL: `http://localhost:3100/game/` after build; API serves the build same-origin.
- Development Windows smoke: pass `--path-smoke-credentials` with the absolute
  `.runtime/config.json` path and `--path-evidence` with the project's evidence
  directory. This uses the same Unity networking flow and saves a result JSON/PNG.
- Development browser harness uses the QA form beneath the game canvas and calls `SendMessage("LearningPath","SmokeLogin",json)`
  on its Unity instance, supplying only the demo username/password in memory.
  Neither harness exists in a non-development player. Credentials are never URL parameters.

All scores and persistence are server-owned. See
`../docs/architecture/openapi-learning-path.yaml`, `learning-path-data.md` and
ADRs 0002/0003/0005. The old VerticalSlice build is retained as historical
evidence and its client-selected mode request is incompatible with the v2 API.
This is a local development slice, not a production deployment.

## Dependency advisory

Zod was updated to 4.6.7 after audit. Prisma 6.19.3's CLI configuration dependency
`deepmerge-ts` still has a reported recursive-object stack-exhaustion advisory.
The API does not merge untrusted Prisma configuration. Do not apply a forced
Prisma major upgrade: review migration/config compatibility before production.
