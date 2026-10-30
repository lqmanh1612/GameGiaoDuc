# Learning Path + Classic QA — 2026-10-29

Status: in progress. This is a development slice, not full MVP acceptance.

## Verified
- TypeScript `npm run build`: pass.
- `npm test`: 4 groups, 4 pass, 0 fail (real PostgreSQL plus scoring units).
- 5/10 fails even with >500 points; 6/10 passes and unlocks across Units.
- Replay preserves best/unlocks; forged locked-level request 403, client mode
  rejected 400, insufficient questions 422, draft levels hidden.
- Active session content/rules/keys unchanged after new LevelRevision publication.
- Current question DTO excludes keys/explanation; feedback reveals them after submit.
- Concurrent duplicate submit/finish and deadline boundaries covered by integration tests.
- Auth absolute expiry (8h), PostgreSQL idle expiry, logout tested in integration.
- Additive migration preserved preexisting 3 sessions and 9 submissions exactly;
  comparison performed before subsequent QA attempts. Baseline history-before.json.
- OpenAPI YAML parses as 3.0.3 with 16 implemented paths.
- Windows actual UnityWebRequest cookie login/authenticated/expiry/relogin/logout:
  all true in windows-visible/windows-auth.json, no Bearer workaround.
- Windows result bc59665b-9372-4430-ae4c-ed6c5a757ca2 verified against PostgreSQL:
  298 points, 2/10 correct, 20%, zero stars, 10 submissions. This smoke deliberately
  selects the first choice each time; passing threshold is tested separately.
- Visible Windows screenshots path/detail/question/feedback/results/history/login
  captured at 1366x768. Inspected path/question; Vietnamese renders correctly.

## Evidence and caveats
- windows-visible/ contains the real rendered run; windows-visible.log contains
  LP_SMOKE_RESULT and LP_AUTH_PROOF. The older windows/ PNGs are BLACK because
  the first launch was hidden; they are not valid UI proof.
- Player expiry fixture changes only demo auth_sessions.expire in the local DB,
  then the actual player checks 401, re-login, logout and another 401. No bypass
  endpoint or alternative auth implementation was added.
- The initial WebGL build summary says Succeeded errors=2, but no output existed.
  Editor.log reports WebGL target unsupported in postprocessing after installing
  the module without restarting Editor. This is NOT a passing build.
- Latest UI polish and layout QA are pending new build/runtime validation.
- Full CMS creation/teacher ownership acceptance LP-01/11, TF/Matching LP-02/09/20,
  dashboard LP-16 and production hosting are outside this milestone.
- Standard/lean workflow: sequential self-review; no independent reviewer.

## Batch build continuation
The old Editor process did not exit despite UI/MCP restart attempts. After saving
LearningPath, the confirmed GameGiaoDuc Editor PID was stopped and Unity was
started fresh in batch mode. Current log: webgl-build.log in this evidence folder.
Use LearningPathBuild.BatchWebGL / BatchWindows for synchronous official CLI builds;
menu builds queue work to avoid repeated MCP timeout retries. No other Unity
project was stopped. Final runtime status must be appended after validation.

## User-approved interim Windows handoff — 2026-10-29
User chose “Tạm bàn giao Windows”. Stop WebGL build/runtime work for this handoff.
Deliver Builds/LearningPathWindows/ as a complete folder; launch GameGiaoDuc.exe.
Verified executable predates the latest lock icon/title/sprite/layout-QA polish;
those source changes are retained but not claimed as verified player behavior.
Windows runtime evidence is windows-visible/, not the black windows/ screenshots.
WebGL has no verified output/browser/auth pass. Story remains Not Done.
Resume later with Editor closed, batch build, latest layout QA and browser cookie
login/authenticated API/expiry/logout. No authentication redesign is authorized.

## Latest Windows validation — 2026-10-29
New Windows assembly built 11:21 local. MCP build job build-5fa72c0bf1 succeeded;
summary counted 7 errors and 491 warnings; transport disposed-NetworkStream errors
occurred during build. Do not report zero errors. Actual latest player ran.
layout-latest/: 12 nodes top/bottom/disabled detail and long Vietnamese question
captured. Bottom and long-question images inspected: nodes/text/answer buttons
render, lock icons and rounded panels correct. VietnameseMissing=0.
windows-final/: cookie login/authenticated/expired/relogin/logout all true.
Result b1c9d0a6-5d7e-4ef9-b8b4-cc4250674f58 verified in PostgreSQL: 298 points,
2/10 correct, 10 submissions. Windows QA player closed after evidence saved.
WebGL build job build-bdcfbc07ba running; status may time out during reload.

## Final scoped verification — 2026-10-29
Windows and WebGL latest development players have now both passed real cookie
login, authenticated API, PostgreSQL session expiry, re-login and logout.
See windows-final/windows-auth.json and webgl-auth.json (all booleans true).
WebGL result d4fff2ef-6c41-412d-a11b-4f0b63907b94 verified against PostgreSQL:
298 points, 2/10 correct, 10 submissions. verify-platform-history.ts confirms
same user and both Windows/WebGL results in the latest history query.
Browser console reported no runtime errors during this smoke. WebGL UI/history
render captured in webgl-history.png; qa.html is a local development harness,
normal entry is /game/. Credentials stayed in memory and password field cleared.
WebGL build job build-bdcfbc07ba succeeded, 118.41 MB, 788.69 seconds; report
counted 15 errors and 388 warnings during Editor/MCP transport activity. These
counts are not described as zero-error builds; actual output and runtime verified.
Windows build similarly counted 7 errors/491 warnings; transport failures occur
in Editor log. Production cleanup of Editor/tool warnings remains a follow-up.

Scoped story implementation and automated/integration/layout smoke are ready for
review. Full manual pointer/keyboard accessibility, network interruption/500 UX,
educator content approval and production HTTPS deployment remain separate QA;
no claim that the full GDD/MVP is Done. CMS/TF/Matching remain deferred.
