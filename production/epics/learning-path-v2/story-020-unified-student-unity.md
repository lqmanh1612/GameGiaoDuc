# Story020 Unified Unity student application

Status: Done (technical integration/local players), verified2026-11-26.
User authorization2026-11-26. ADR0021. No external customer sign-off implied.

## Acceptance

- Latest approved student UI/UX preserved; new student screens use current visual
  language and covers, not historical runtime-built interfaces.
- Entry/register/login, classes/sets, all five practice modes, results/review/
  history/resume and own settings stay in Unity Windows/WebGL.
- Teacher/Admin stay web. No student navigation opens a browser; no token bridge.
- Current REST, cookie/CSRF, roles, scoring/progression and persisted data unchanged.
- Native screens and arcade roots/templates inspectable/editable before Play.
- Production players staged and tested on both platforms against disposable QA
  data; preserve previous accepted builds and don't invent pass evidence.

Spec: design/quick-specs/unified-student-unity.md.
Evidence target: production/qa/evidence/unified-student-unity/.

## Verification

Editor174 assertions, isolated backend24/24, release Windows/WebGL builds0 errors.
Actual five-mode completion on both players; native return/review/history/account,
WebGL→Windows quiz resume, official sequential curriculum and staff CMS portals.
Expired pending-answer regression fixed and both release players rebuilt/retested.
197 player files SHA256 verified before local promotion; previous players retained.
API3100 serves the promoted WebGL; disposable QA database removed.
See [report](../../qa/evidence/unified-student-unity/report.md).

Carried visual follow-up: long Brawl explanations can overflow their existing
sidebar text area; add a masked scroll region in a subsequent UI task. No claim
of full content-length visual acceptance, public HTTPS/SMTP or another-machine QA.
