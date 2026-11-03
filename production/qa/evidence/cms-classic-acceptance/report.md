# CMS/Classic continuation — 2026-11-01

Status: Scoped technical acceptance COMPLETE — 2026-11-01. No full-MVP or independent human release sign-off.
Earlier observations below retained for provenance.
Standard workflow/QA, Guided, lean sequential self-review. Framework/GDD read-only.

## Observed
- New Windows build34bc062e0b succeeded128.6936s,195.56MB. Summary22errors487warnings
  includes Editor transport/certificate noise, not a clean production-build claim.
- Prior build79d1507ec9 failed: QA SmokeInput new fields in player but old Editor
  assembly; explicit script refresh/compile resolved layout mismatch before retry.
- New binary Builds/CmsClassicWindows/GameGiaoDuc.exe selected actual CMS-published
  level b86bd5ad-565b-4b38-b3ab-1497e81eb156 via development-only fixture IDs.
- Completed session164b6faa-20a7-43eb-8960-a1273e4395a1:10/10correct,1840points,
  3stars; PostgreSQL verify-player-result confirms10stored submissions and result.
- Windows UnityWebRequest cookie login/authenticated/expiry/relogin/logout alltrue.
  Expiry fixture targets existing local demo account; does not change TTL or auth code.
- Visual screenshots generated but inspected ALL BLACK. They are failure evidence,
  not UI acceptance. App launched Hidden as required by tool policy. User was asked
  permission for visible interactive launch; answer pending at this checkpoint.
- Existing WebGL CMS screenshot/runtime report remains minimum-cms/report.md;
  no new WebGL build claimed during this step. Existing real network recovery proof
  remains slice-acceptance/report.md.
- Backend TS PASS and6/6test groups PASS after duplicate-MCQ-answer fix. New test
  checks trim/casefold equivalent options rejected422 with zero QuestionRevision.
  CMS mirrors duplicate check and displays Vietnamese validation. CMS strictTS/build PASS.
- OpenAPI synchronized with actual learner+CMS source:34paths, JSON valid YAML1.2,
  all local refs resolve. Generator sync-openapi.ts checks Express route coverage.
- ERD includes QuestionDraft/LevelDraft and FK relationships; README explains new
  dev setup, separate DB/credentials, CMS, background services and absolute MCP
  package-path portability issue. Secret-free .env.example added (not auto-loaded).
- User authorized ordered future stories005TF/006Matching/007DashboardAdmin/008MVP.
  Story005 remains Planned until this gate passes. No TF/Matching code yet.

## Next required action
After visible-window permission, rerun Windows fixture with visible interactive
window, inspect screenshots and classify rendering errors if any. Do not mark
Story004 Done or begin dependent True/False implementation before gate completion.
Record technical self-review separately from human educator/release sign-off.
ADR0008 proposed Matching grace/pair JSON/rulesv2 is NOT approved and not implemented.

Run result: NOT VERIFIED — Windows visual criterion pending; gameplay, persistence,
cookie transport and CMS/API regressions observed. No authentication/scoring/schema
changes made. QA input IDs only in development fixture, not production gameplay.

## Final visible-window verification and technical closure
User explicitly approved visible Windows launch. windows-visible/01-learning-path,
03-classic-quiz and05-result.png opened and inspected: clear Vietnamese UI, exact
CMS topic/question, result10/10,1840points,3stars. New session280f2dfd-0d71-48ba-
83fb-ac3161bef45d saved in PostgreSQL; windows-auth.json all5flags true.
Initial hidden screenshots remain failure evidence, superseded by visible run.
Sequential self-review complete: existing ownership/CSRF/revisions/rules intact,
MCQ duplicate validation corrected and regression passed. OpenAPI/ERD/README sync
complete. Technical gate for Story004 closes; Story005 may proceed.
Run result: OBSERVED — Windows gameplay, UI and cookie session + prior WebGL CMS
proof satisfy scoped CMS/Classic acceptance. Production/human QA not implied.
