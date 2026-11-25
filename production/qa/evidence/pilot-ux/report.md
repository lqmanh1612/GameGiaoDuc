# Pre-pilot UX improvements — 2026-11-25

Result: PASS for the scoped web/CMS implementation. Sequential self-review;
not independent sign-off or a real-user pilot. Requirements: design/quick-specs/pilot-ux.md.

## Observed changes

1. Student practice shows navigable class/set/play/results breadcrumbs and saved
   run guidance. Student browser login explains separate native/browser sessions
   and same-server result synchronization. No token handoff or auth changes.
2. Results show submitted accuracy, an explicit next action, prominent wrong-answer
   review, keyboard focus on review, replay and return to the same set. Review is
   read-only; existing lost-response recovery and active-run resume remain intact.
3. Shared Teacher/Admin editor shows saved/unsaved draft state, published-content
   explanation, readiness counts and question-level issues. Publish/share requires
   saved valid content; saving drafts and API authoritative validation are retained.
4. Teacher History adds per-set completed-answer accuracy and difficult revisions
   with at least five completed-run answers. Repeated prompts count separately;
   Matching is weighted by pairs. Current class members are compared only after
   selecting a class and set, against the applied report date/mode filters. Absence
   means no submitted answer in that filter, never an all-time claim. Truncated
   reports suppress absence conclusions. All insights reuse the existing scoped
   latest-5000 report rows; no answer keys are returned.

## Verification actually run

- Backend `npm.cmd run build`, CMS build and TypeScript `--noEmit`: exit0.
- `node --import tsx scripts/verify-pilot-acceptance.mjs`: 22/22 backend tests,
  Teacher My Sets browser regression and student flow/browser History: exit0.
- `node --import tsx scripts/verify-pilot-acceptance.mjs --browser-only`: exit0;
  My Sets; student reload/resume, lost response, Classic wrong review without POST,
  partial Matching review, expiry, missing-run recovery, navigation and mobile;
  teacher participation positive/negative cases and simulated capped report;
  Admin shared editor creation, 10 questions, preview/publish, edit, network retry,
  lost create reconciliation and mobile layout. No browser page errors.
- Read screenshots: student results/review, teacher insights, Admin desktop editor.
  Browser checks verified no horizontal overflow on tested 390px student/teacher
  and Admin views. Screenshots and JSON evidence are in student/editor/admin.
- Scoped diff whitespace check passed. API contract description updated, including
  its source generator. No new route or migration.
- Main API restarted from existing private config; health200, anonymous session/
  CSRF continuity and three served CMS/practice bundle hashes passed. Disposable
  databases removed; live-check.json confirms zero remaining QA databases.

## Limits and next action

This slice changes the web practice/CMS flow; Unity official lesson screens and
Windows/WebGL binaries were not modified or rebuilt. Native/browser sessions still
remain separate under ADR0002. No live user content, grades, schema, scoring or
authentication policy was changed. QA fixtures existed only in disposable DBs.
No Internet publication, commit/push or shipping ZIP was performed.

The previous delivery-audit gates (exact final-player regression, fresh physical
machine, archives/docs, dependency disposition; real HTTPS/SMTP if required) remain
separate. Pilot users have not yet evaluated this UX. Start with supervised local
testing and record observations before wider access.
