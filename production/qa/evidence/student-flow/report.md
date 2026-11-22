# Student practice flow — 22/11/2026

Workflow/QA Standard, automation Guided, review lean from project.yaml. Manual
story planning/readiness followed CCGS create-stories/dev-story. No manifest/TR
registry exists, direct user/GDD/ADR trace used. Director gates skipped at lean;
review is sequential self-review, not independent/human approval.

Story011 AC1: practice shell, class/set/mode/back labels and teal styling aligned
with Student Home. choose-mode.png and mobile.png visually checked; no overflow
at390×844 in browser QA. Unity prefabs/theme were not modified in this web slice.

AC2: result.json from verify-student-flow.mjs: reload resumes first unanswered
question. Test intercepts response AFTER server stored an answer, aborts response,
then reloads and continues the next question without duplicate answer writes.
One-hour lifetime and backend snapshots retained; no timer/scoring/schema changes.

AC3: results-and-review.png:9/10 Classic answers and explanation for wrong answer.
Read-only review generated no practice POST and DB answer count remained constant.
Partial Matching board appears in review. Archived/removed access remains API-gated.
Student history retains summaries when active-play access is revoked (existing
ADR0015 integration test). Missing-run UI has retry/back/history paths.

AC4: history link opens active quiz at next board, expired run offers no resume.
Arcade summary explicitly states no battle-state restore. Five-game regression
evidence is ../practice-history/browser-result.json; full games tested using the
existing Release WebGL arcade players, unchanged game source. Official progress
was unchanged during practice. Same-set return and replay verified.

Verification commands (Backend):
- node --import tsx scripts/verify-completion.mjs --student-flow
- node --import tsx scripts/verify-completion.mjs --practice-browser
- CMS npm run build / npx tsc --noEmit; practice.js node --check

Browser tests use disposable QA database on3101 and remove it after each run.
Local API3100 is separately restarted with current code. No public HTTPS or
other-physical-machine verification claimed. Existing Unity Windows/main WebGL
were not rebuilt because no Unity source/assets changed.

Run result: OBSERVED — local flow/review/resume and five-game browser regression.
