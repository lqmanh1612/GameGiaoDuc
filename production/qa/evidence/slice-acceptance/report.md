# Technical slice acceptance — 2026-10-30

Scope: Learning Path + Classic + editable prefabs + recovery, not full GDD/CMS.
Method: sequential self-review and observed automated tests; no independent or
human sign-off claimed. Standard/Guided, lean director gates skipped. No portable
story-done skill present; evidence-based manual technical closure used.

Observed:
- Saved reduced-motion label regression fixed; 27 Play Mode checks passed.
  ../ui-prefabs/interaction-check.txt lists buttons and assertions individually.
- TypeScript build passed. npm test: 5 groups, 5 pass, 0 fail, including real HTTP
  before-write500, lost create response, timeout-after-commit and lost finish reply.
- New WebGL build job build-49be03eba7 succeeded: 118.33 MB, 612.69s. Build summary
  counts 5 errors/359 warnings; Editor transport/certificate messages exist. Not
  represented as a clean production build; actual output/runtime tested below.
- Chromium automation used REAL UI clicks, password input, cookie/CSRF and API.
  Intercepts committed upstream response then aborted/stalled delivery, or failed
  before forwarding. Did not change game auth, scoring, deadlines or DB contracts.
- Double-click first answer did not create duplicate submission.
- Four submission fault cases: drop-after, before500, timeout-after (22s wait),
  drop-before. Retry called GET session before resolving/replaying the answer.
- Finish was committed upstream then returned500. Retry read saved state; only
  ONE finish request, no second award. 12 submission requests yielded 10 rows.
- Saved result 683e1ef6-e0ec-451f-b98e-090b8ac20eb9: 295 points, 2/10 correct;
  completed, 10 submissions. History contained result; logout returned200.
- Browser pageErrors empty. Inspected 02-result.png and error-timeout-after.png.

Harness first attempt clicked while Unity splash was active and timed out before
login (webgl-network-failure.json/failure.png). It was fixed to wait for /auth/me
and the successful rerun is webgl-network-recovery.json. Keep both for provenance.

Technical outcome: scoped regression/recovery gates PASS. CMS is not accepted or
implemented by this result. Remaining release work: independent/human usability,
accessibility review, educator content validation, production hosting, and warning
classification. Old Windows distributables predate label fix; don't claim they
updated automatically. Current WebGL and source contain fix.

CMS next: ADR-0006 PROPOSED with additive QuestionDraft/LevelDraft tables and SQL
outside migrations. Explicit schema approval required by AGENTS before applying.
