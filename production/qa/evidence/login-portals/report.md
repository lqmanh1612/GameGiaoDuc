# Login portal acceptance — PASS, 2026-11-25

User requested strict Student/Teacher/Admin login areas. ADR-0019 records the
explicit authorization and extends ADR-0002 without replacing cookie sessions.
No schema, passwords, roles, scoring, content or history migrations.

## Implemented

- Official forms send `portal` to the shared login API. Database role is checked
  under the user row lock after password/active checks and before regeneration.
  Mismatch returns403 LOGIN_PORTAL_MISMATCH; a previous authenticated or anonymous
  session is preserved. Invalid credentials still return401 without role disclosure.
- CMS prevents role-based auto-redirect from the wrong selected login area,
  including existing cookies, reload and hash/query navigation. Wrong-area CMS
  content is not fetched. Returning to the correct area hydrates its workspace.
  Pending action counting and canceled hydration guards prevent premature enable
  or stale workspace data while authentication/loading overlap.
- Unity sends STUDENT and rejects Teacher/Admin on Boot as well as credential
  login. Role denial has a specific title/body instead of a connection warning.
- Legacy API clients without a portal stay compatible and retain normal RBAC.
  This does not grant a role or relax any protected endpoint's permissions.

## Observed passes

- Backend `npm run build`; CMS build and TypeScript checks.
- `tests/login-portals.test.ts`:3×3 matrix, session fixation/logout, anonymous
  and existing session preservation, password/inactive/CSRF/invalid portal guards,
  legacy API compatibility and URL role parsing, including prototype-name inputs.
- `tests/account.test.ts` and `tests/https-proxy.test.ts`: password rotation,
  concurrent password changes, revocation, role restrictions, Origin/CSRF and
  approved proxy behavior retained.
- Actual Chromium CMS matrix:9 role/portal combinations. Six wrong combinations
  return403, remain on the same login route, show a visible error and leave
  `/auth/me` unauthenticated. Three correct combinations enter their destination.
  Six screenshots `cms-*-blocked-at-*.png`; cms-result.json.
- Existing-session cases for all3 roles: both wrong areas stay on their forms
  after reload without fetching CMS content; switching to the matched area resumes.
  Focused repeat confirms matched workspace API200 (cms-resume-result.json).
  Student default `/game/` navigation was verified separately from player startup.
- Production Windows build PASS, zero build errors. Actual native1024x720 player
  denied Teacher and Admin, kept the Student login, and then allowed Student to
  authenticate/load curriculum. See windows-observed.json and three JPG captures.
- Local API3100 restarted using the same source configuration and PostgreSQL.
  Anonymous cookie/CSRF continuity and new portal contract observed in
  api-restart.json. No migrate/seed against the application database was run.

## WebGL and release verification

- Production WebGL build PASS, zero build errors,66,708,549 bytes. Windows build
 140,966,239 bytes. Both use BuildOptions.None and the pinned6000.3.12f1 Editor.
 Student portal JSON and catalog bindings checked before each build.
- Actual WebGL canvas: Teacher/Admin credential login both return403 and display
 the correct role error. Student then logs in and loads curriculum. Screenshots
 webgl-TEACHER-blocked.png, webgl-ADMIN-blocked.png and webgl-student-allowed.png.
- Authenticated a Teacher in the same browser cookie jar, then reopened the game.
 `/auth/me` returned Teacher; the game showed Student login with a role error
 and did not load topics. See webgl-teacher-session-blocked.png and
 webgl-result.json. Browser JavaScript errors array was empty.
- An initial test-adapter assertion read an asynchronous response array too soon.
 It was replaced with awaiting the actual auth/me response body. The rerun passed
 without runtime changes or rebuilding either player.
- player-proof.json records exact hashes of the tested Windows/WebGL files.
 Runtime/CMS source stamp verified before promotion. `promote-login-portals.ps1`
 promoted that WebGL into Builds/ReleaseWebGL and retained the previous player
 at Builds/ReleaseWebGL-before-portals-20261125-095501.
- Live3100 verification: all5 WebGL core files, WASM MIME type and3 CMS bundle
 files match; fresh-browser Teacher form and Unity startup pass. The unchanged
 index template alone is not the build identity; WASM/data/framework hashes are
 verified as well. See promotion.json and live-smoke.json.
- Packaging selects RolePortals20261125/Windows. ValidateOnly passed206 files;
 no ZIP generated. QA3101 and its disposable database were removed/verified in
 cleanup.json. Main3100 remains available. Existing accounts/content/progress
 preserved; no application database migration or seed performed.

## Review and scope

Self-review: selected portal is only a constraint, never an authority for role.
The database role is checked before authentication state changes. Mismatched
cookies cannot cause CMS navigation, workspace fetch or Unity topic loading.
Password/active checks precede mismatch disclosure; invalid URL keys do not use
prototype properties. Cookie, CSRF, TTL, rate limits and protected API RBAC remain
unchanged. No independent security review or new gameplay acceptance is claimed.

Current players: Builds/RolePortals20261125/Windows/GameGiaoDuc.exe and
Builds/ReleaseWebGL. Refresh old browser tabs to load the new client bundle.
Legacy builds/unscoped API requests retain their old compatibility contract;
they are not evidence of the new portal policy. No required work remains for
this scoped fix. Other-machine, Internet and SMTP gates remain separate.

Run result: OBSERVED — API role matrix/session guards, CMS browser flows,
production Windows/WebGL auth, live served hashes and QA cleanup pass.

Private QA fixture stays under Backend/.runtime/login-portals.json; never share
credentials or raw Unity startup logs (may contain Hub access tokens). No ZIP,
commit, push or Internet publication performed in this task.
