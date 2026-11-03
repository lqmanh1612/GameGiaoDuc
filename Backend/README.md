# GameGiaoDuc Learning Path + Classic/TrueFalse API

Node.js 22+; Express + TypeScript; PostgreSQL 17; Prisma 6.19.3. Versions are
locked in package-lock.json. React Teacher CMS is implemented (see ../CMS/README.md); seed creates published demo
content and a random-password `demo` account without embedding credentials in Unity.

## Local Windows setup

For this already-installed handoff, run `pwsh -File scripts/start-local.ps1`
from Backend to start/reuse local PostgreSQL and the API in background. The
script applies pending migrations and idempotent seed, checks API readiness,
and stores process IDs/logs in .runtime. It never prints passwords. Then open
`../Builds/TrueFalseWindows/GameGiaoDuc.exe`. First-time installation steps follow.

Run in `C:\GameTTS\GameGiaoDuc\Backend`:

```powershell
npm.cmd ci
npm.cmd run dev:setup
npm.cmd run generate
pwsh -File scripts/start-local.ps1
```

The startup helper runs PostgreSQL/API in background, migrations and idempotent seed.
For verification in the same Backend directory:

```powershell
npm.cmd run build
npm.cmd test
```

Database binds `127.0.0.1:55432`, API binds `127.0.0.1:3100`. Database files and
generated secrets live in `.runtime/` and are gitignored. Read `DEMO_USERNAME`
and `DEMO_PASSWORD` locally in `.runtime/config.json`; never commit or share
that file. Re-running setup/seed preserves existing credentials, revisions and results.
When using the foreground dev:database/start commands, Ctrl+C stops that service.
The startup helper uses background services; closing its terminal does not stop them. UTF-8 is explicit so Windows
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

## Team onboarding and CMS
Copy source/lockfiles, not node_modules or Backend/.runtime. Each developer generates
private credentials and a separate persistent database. CMS-authored content on
another developer machine is not automatically transferred by source control.
Build CMS with npm ci then npm run build in CMS; seed-teacher.ts in Backend
creates a local Teacher (credentials only in .runtime/config.json). Open /cms/.
The development server reads process environment or .runtime/config.json; it does
not auto-load .env. See .env.example for documented process-variable names.
Packages/manifest.json currently references MCP at file:D:/UnityMCP/...; a new
machine needs that tool path installed or an agreed portable package reference.
Do not silently remove/upgrade the package or Unity version.

Current continuation2026-11-01: True/False uses the same question option DTO and
cookie/scoring/snapshot contract. Latest TF-capable Windows output is
Builds/TrueFalseWindows/GameGiaoDuc.exe. Older Windows builds only support
Classic and remain historical evidence. WebGL TF readiness recorded separately
in production/qa/evidence/true-false/report.md; build success alone is not runtime QA.

TF verification completed2026-11-01: Windows/WebGL actual runtime, typecheck/API
7testgroups,31UnityUIchecks; see linked evidence. Normal /game/ now includes
Classic+TF. This paragraph records the TF checkpoint; Matching supersedes it below.

Matching accepted2026-11-01 under ADR0008. Latest Windows build:
Builds/MatchingWindows/GameGiaoDuc.exe; current /game/ WebGL supports all3modes.
CMS can publish3–6pair boards and5board Matching Levels.43UnityUIchecks,
10backendgroups, Windows/WebGL runtime and shared history verified; see
production/qa/evidence/matching/report.md. Old Windows/backup WebGL builds are
historical and do not support Matching. Dashboard/Admin subsequently passed scoped
technical acceptance under ADR0009; see dashboard-admin/report.md. User retained
the current CMS and deferred ADR0010/Story009 authoring extensions to backlog.
No TopicDraft/UnitDraft migration was applied. Final delivery/human acceptance
remains separate.

Portable package update: MCP9.6.1-beta.3 is embedded at
Packages/com.coplaydev.unity-mcp with MIT license; packages-lock resolves embedded.
This supersedes the D:/UnityMCP setup warning above. Post-packaging Unity compile/
MCP reconnect remains unverified because explicit refresh did not execute after
automatic approval review failed from usage limits. See docs/third-party-mcp.md.

Build storage2026-11-01: all existing builds moved to
D:/GameTTS/GameGiaoDuc/Builds and C:/GameTTS/GameGiaoDuc/Builds retained as a
directory junction. config.webRoot and localhost:3100/game/ remain unchanged;
HTTP loader checksum and WASM availability verified after moving. Future Unity
outputs under Builds also reach D; Library/Temp compilation storage stays on C.
See docs/build-storage.md and production/qa/evidence/build-storage/.
