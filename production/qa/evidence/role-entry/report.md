# Story010 — Role entry verification

Technical verification complete2026-11-03. Scope is navigation and guidance for existing roles, not
new registration/classroom features. Accepted cookie sessions, CSRF, authorization,
scoring, progression, schema and history remain unchanged.

## Completed checks

- CMS strict TypeScript check/build passed. Backend regression11groups passed.
- `verify-role-entry.ts`: public three-role entry,390px without horizontal
  overflow, Teacher using Admin choice stays Teacher, Admin starts with accounts,
  Student gets a game link and no protected CMS, no browser page errors.
- Unity refreshed source and Play Mode prefab interaction checks:51PASS. Includes
  empty username, Teacher/Admin URLs, advanced connection control, nonHTTP URL
  rejection and existing gameplay/modal/retry callbacks.
- Windows build `build-2617cac0b5` succeeded218.19s,195.66MB. Build summary reports
  10errors/497warnings despite Success; this is not a zero-error build claim.
  Unity build log explicitly reports Success. MCP disconnect/network-stream
  errors occur during main-thread builds and cause status-request timeouts.
  `windows-build-diagnostics.txt` records the10 matching MCP client-handler
  disposed-stream errors during the successful Windows build.
- Native layout screenshot inspected: three role areas, Student fields/help,
  Teacher/Admin buttons and Windows connection control all fit1280×720.
- Native Classic smoke:10/10,1840score,10stored submissions verified PostgreSQL.
  Cookie login/authenticated/idle-expiry/relogin/logout all true. Existing private
  acceptance QA account used; no demo password recorded in evidence.
- QA TypeScript scripts typechecked. `backend-compatibility.json` confirms only
  backend change is the root navigation redirect; handlers unchanged.

## WebGL verification

- WebGL build `build-8c71654f37` succeeded511.29s,118.48MB. Summary reports23errors/
  381warnings despite Success; diagnostics retained rather than claiming zero.
  Filtered log captures19MCP disposed-stream error messages; this does not fully
  account for all23summary errors. No C# compiler-error matches in that segment.
- `verify-role-entry-webgl.ts` PASS: actual canvas Teacher/Admin buttons open CMS
  popups with the expected portal hints and headings; Student login succeeds and
  authenticated topics load; browser page errors0. Screenshot visually inspected:
  three role areas fit and desktop connection controls/hint are hidden.
- New binaries are current at Builds/RoleEntryWindows/GameGiaoDuc.exe and
  Builds/WebGL, physically stored on D via the verified junction. BeforeRoleEntryWebGL
  and previous MatchingWindows remain available. No old acceptance proof replaced.

Evidence: cms-result.json,01–05screenshots,interaction-check.txt,
windows-layout/layout-00-role-login.png,windows-smoke/windows-auth.json and
windows-smoke/windows-result.json,webgl-result.json,06/07WebGLscreenshots. No user usability sign-off for this new UI is
invented; Story008's accepted build evidence remains historical and unchanged.
Other-machine setup remains deferred by explicit user exception. Story009 and
ADR0010 remain backlog. No external framework/GDD modifications.
