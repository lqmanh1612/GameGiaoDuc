# Story014 — Simple curriculum authoring

Date2026-11-23. Standard workflow and QA, Guided, lean self-review.
User approved the proposed simplified flow and shared Teacher editor.
ADR0018 UX addendum records this authorization; schema/auth/scoring unchanged.

## Observed

Admin defaults to Giáo trình. Topic/chapter cards provide Thêm bài học, inherit
location and append order. Old tools retained under Quản lý nâng cao. New draft
set is created with idempotent client UUID; no hidden taxonomy is created.
Editor is MySetsPanel shared with Teacher: list/form, duplicate, save/add-next,
collapsed optional explanation, saved/dirty indication and navigation guards.
Saving is explicit; no autosave claimed.

Preview prepares question-set publication, saves/creates private Level draft
then requests server preview. Only explicit Xuất bản bài publishes the Level.
API still validates mode/type counts, Topic/Unit status, versions, order, ownership.
Source is resolved by additive private preview.quizSetId, including older pinned
revisions. Shared legacy set title does not silently rename the Level. Explicit
save-name updates only the selected Level draft, then requires publication.

Browser test created10 questions through visible controls including duplicate,
previewed, verified no learner-visible Level yet, published, reopened, revised
and republished the same Level while keeping order. Legacy distinct Level title
was preserved; deliberate rename then published correctly. Failed pre-write
network request recovered. Lost create response was simulated after commit:
repeat preview did not create another Level; catalogue reopened committed draft.
Insufficient questions blocked publication. No page errors, no mobile overflow.
Screenshots inspected at1280 desktop and390 mobile widths.

Advanced Admin editor regression passes (roles, atomic publish, pinned sessions,
history/progress, COW, old data import and three-mode validation). Teacher browser
regression passes (three types, sharing, private drafts, student access and COW).

## Commands

- Backend: npm.cmd run build — pass.
- CMS: npm.cmd run build; npx.cmd tsc --noEmit — pass.
- Backend: node --import tsx scripts/sync-openapi.ts —73 actual paths covered.
- node --import tsx scripts/verify-completion.mjs --simple-curriculum --with-tests
  —19/19 backend and three browser suites pass, QA database removed.
- Final targeted rerun --simple-curriculum after name/preview refinement —
  SIMPLE_CURRICULUM_PASS, ADMIN_CURRICULUM_PASS, MY_SETS_BROWSER_PASS; DB removed.

All test writes/migrations/seed used fresh disposable QA databases. No schema
migration/seed applied to configured user database. The backend full suite was
not repeated after frontend-only final refinements. Expected EMAIL_DELIVERY_FAILED
was a tested simulated delivery failure, not real SMTP acceptance.

CMS/API restarted locally; HTTP200, served CMS bundle hash matches current build.
No Unity source/build/player testing in this CMS/API task. No external framework
or GDD edits; no deployment, source ZIP repackaging or independent review.

Location is UI context until the first Level draft is created at preview. Before
that, questions persist on server, and the set can be reopened from its Topic
with a chapter selection. Cross-device chapter persistence is not claimed.
Legacy membership import remains an explicit action to avoid unwanted writes.

See result.json, screenshots, logs and source-hashes.json. Advanced regression
also refreshes the existing admin-curriculum screenshots; its current source hash
record is historical. The final source snapshot for Story014 is recorded here.
Run result: OBSERVED — scoped behavior verified, Story014 Ready for Review.
