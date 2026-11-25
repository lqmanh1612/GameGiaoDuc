# Knowledge Defense v2 — 2026-11-25

User: improve map/tower visuals; choose map and difficulty; fewer answer coins and
increasing enemy HP at harder levels; strategic but winnable play; splash bombs
and chain lightning with distinguishable tower portraits. ADR0020 records scope.

Three maps: meadow/library garden, desert ruins, crystal valley. Three difficulty
profiles: relaxed, standard, challenge. Display exact answer reward and enemy HP
modifier before starting. Pick map/difficulty on one setup screen, then use current
nine server prompts in three groups. Build/upgrade/sell only between waves.

Six towers: light (fast single), frost (slow), bomb (area), storm (distinct chained
targets/falloff), sentinel (long range), ember (area + nonstacking timed burn).
Distinct silhouettes/portraits, cost, range/damage/cooldown and role in Inspector
and UI. Ranks1–3; cost-based refund; first/strong/near targeting priority.
User steering: replace column/building portraits with six owl mascot variants
expressing these same powers through silhouette, colored feathers and equipment.
Use the same portraits in shop/map; preserve role IDs, costs and combat tuning.

Authored setup/HUD/question/build/wave/results screens; editable map paths/pads,
original backdrop art, tower portraits and pooled projectile/effect templates.
Map paths are authoritative gameplay coordinates, drawn over clear art; art does
not imply buildable cells. Library/gate and pad states readable beyond color.

Verify deterministic combat/effect boundaries, purchases/upgrades/refunds,
every map/difficulty smart win and weak/empty loss, fixed-step repeatability;
prefab binding/Hierarchy checks, scene compilation and actual WebGL/API play.
Keep a failed build/test as evidence and report remaining gates honestly.
