# Teacher CMS redesign — 2026-11-18

Implemented the requested sidebar layout with project branding: Create, My Sets,
History and Settings. Discover, Favorites, Homework and Play are absent. Class
management remains accessible through a secondary link so teachers can continue
creating classes and sharing sets. Admin and student workspaces remain separate.

My Sets reuses real authoring APIs, adds question-count covers, supports create,
search, open/edit and existing publication/sharing. Create focuses a new-set form.
Existing unsaved-change protection covers sidebar navigation and Create.

History lists each authored set, its question count, shared classes, official
completed attempts and weighted correct-answer percentage. Existing detailed
reports remain available. Empty results show no-data messaging rather than
invented scores. Under accepted ADR-0012, free practice remains temporary and
is not included. This limitation is visible in History. Persistence of practice
results still requires a separate design decision, not silently introduced here.

Settings displays own username, display name and teacher role. User approved
[ADR-0014](../../../../docs/architecture/adr-0014-teacher-account-settings-proposed.md).
Name/password edits now work through /api/v1/account. Username and role cannot
be edited. No User schema, email, subscription or school fields added. Password
change verifies current password, rotates bcrypt hash and revokes all sessions.
Concurrent login creation uses the same User row lock as password rotation to
prevent recreating a session from a password checked before rotation.

## Observed verification

- CMS esbuild and TypeScript checks passed.
- `Backend/scripts/verify-entry-access.mjs`: ENTRY_ACCESS_PASS, exit 0.
- Dedicated temporary QA database; all cleanup completed, real user DB untouched.
- Teacher login, absent menu items, History, Settings, profile save, password rotation, old-password failure, new-password login,
  second-session revocation, CSRF rejection and input boundaries,
  Create, persisted new set, return to list and search exercised in a browser.
- Desktop 1440×950 and mobile 390×844; mobile has no horizontal overflow.
- Student registration/home/class links and Admin login regression checks passed.
- No browser pageerror captured. Git diff whitespace check passed.
- Localhost:3100 app.js/app.css matched the newly built assets.
- Viewed desktop Settings and mobile My Sets screenshots; corrected cover width.

Evidence: [result.json](result.json), [My Sets](teacher-workspace.png),
[History](teacher-history.png), [Settings](teacher-settings.png),
[mobile My Sets](teacher-mobile.png).

Not verified in this change: new nonzero outcome aggregation fixtures, network
failure/retry, Windows or Unity gameplay. Backend reporting logic is unchanged.
Profile/password write functionality is implemented after explicit approval.

Backend TypeScript check passed. Existing 14 backend tests passed on an isolated
QA database. New account.test.ts also passed: own-account/role restrictions,
concurrent password rotation (one winner), all-session revocation and rate
limiting. QA databases removed. Initial broad tests attempted in restricted
sandbox failed to connect/listen; their hanging processes were stopped and the
isolated authorized rerun passed. Live API restarted; csrf endpoint 200, account
without login 401, CMS 200. Cookies and official scoring unchanged.
