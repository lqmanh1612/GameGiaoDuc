# Knowledge Defense v2 — scoped verification

Date: 2026-11-25. Story018; scope accepted by direct user instruction/ADR0020.
Current status: final six-owl player passed scoped WebGL/API acceptance and is
served by localhost3100. Previous live build retained. All final evidence below
refers to the owl player; pre-polish results are historical only.

Three original map backgrounds and distinct routes/pads; three difficulty profiles;
six owl defender portraits/roles (latest user steering); ranks1–3, upgrades,65% sell refund, targeting priority,
pause and1x/2x. Bomb splash, distinct chain targets/falloff, temporary slow and burn.
Nine server prompts/three waves remain compatible with current practice history.
No authentication, academic score/progression, API contracts or schema changes.

| Check | Observed result | Evidence |
|---|---|---|
| Engine | Unity6000.3.12f1, no version/dependency upgrade | ProjectVersion.txt/build logs |
| Authored UI |470 nodes, all phases, stable binding/no static runtime UI construction | authoring.txt |
| Buttons/Inspector | start→answer→continue, artist position/decoration preserved | ../hierarchy-authoring/KnowledgeDefenseScreen-edit.txt |
| Combat boundaries | reward idempotence, pad/coin guards, upgrade/refund, splash/chain/burn, expiry, chain count/range, wave shop lock | rules.txt |
| Balance | all9 map/profile combinations have a reproducible affordable full-correct win; empty defense loses with3/3correct | balance.txt |
| Actual pre-polish browser | same-origin API prompts,9/9 smart win with3HP, replay/new run, empty defense loss,12 stored answers, pause, same-set return | webgl-pre-polish-result.json |
| Final owl browser | set chooser→all maps/profiles→9/9 smart win with3HP→new replay→3/3correct empty-defense loss→same-set return;12 stored answers, official progress untouched, no browser/Unity exceptions | webgl-result.json, browser/checks.json |
| Source/player identity |42 source/asset hashes,5 tested player hashes; build inputs unchanged, final success marker fresh | build-inputs.json/player-proof.json |
| Promotion/live HTTP | local3100 serves identical5 player files, correct JS/WASM MIME, API health200; old live directory preserved | promotion.json/live-proof.json |
| Visual review | six owl variants in shop/map; centered +, contrasting Lv badge, selected text readable, range clipped to map | visual-review.json,02/04/05/06 screenshots |

Verification commands (project root unless stated):

- Unity batch `DefenseUpgradeBatch.AuthorVerifyAndBuild`, pinned Editor on D,
  WebGL release build, one worker; UI authoring and combat tests before build.
  Final owl build succeeded errors0,74610721 bytes, pinned version unchanged.
- From Backend: `node --import tsx scripts/verify-pilot-acceptance.mjs --defense-v2`.
  Uses a fresh random QA database on3101 and drops it on exit. Existing3100 data
  is not migrated, seeded or reset. Browser script records exact player hashes.
- `scripts/promote-defense-v2.ps1 -ValidateOnly` then promotion only with matching
  actual-test/player/source hashes; previous live directory retained for rollback.

Initial failures were preserved:120 strategy seeds found no challenge win for
meadow/crystal; tuned challenge startup economy/HP and reran all9. First WebGL
revealed Mono/WASM float slot-ID differences in crystal preview, fixed with stable
integral IDs without runtime UI creation. A subsequent harness response-body race
on navigation was fixed in the test. Actual image review then found a missing
checkmark glyph, misplaced pad +/rank text and range spill; patched for final rerun.
Generated Unity log credential/licensing-token lines were redacted before handoff.
Screenshots/result JSON are the review evidence. Source syntax/whitespace checks
pass; Unity-generated YAML retains serializer whitespace on empty values.

Limits: simulation proves an available strategy, not student difficulty/fun or
equal usefulness of every tower. Human pilot remains needed, especially challenge.
Only Chromium WebGL is exercised here. The Windows lesson executable is unchanged;
this practice minigame continues to open in the browser. No new native Defense
executable, whole-product acceptance, shipping ZIP or Internet deployment claimed.
Map/difficulty/coins/tower state remain local to the battle and are not resumed
after reload; server-graded answers stay saved under ADR0015. Outcomes are unverified
client context, not academic grades/stars/unlocks. Original GDD/framework untouched.

Edit guide: docs/knowledge-defense-v2.md. Art provenance:
design/references/defense-v2-art.json. Scene/prefab backups under backups/.
