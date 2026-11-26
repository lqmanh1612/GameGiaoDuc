# GameGiaoDuc — Agent Instructions

## Scope and workspace boundaries

This is an educational game built with Unity and C#, targeting WebGL and Desktop.
The project root is `C:\GameTTS\GameGiaoDuc`. Resolve all project-relative paths
in this document against that directory, even when the shell starts elsewhere.

- Keep all game source, backend and CMS source, tests, assets, and generated
  project documents inside this project root. Build-output storage has the explicit
  user-authorized exception below; do not move source or documents with it.
- Treat `C:\GameTTS\claude-code-game-studios` as an external, read-only CCGS
  framework reference. Never edit, configure, install into, or generate outputs
  inside it. Do not run its setup, adoption, migration, or write-capable helpers
  against the framework checkout.
- Preserve existing user work. Do not change engine versions, dependencies, or
  project settings incidentally. Do not commit or publish without authorization.

## Product scope

### Build storage exception — user authorization2026-11-01
The user explicitly authorized moving builds to drive D to free C space.
Physical output root: `D:\GameTTS\GameGiaoDuc\Builds`. Local project path
`C:\GameTTS\GameGiaoDuc\Builds` is intended to remain a directory junction to
that root, preserving existing backend/menu/script paths. Verify actual link
state before file operations. This exception covers generated builds, including
retained older builds, and future writes through this junction. It does not
authorize moving/deleting Library, source, GDD, framework, database or documents.
Before moving/removing directories verify resolved paths; never recursively
delete Builds assuming it is an ordinary C directory. Storage migration evidence
is under production/qa/evidence/build-storage when completed.

Current source of truth: `C:/GameTTS/GDD/GDD_QuizLearningPath_v2_0.md`.
Preserve that external document. The initially authorized milestone was Learning Path plus Classic.
The user authorized ordered full MVP continuation2026-11-01 (see final section).
Complete each verified slice before implementing the next; Matching has an explicit
ADR approval gate. See ADR-0005 for additive data migration.
ADR-0002 remains authoritative for cookie sessions on Windows and WebGL; the
GDD's opaque Bearer proposal for Windows is NOT approved.

The MVP is single-player and includes:

- Classic Quiz: select an answer from multiple choices.
- True/False: answer a statement using two choices.
- Matching Pairs: match corresponding items and complete the set.
- Sequential level unlocking with saved completion and progression.
- Correct-answer points, speed bonuses, and combo scoring.
- A REST API, persistent database, and CMS for educational content management.
- A complete playable flow: level selection, instructions, gameplay, answer
  feedback, results, and progression to the next eligible level.

Multiplayer remains future scope; do not implement matchmaking, replication or
networked game rooms. The user subsequently authorized single-player Knowledge
Defense and Monster Brawl as practice extensions, integrated through ADR-0012.
ADR-0013 authorizes My Sets authoring, ADR-0014 account settings, ADR-0015 durable
practice history/reporting and ADR-0016 the reviewed HTTPS deployment topology.
ADR-0017 authorizes optional verified email, automatic password reset and Student
own-account settings. Manual Admin identity-verification recovery was rejected.
Practice remains separate from official scores/stars/unlocking. Client-reported
arcade outcomes are unverified context. Do not add a new minigame or change
scoring, progression, authentication or persisted contracts without authorization.

Do not invent settled requirements for learner age, curriculum, language,
authentication, hosting, backend stack, CMS product, scoring constants, pass
thresholds, or Desktop operating systems. Record assumptions and resolve these
when they affect the task. Do not block unrelated work on an unresolved choice.

## CCGS workflow compatibility

Look for compatible workflows under `.agents/skills` in this project and under
`C:\GameTTS\claude-code-game-studios\.agents\skills` in the reference checkout.
Read the relevant `SKILL.md` and its required references before using a workflow.
Compatible CCGS workflows were subsequently integrated in the reference
`.agents/skills` directory. Verify the actual SKILL.md and dependencies at use
time; do not claim an unavailable workflow ran successfully.

The reference `.claude/skills` contains Claude-specific workflow sources. These
may be read as documentation, but their slash commands, hooks, agent names, model
settings, shell helpers, and tool permissions are not automatically available in
this environment. Do not copy the framework wholesale or execute its embedded
commands blindly. Apply compatible steps manually when no compatible skill is
installed, and report the fallback. All output paths must stay under this project.
User instructions and this project's requirements take precedence over reference
defaults, including default engines and example game mechanics.

