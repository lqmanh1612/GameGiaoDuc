# Story018 — Knowledge Defense maps and tower upgrade

Status: Done — scoped Knowledge Defense WebGL acceptance passed and promoted locally.
Date:2026-11-25. Standard/Guided; sequential self-review, no independent gate.
User directly authorized maps/difficulty, art, balanced combat, bomb/chain towers.
Spec: design/quick-specs/knowledge-defense-v2.md. Accepted scope ADR0020 extends
ADR0012; ADR0015 persisted practice and ADR0002/0003/0004 boundaries unchanged.
No TR registry/control manifest; no invented coverage percentage.

AC1: choose three authored maps and three difficulties before starting; real routes
and pads agree with visuals, costs/HP modifiers visible; source editable in Unity.
AC2: six owl mascot portraits/roles (user steering), ranks1–3, affordable purchase/upgrade/sell, targeting,
pause/speed; splash/chain/slow/burn have distinct deterministic effects.
AC3: every map/difficulty has an affordable full-correct winning plan; weak/no
defense can lose with correct answers; money/expiry/range guards verified.
AC4: actual production WebGL/API nine-question smart win, loss with correct answers,
saved submissions/outcome, no official progress changes; old build retained.

Files: DefenseRun.cs, KnowledgeDefenseScreen.cs, KnowledgeDefenseV2.json,
DefenseV2 art/sprite assets, KnowledgeDefenseUI.prefab/scene, DefenseUpgradeBatch.cs,
QA server build-root override and verify-defense-v2.mjs, safe promotion helper,
ADR/index, spec/edit guide and production/qa/evidence/defense-v2.

AC1–AC4 verified: authored470 nodes and Hierarchy binding/button/Inspector checks;
actual C# combat boundaries and9 affordable smart-win/empty-loss simulations;
production WebGL browser chooses all maps/profiles, starts from set chooser,
crystal/standard wins9/9 with3HP, replay creates new run, empty meadow/challenge
loses with3/3correct;12 server answers saved, no official session/progress rows,
pause freezes battle and return targets same class/set. Final six-owl sprites
visually checked in shop/map with rank labels; selected difficulty text and map
range clipping verified. Release build errors0,74610721 bytes. Final source42 and
player5 hashes recorded; live3100 HTTP matches tested player and API is healthy.
Previous live directory retained; QA stopped/database dropped. Evidence:
production/qa/evidence/defense-v2/report.md and linked JSON/screenshots.

Initial challenge balance failures, WebGL float slot error and harness navigation
race retained as historical evidence; fixed and rerun. Scope includes user steering
to original owl variants matching mascot, with roles/costs/IDs unchanged. This is
local WebGL feature acceptance, not whole-MVP delivery or a new Windows executable.
Human difficulty/playtesting remains follow-up; academic/auth/schema unchanged.
