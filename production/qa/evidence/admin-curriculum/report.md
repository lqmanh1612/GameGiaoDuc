# Story013 — Admin curriculum editor verification

Date: 2026-11-22. Workflow Standard / QA Standard, Guided, lean self-review.
ADR0018 explicitly accepted by user. Run result: OBSERVED — scoped implementation
verified; this report is not independent review or full release acceptance.

## Observed behavior

- Admin creates a set under an existing CURRICULUM Topic and uses the same
  inline editor as Teacher; no class selector or hidden CLASSROOM Topic creation.
- Set/questions publish atomically. Invalid question in a later row rolls back
  earlier revision writes. Stale save rejects409; concurrent changed publish
  yields200/409. Teacher/Student curriculum access and wrong destination denied.
- Browser creates, previews and publishes a new Classic Level, then edits the
  set and explicitly updates the existing Level. Published position is disabled.
  Version/order/cross-topic/type-count guards tested through existing Level APIs.
- Set publication alone leaves Level unchanged. Active/completed sessions and
  their ordered items, result history and progress compare equal before/after
  content revision. Student starts a new session pinned to the new revision.
- Same mixed set supports existing True/False and Matching preview/publication
  contracts. No scoring/rules changes. Shared question edit uses COW.
- Legacy seed set with only published membership imports into independent draft
  questions through the visible button; original revision/items stay identical.
  Missing optional explanation becomes empty text in the new draft only.
- Simulated network failure before publication shows an error and no placement
  success; retry succeeds. Level errors clearly distinguish published set from
  unconfirmed Level and direct the user to reload existing drafts.
- Desktop1280 and mobile390 screenshots inspected; no horizontal overflow or
  browser page errors. Teacher three-type authoring/share/reorder/withdrawal,
  student visibility, private draft, pinned practice and legacy copy pass.

## Commands and results

From Backend: `npm.cmd run build` — passed.
From CMS: `npm.cmd run build`, `npx.cmd tsc --noEmit` — passed.
From Backend: `node --import tsx scripts/sync-openapi.ts` — passed,
73 actual Express paths covered. No new schema/migration/dependency.

`node --import tsx scripts/verify-completion.mjs --curriculum-browser --with-tests`
observed ADMIN_CURRICULUM_PASS and MY_SETS_BROWSER_PASS. The subsequent backend
suite in that same database was18/19: bootstrap-first-Admin expected no Admin,
but the browser fixture had deliberately created one. Fixed runner sequencing
to run tests before browsers when combined. No production bootstrap change.

`node --import tsx scripts/verify-completion.mjs` reran the complete backend suite
in a separate fresh database:19/19 passed,0 failed. Disposable QA databases were
dropped. Migrations/seed ran only there, never against configured user data.
The expected EMAIL_DELIVERY_FAILED log tests simulated mail delivery failure.

Earlier browser attempts exposed outdated Teacher QA locators (class management
button moved; class selection persists in URL after reload). Updated the test to
the current UI; final Teacher run passed. Legacy import also exposed missing
optional explanation in old seed content; draft payload compatibility fixed and
the final import passed. Diagnostic failure.png is from an earlier failed run.

## Evidence and boundaries

See result.json, desktop-preview.png, mobile-preview.png, published.png;
teacher-regression/result.json and screenshots; backend-tests.log,
verify-admin-curriculum.mjs.log,verify-my-sets.mjs.log. Source hashes/timestamp
are in source-hashes.json; hashes identify uncommitted changes on top of HEAD.

Local CMS and CSRF endpoints return200. Served CMS bundle hash matches current
CMS/dist/app.js; API restarted with ReleaseWebGL root, existing DB and sessions.
No real user content was modified during acceptance checks. Framework/GDD untouched.

Unity source/assets unchanged; native Windows and WebGL players not rebuilt or
replayed for this CMS/API story. Client compatibility was checked through existing
Student REST contracts, not a new player acceptance. Source ZIP is an older
snapshot and has not been repackaged. Real SMTP/Internet deployment remain deferred.

API/layer/ADR self-review found no blocking defect in scoped changed paths;
cookie/CSRF/TTL, schema, scoring and unlock rules unchanged. No independent
reviewer participated. Story013 remains Ready for Review; formal closure separate.