Use this CCGS-inspired sequence, scaled to the task:

1. **Inspect and establish context** (`project-stage-detect` / `start`): inspect
   existing assets, code, project settings, and any session checkpoint. Preserve
   the existing Unity project rather than initializing another one.
2. **Specify behavior** (`map-systems` / `design-system`, or `quick-design` for
   small changes): capture learning objectives, game rules, feedback, scoring,
   progression, content requirements, scope, and testable acceptance criteria.
3. **Define architecture** (`create-architecture` / `architecture-decision`):
   describe client, API, database, and CMS boundaries, contracts, persistence,
   failure behavior, and material technical decisions.
4. **Plan work** (`create-epics` / `create-stories` / `story-readiness`): create
   small verifiable stories with dependencies, acceptance criteria, affected
   files, and a validation plan. Check prerequisites before implementation.
5. **Implement** (`dev-story`): work through the authorized scope, maintain
   traceability to the story, and validate meaningful behavior as it is built.
6. **Review and verify** (`code-review` / `smoke-check` / `story-done`): verify
   acceptance criteria against actual evidence. Mark completion only when
   required checks pass; report blocked or untested criteria explicitly.

Routine fixes do not need a full suite of new documents. Use brief specs for
small changes and system designs for cross-system work. Do not add approval
round trips for reversible work already authorized by the user. Record major
scope or architecture decisions before dependent implementation.

## Project layout

Use existing conventions where present. For new project-owned content, prefer:

| Path | Purpose |
| --- | --- |
| `Assets/_Game/Scripts/` | Unity gameplay, presentation, and client integrations |
| `Assets/_Game/Scenes/`, `Prefabs/`, `UI/`, `Art/`, `Audio/`, `Data/` | Game assets under `Assets/_Game/` |
| `Assets/_Game/Tests/EditMode/`, `PlayMode/` | Unity tests under `Assets/_Game/Tests/` |
| `Backend/` | REST service, database schema, migrations, and backend tests |
| `CMS/` | CMS source or project-specific configuration and integration |
| `design/game-brief.md`, `design/gdd/`, `design/quick-specs/` | Product and system specifications |
| `docs/architecture/` | Architecture, API contracts, and decision records |
| `production/epics/` | Epics and implementation stories |
| `production/qa/evidence/` | Test reports, screenshots, and build verification |
| `production/session-state/active.md` | Current task, decisions, blockers, and next steps |
| `Builds/WebGL/`, `Builds/Desktop/` | Generated builds |

Create directories only when needed. Do not put authored files in `Library/`,
`Temp/`, `Logs/`, `obj/`, or generated IDE projects. Preserve Unity `.meta` files
and asset GUIDs when moving or renaming assets. Keep backend and CMS sources out
of `Assets/` so Unity does not import them.

## Architecture and implementation rules

### Unified student application — user authorization2026-11-26

All student UI and gameplay must run in Unity and share Windows/WebGL source.
Use the latest accepted UI/UX (current web chooser/covers, playful path, owl
feedback/milestones and expanded owl Defense); do not restore older UI. Teacher/
Admin CMS remains web. Student navigation must not use Application.OpenURL.
See ADR0021 and Story020. Existing auth/scoring/persistence approvals stay binding.

### Unity visual authoring — user requirement2026-11-23

The user requires Unity work to be visible and editable through Hierarchy.
For future Unity visual work, author persistent screens, HUD, menus, modals,
characters, environment and gameplay object templates as scene GameObjects or
prefabs. Scene-level layout must be inspectable before Play: keep screen roots
in the scene (inactive when appropriate), with clearly named children and
serialized Inspector references. Prefab children must be inspectable in Prefab
Mode; instantiate the relevant roots in scenes when scene-level preview is needed.
Do not construct a complete persistent visual interface solely in runtime code
or hide authored objects using HideInHierarchy. Preserve artist layout edits;
scripts bind data/events and control visibility rather than overwrite layout.

Dynamic API-driven lists, answer cards, enemies/projectiles and effects may
instantiate authored prefabs as needed. Their templates must be editable before
Play; live instances must appear under clearly named runtime parents in Play.
Do not fabricate live API content or persist transient game state into a scene
just to populate the editor Hierarchy. Provide clearly marked preview examples
when needed, excluded from gameplay. Scripts/data/assets remain in Project and
Inspector; CMS/backend are separate web/server components, not Unity GameObjects.

