# Story008 — MVP acceptance execution,2026-11-03

Verdict: ACCEPTED LOCAL MVP WITH EXCEPTION. Technical verification and explicit
user acceptance recorded; user subsequently authorized temporarily deferring
AC3 separate-machine setup. Story008 closed only for that agreed local scope.
Other-machine setup remains NOT VERIFIED; see acceptance-exception.md.
Scope: existing local MVP under accepted ADR0001–0009; user retains current CMS.
ADR0010/Story009 backlog, no TopicDraft/UnitDraft migration. No auth/scoring/gameplay
source/schema change. Standard/Guided, QAstandard, lean sequential self-review;
director gates skipped, no independent educator approval claimed. User acceptance
was explicitly supplied2026-11-03 (see human-review.md). No sprint,
control manifest/TR registry; GDD LP01–20 traced in mvp-acceptance-matrix.md.

## AC evidence

| AC | Observed | Remaining |
|---|---|---|
| AC1 | Existing LP01–20 matrix audited; current3mode path/setup evidence and user acceptance recorded | External setup remains identified in AC3 |
| AC2 | Same QA account/path,6COMPLETED sessions Windows/WebGL,50stored submissions,all3stars; initial locks true/false/false, sequential unlocks, content authored after binaries without rebuild | No required technical defect observed |
| AC3 | Source/lockfile isolated install, generate/migrate/seed/build/API auth checks; video playlist; fresh backup/restore tracked separately | Other-machine/fresh Unity install NOT VERIFIED; temporarily deferred by explicit user exception |
| AC4 | User explicitly reports viewed/played and accepts current MVP scope2026-11-03 | User-attested; no separate educator certification claimed |

Backend npm test:11tests,11pass,0fail/skipped,8623.477ms. New QA scripts typecheck
passed. Existing adverse-network, exact grace/idempotency, role/ownership and
history invariants remain covered by feature tests/reports; no need to claim
the new all-correct demonstration exercised every adverse boundary again.

WebGL actual mouse/keyboard on qa.html: new account, new published Topic/Unit,
one mixed25question QuizSet and3successive Levels. First path unlocked only
Classic; passed Classic10/10,TrueFalse10/10,Matching20/20; each3stars. All3next-
level actions operated through UI. Browser pageErrors empty. UI input harness
initially ran before auth/me completed and hit invalid login; fixed by waiting
for the actual bootstrap response, without changing product code/auth. Retained
failure artifacts are not successful evidence. read-only test key lookup uses
private DB fixtures; the game still submits through its real HTTP flow.

Windows existing MatchingWindows development executable ran visibly3times using
real UnityWebRequest and the same QA account/topic/level IDs. Classic1840points,
TF1840,Matching3380; all3stars,10/10/20correct. Every run verified login,
authenticated request, PostgreSQL session expiry, relogin and logout, alltrue.
Each result compared with PostgreSQL:10/10/5submissions. Native test helper
selected known local QA answers through controller/view; pointer behavior is
separately covered by WebGL interaction and prior43PlayMode UI checks.
platform-proof.json asserts same user/level/mode and all6saved sessions.
Screenshots04complete-path and windows-2/05-result opened/inspected.

Unity MCP became available during this run. Exact GameGiaoDuc@f1709031 selected;
refresh/compile request succeeded, domain reload finished, editor idle/notplaying,
notcompiling/notpending and ready_for_tools. Console filter errorCS returned0.
This resolves the earlier packaging refresh/reconnect gap; it does not claim
all package warnings disappeared. No Assets/_Game file had a modification time
after the existing WebGL build. Existing player binaries reused, not rebuilt.

## Installation and video

onboarding.json: fresh source/lockfile directories, no original private runtime
copied; npmci Backend/CMS, explicit Prisma generate,3migrations, seed/Teacher,
backend typecheck and CMS build, isolated3101API cookie login/content/Student403/
logout pass. A newly created UTF8/localeC DB was dropped after testing; live DB
not migrated/reset. Node/OS and PostgreSQL cluster are shared with this machine.
Initial harness mistakenly used template Windows encoding; corrected to the
same explicit UTF8/localeC as dev-database.ts. Root README lacked generate,
now includes dev:setup and generate, consistent with Backend/README.md.

mvp-demo.html plays3original WebM clips in order: Teacher preview, full3mode
WebGL flow/progress, Teacher reports. All3decoded in Chromium; video-verification
has durations. This is an assembled playlist without voice narration; it does
not show publication clicks. QA content was published through Teacher API before
game runs; earlier CMS UI feature tests separately prove create/publish.
Bundled FFmpeg lacks the concat option used, so no fabricated single-file export
is claimed. Original recordings retained; viewer references successful run only.

Current builds physically reside on D via the verified project Builds junction.
Source/docs/private DB remain C; no external framework/GDD modified. No commit,
deployment, engine/dependency upgrade or project stage setting change.

Latest backup: mvp-acceptance-1793695829379.json.gz (private runtime only),
SHA256ce97fcbe7a1608fc902305470944ff332403bf4107ff4776b6fb040d45492b24.
Restored into a NEW isolated database using actual migrations, all21tables/every
row compared, PASS; current backup includes29GameSession rows. Test DB dropped,
live DB untouched by restore. Original timezoneAsia/Saigon retained. See
backup-metadata.json/backup-restore.json. No private backup rows copied to report.
Five own temporary source/dependency installation directories cleaned after
verification with explicit inside-runtime/non-link path checks; original
runtime/PostgreSQL/private credentials remain. QA content/account retained for
human review; credential file remains private.

Sequential code review of changed QA helpers/docs: test account isolated;
database writes for fixtures use authorized APIs; restore/setup DB names guarded;
no restore-over-live, schema change or product auth override. No required product
defect found. QA harness bootstrap/input and isolated setup mistakes fixed and
reruns passed; failed attempts retained distinctly. All new/updated QA TypeScript
helpers typechecked. Video viewer verified in real Chromium. Build hashes match
the pre-relocation1959file SHA manifest for both native exe and wasm. This is a
self-review, not independent or educator approval.

Deferred follow-up: when available, teammate verifies README on another machine.
Record factual results, fix issues and resolve the exception. Story008 is already
closed for local scope only; hosted production readiness remains outside this gate.
Run result: OBSERVED — local MVP accepted with user-authorized external-machine exception; no portability test pass claimed.
