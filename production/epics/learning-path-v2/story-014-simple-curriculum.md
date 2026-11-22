# Story014 — Soạn bài giáo trình bằng editor giáo viên

Status: Ready for Review,2026-11-23. Standard workflow / Standard QA, Guided.
Source: user explicitly accepted simplified flow and shared Teacher editor.
ADR0018 UX addendum authorized in this request; accepted data/auth/scoring
decisions remain unchanged. Story013 technical evidence accepted as prerequisite
for this continuation; formal review remains separate. No registry/manifest,
ADR stamps legacy/unversioned. No independent review required or claimed.

AC1: Default Admin curriculum lists chapters with Add lesson, inherits location
and append order. Advanced content tools remain grouped separately.
AC2: Shared Teacher editor; question list, save/add next, duplicate, optional
explanation collapsed, clear saved/dirty states. Persist drafts through existing API.
AC3: Preview then explicit Publish lesson coordinates existing set and Level
operations. Existing Level position fixed; no other Level auto-updates. Failure
messages distinguish prepared content from unpublished lesson; uncertain writes
require state reload instead of blind duplicate creation.
AC4: Existing/legacy lessons and unattached sets can be reopened; browser creation,
editing, errors/retry, mobile and teacher regression verified on disposable DB.
No schema/migration, auth/scoring/progression/Unity changes.

Evidence: production/qa/evidence/simple-curriculum/report.md, result.json,
desktop/mobile editor and preview screenshots; source-hashes.json.
AC1–4 observed: new/existing lesson flow, implicit chapter/order, shared editor,
duplicate, collapsed explanation, unchanged publication before final action,
legacy name preservation and explicit rename, lost-response recovery without
duplicate Level, insufficient-question guard, mobile layout and Teacher regression.
CMS/Backend typechecks/build passed; OpenAPI73 paths;19/19 backend tests.
Final browser run SIMPLE_CURRICULUM_PASS / ADMIN_CURRICULUM_PASS /
MY_SETS_BROWSER_PASS; disposable QA DB removed. No real user content changed.
Files: CMS/CurriculumWorkspace.tsx,MySetsPanel.tsx,src.tsx,style.css,README.md;
Backend/src/cms.ts (additive private preview.quizSetId), scripts/
verify-simple-curriculum.mjs,verify-admin-curriculum.mjs,verify-completion.mjs,
sync-openapi.ts; OpenAPI, ADR0018 addendum, architecture, EPIC/checkpoint/evidence.
Separate API/UI/ADR self-review: existing server validation/hash/version/CSRF
and two-phase publication reused; no blocking issue found in scoped paths.
Unity engine check N/A: no Unity source/assets changed; players not rebuilt or
replayed. No independent sign-off; formal closure remains separate.