This requirement establishes the authoring convention, not evidence that all
existing scenes are converted. Inspect existing runtime-built UI before claiming
compliance; migrate incrementally, preserving prefab GUIDs and gameplay behavior,
and verify Edit Mode layout as well as runtime functionality.

- Before changing authentication, scoring, progression rules or persisted data
  contracts, read `docs/architecture/adr-index.md` and ADR-0001 through ADR-0006.
  Do not silently replace accepted decisions. A change requires a superseding
  ADR, impact/compatibility analysis and explicit user approval before code or
  schema changes. Preserve applied migrations and historical result snapshots.

- Use the Unity version pinned in `ProjectSettings/ProjectVersion.txt`
  (currently `6000.3.12f1`) and inspect the package manifest before adding tools.
- Separate reusable question evaluation, scoring, and progression logic from
  MonoBehaviours, UI, transport, and storage. Prefer testable plain C# logic.
- Share common session and results behavior across the three modes while keeping
  each mode's answer validation explicit. Avoid speculative abstraction for
  future modes or multiplayer.
- Store content and tuning as data rather than hardcoding questions or scoring
  constants in UI code. Use stable IDs and explicit content/schema versions.
- Define scoring precisely before implementation: base points, eligible timing
  window, bonus bounds, combo increase/cap/reset, incorrect answers, timeouts,
  retries, and Matching Pairs attempts. Make evaluation deterministic and prevent
  duplicate submissions from awarding points twice.
- Define level completion and pass rules separately from score. Unlock only the
  next eligible level after the required completion rule; preserve the first
  playable level, replay behavior, save/reload consistency, and reset semantics.
- Access backend data through a documented REST contract with DTOs, validation,
  consistent errors, bounded timeouts, and safe retry behavior. Keep the base URL
  configurable. Handle loading, empty content, invalid content, and service
  failures visibly without freezing gameplay.
- Unity clients must never connect directly to the database or contain database
  credentials, CMS admin tokens, or server secrets. Validate writes on the server
  and enforce authorization for CMS administration and publication.
- Keep drafts separate from published content. Validate required fields, answer
  correctness, pair integrity, IDs, and level order before publication. Keep
  database migrations and reproducible development seed data in the project.
- Treat WebGL as a target throughout development: use compatible asynchronous
  HTTP and persistence APIs, avoid unsupported native/threading assumptions, and
  verify CORS, HTTPS, browser storage, and deployment paths in a browser build.
- Use clear answer feedback, readable text, keyboard and pointer interaction,
  and feedback beyond color alone. Make instructional content reviewable by an
  educator; do not equate fast answers with learning mastery.

## Verification and handoff

- Test correct and incorrect answers for all modes; for Matching Pairs include
  mismatches, repeated selections, and completion.
- Test scoring boundaries, timeouts, combo reset/cap, and duplicate submissions.
- Test sequential unlocking, replay, failed levels, save/reload, and reset.
- Test API success and failure paths, content validation, persistence, migrations,
  and unauthorized CMS writes when those components are changed.
- Use EditMode tests for core rules and PlayMode/integration checks for gameplay
  and UI flows. Verify WebGL in a browser and Desktop on the selected OS targets
  before claiming release readiness. Editor success alone is insufficient.
- Run checks appropriate to the change. For documentation-only changes, verify
  paths, scope, consistency, and formatting; a Unity build is unnecessary.
- Record actual commands or tools, results, relevant evidence, and untested
  limitations. Never fabricate test passes, screenshots, or build success.
- For substantial work, update `production/session-state/active.md` so another
  session can resume. Report what changed, what was verified, and remaining work.

## Authorized minimum CMS — 2026-10-30
User accepted ADR-0006 and QuestionDraft/LevelDraft migration. Minimum Teacher
CMS content chain is authorized after scoped slice acceptance; full CMS,
TF/Matching and dashboards remain deferred. See CMS/README.md and Story004.

## MVP continuation authorized — 2026-11-01
User explicitly authorized this order: Windows validation/docs sync; CMS/Classic
technical acceptance; True/False; Matching ADR approval then implementation;
Dashboard/Admin; full MVP acceptance. Earlier scope deferrals are superseded for
this sequence. Authentication/scoring/data change control remains binding.
Do not call the full MVP complete before all evidence gates pass.
