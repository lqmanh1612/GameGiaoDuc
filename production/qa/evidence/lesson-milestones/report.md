# Lesson encouragement acceptance — PASS, 2026-11-25

Approved scope: design/quick-specs/lesson-milestones.md and approved preview.
The new milestone subtitle is “Bạn đang làm rất tốt!”. Presentation changes
only; no scoring, progression, API, authentication or database contract changes.
The external GDD/framework were not changed. CCGS Standard/Guided; small-change
spec and direct implementation/self-review, no claim of an independent review.

## Verified

- Unity 6000.3.12f1: 26 new deterministic/controller/presentation assertions,
  plus 51 existing button callbacks and authored-Hierarchy regression pass.
  See checks.txt and checks.log; source revision/hashes in source-stamp.json.
- New prefab and inactive scene root expose owl, effects, text, progress,
  three-correct badge, halfway dots and Continue before Play. The authoring
  command does not overwrite an existing authored layout.
- Production Windows build succeeded with zero errors. Actual native game,
  1024x720 client, API3101/disposable QA database: Classic completed 10/10,
  100%, 3 stars, 1633 points. Both milestones appeared once, after feedback.
  The final question led directly to normal results. Native TF/Matching were
  not replayed in this task; shared UI/controller checks cover their binding,
  and actual WebGL verification covers all three modes separately.
- Native dwell: while the streak screen was displayed, database showed only
  items1–3 started/submitted; items4–10 had not started. Next opened question4
  with the full15 seconds. See windows-dwell-database.json and
  windows-next-full-timer.jpg. Reduced motion and double-click Continue checked.

Native screenshots: windows-streak.jpg, windows-halfway.jpg,
windows-reduced-motion.jpg and windows-result.jpg. windows-observed.json
records actual manual observation; database-snapshot.json confirms persistence.

## WebGL, persistence and release

Production WebGL build succeeded with zero build errors (66,707,753 bytes).
Low-memory batch: one job worker, DOTNET_PROCESSOR_COUNT=1, EMCC_CORES=1,
`LessonMilestoneBuild.WebGL`. Windows was built separately through
`LessonMilestoneBuild.Windows` (140,965,727 bytes). BuildOptions.None;
the QA credential form is absent from the production WebGL player.

Actual Chromium WebGL canvas at1280x1000 with the real QA API:

| Mode | Score | Accuracy | Stars | Milestones observed |
| --- | ---: | ---: | ---: | --- |
| Classic Quiz | 1612 | 90% | 3 | Three correct at item4; halfway at item5 |
| True/False | 1565 | 90% | 3 | Combined three correct/halfway at item5 |
| Matching | 2472 | 100% | 3 | Combined three correct boards/halfway at board3/5 |

- Waited16.5seconds on the streak interlude, longer than a Classic question.
  No next-item request was made; its database startedAt/deadlineAt remained
  unset until dismissal. The next item received its full configured time.
- Dropped a submission response after server commit. Retry reconciled through
  session state; exactly one submission and one streak interlude were observed.
- Failed the next-item GET after dismissing halfway. Retry opened the next item
  without repeating the interlude. Duplicate-click cases requested only one item.
- Each mode reached the normal results screen; no JavaScript/Unity reference
  errors observed. Screenshots reviewed for wording, layout and combined state.
- Database proof: four completed sessions,35 submissions across Windows/WebGL.
  Each saved score equals the sum of its submission awards; no extra reward
  writes. See player-proof.json and database-snapshot.json.

One initial browser automation attempt clicked below Continue (y663 instead of
y631). Its screenshot/JSON are retained as webgl-coordinate-first-pass.*; its
incomplete session is excluded from acceptance. The corrected adapter passed
without changing the runtime or rebuilding either player.

`scripts/promote-lesson-milestones.ps1` verified hashes and promoted the tested
WebGL to Builds/ReleaseWebGL. The previous player remains at
Builds/ReleaseWebGL-before-milestones-20261125-003338. Live API3100 verified all5
core file hashes, WASM content type and fresh-browser1280x720 bootstrap. See
promotion.json and live-smoke.json. Previous Windows hashes remain unchanged;
runtime/prefab/scene source hashes stayed stable through both builds.

Packaging default selects LessonMilestones20261124/Windows. Command
`scripts/package-players.ps1 -Name GameGiaoDuc-milestones-20261125 -ValidateOnly`
passed206 files. No ZIP generated. Final integrity in final-integrity.json.
QA3101 stopped and its disposable database was removed/verified (cleanup.json).
API3100/application content and progress were preserved.

## Review and scope

Self-review found no blocking defects in the scoped runtime/authoring change.
Engine APIs compiled and actual Windows/WebGL players ran. No persisted ADR
contracts were changed. Editor tests exercise duplicate/gap/reset/final-item
boundaries and actual controller/view hooks, rather than only visual labels.
No independent reviewer or performance benchmark is claimed.

This adds encouragement to official Unity Learning Path lessons only. Arcade
practice experiences, hosting, SMTP and other-machine acceptance are separate.
Remaining work for this UI change: none within the verified scope above.

Run result: OBSERVED — authored UI, production builds, both-platform play,
three-mode WebGL, network recovery, persistence, live hashes and QA cleanup pass.

Do not share private fixtures in Backend/.runtime. Unity startup logs may contain
Hub access tokens; raw logs are local diagnostics, not distributable evidence.
No ZIP, commit, push or Internet publication performed by this task.
