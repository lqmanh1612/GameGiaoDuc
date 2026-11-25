# Story019 — Expanded tactical maps and approved owl projectiles

Status: Done — scoped WebGL implementation/acceptance and local promotion passed.
User authorized2026-11-25. Standard/Guided, self-review.
Spec: design/quick-specs/defense-terrain-vfx.md; local scope ADR0020 addendum.

AC1: larger visible battlefield,3 winding maps/18 legal pads, visible terrain and
documented high-ground range advantage. AC2: six approved animated projectile/
impact families and status cues, authored pool, pause/speed consistency without
combat damage timing changes. AC3: map/budget/status boundary tests and9 affordable
winning plans plus empty-defense loss. AC4: final WebGL/API play, saved answers,
replay/return, source/player/live identity and preserved prior live build.

Evidence target: production/qa/evidence/defense-terrain-vfx. Do not infer acceptance
from compilation or simulation alone. Keep source/GDD/framework boundaries.

AC1:925 authored nodes, three20-point routes/18 pads, bounds/road clearance/high
ground checks and visual review PASS. Rounded joints and natural terrain atlas.
AC2: six-family flight/impact, splash and slow/burn mesh checks PASS; actual mixed
browser run rendered0/1/2/4/5; targeted Storm run rendered3 and captured chain.
Pause battlefield equality/2x controls PASS; cosmetic only, no damage timing change.
AC3:9 affordable full-correct smart wins/empty losses and all-six-role relaxed
winning plan PASS. AC4: release build errors0 bytes75501731; actual normal win,
empty loss, replay/all-six-role win,21 stored answers and same-set return PASS.
Focused Storm QA adds3 answers on another disposable DB. Official progress intact.
Both QA servers stopped/databases dropped.58 source/asset hashes and5 player
hashes verified; live3100 HTTP/MIME/health match; previous build preserved.

Report/evidence JSON/screenshots under evidence target. Human difficulty/playtest
remains follow-up; no whole-MVP shipping acceptance or native Windows build claimed.
