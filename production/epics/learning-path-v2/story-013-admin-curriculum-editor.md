# Story013 — Admin soạn bộ đơn giản và gắn giáo trình

Status: Ready for Review — implementation and scoped technical verification observed.
Date: 22/11/2026. Epic: learning-path-v2. UI/Integration, Estimate M.
Standard workflow/QA, Guided automation, lean self-review. No TR registry/manifest.
Source: user request and docs/architecture/adr-0018-admin-curriculum-editor-proposed.md.
ADRs0002/3/4/5/6/9/10/11/13/18 Accepted. Unity6000.3.12f1 unchanged.

AC1: Admin uses the shared inline editor to create CURRICULUM sets under selected
Topic; no class-sharing UI or automatic hidden CLASSROOM Topic.
AC2: Draft save, COW and atomic question/set publish guarded; Teacher/Student and
wrong topic denied, stale hash409; teacher My Sets regression remains valid.
AC3: Same screen attaches revision to new/existing Level via existing draft/preview/
publish guards; scope/order/version/count validated; clear partial-success status.
AC4: Isolated API/browser tests prove published content available without rebuilding,
older sessions/results/progress unchanged and desktop/mobile usable.

Files: Backend/src/my-sets.ts; Backend/scripts/verify-admin-curriculum.mjs,
verify-completion.mjs,verify-my-sets.mjs,sync-openapi.ts;
CMS/MySetsPanel.tsx,CurriculumPlacement.tsx,src.tsx,style.css,README.md;
docs/architecture/adr-index.md,adr-0018-admin-curriculum-editor-proposed.md,
architecture.md,learning-path-data.md,openapi-learning-path.yaml;
this story, EPIC.md, session checkpoint and QA evidence. No schema/Unity edits.

AC1 observed: browser Admin creates a set in selected CURRICULUM Topic, edits
questions using shared editor; class-sharing control absent. Desktop/mobile
screens retained. Explicit legacy published→independent draft import also passed.
AC2 observed: role/wrong-topic denial, stale hash409, concurrent publish200/409,
invalid publish rolls back all questions, shared-question COW and Teacher
three-type sharing/reordering/withdrawal/legacy-copy regression passed.
AC3 observed: new and existing Level save/preview/publish through same UI;
version/order/cross-topic/insufficient-type guards tested, network error then
retry tested. Set publish leaves existing Level unchanged until explicit publish.
AC4 observed: Student APIs load new pinned revision without rebuilding; completed
and active session snapshots, history and UserLevelProgress compare equal;
Topic/Unit metadata unchanged, mobile no horizontal overflow, no page errors.

Validation: Backend/CMS TypeScript checks and CMS build passed; OpenAPI coverage
73 paths. Fresh isolated backend suite19/19; browser Admin and Teacher both pass.
See ../../qa/evidence/admin-curriculum/report.md and source-hashes.json.
Runtime/API self-review: existing cookie/CSRF, scoring/rules and publication
guards reused; no dependency cycle or migration. Engine check N/A for changed
CMS/API files; Windows/WebGL players were not rebuilt or replayed in this story.
No central sprint-status/control manifest or TR registry found; direct AC trace.
Legacy ADR versions are unversioned/trusted-unverified; no version mismatch inferred.
No independent sign-off; director gates skipped at lean. Closure separate from dev.
