# ADR0020 — Knowledge Defense local maps and combat

Status: Accepted for scope — 2026-11-25, direct user instruction to add maps,
difficulty, bomb/lightning towers, distinct art and balanced strategy. Numeric
tuning below is an implementation default to validate, not a user-specified value.
Extends ADR0012 practice combat only; ADR0015 persisted practice is unchanged.

Decision: three authored maps, three selectable local difficulty profiles, six
tower roles (single/slow/splash/chain/long-range/burn), three tower ranks, sell
refund and targeting priority. Map/difficulty are chosen before answering.
Retain three waves and three questions per wave (nine API prompts); no API/schema
or mode ID changes. Map choice/combat state remains in RAM; no cloud battle resume.

Coins are local combat currency, not official academic points. Difficulty changes
answer coin reward and enemy HP; wave HP increases by wave. All answered prompts
are still server-graded and saved under current policies. Replayed submissions
must not award coins twice. Client victory/loss remains unverified context only.
Official scores, stars, unlocking, cookies/CSRF, published revisions and history
contracts must not change. Repeating small sets follows the existing API policy.

Balance gate: each map/profile has at least one reproducible affordable winning
strategy with correct answers; zero/poor tower use can lose despite correct
answers. Bomb must hit nearby enemies; chain must hit distinct reachable targets
with falloff; slow/burn expire; no negative coins or sell/upgrade profit exploit.
Report simulated balance separately from actual browser play and human difficulty.

Unity visuals are authored prefab/scene roots before Play. Back up old prefab and
scene before targeted migration; preserve their GUIDs and unrelated scenes.
Stage a new WebGL build; promote only after checks, retain old output for rollback.

Addendum2026-11-25: user approved projectile preview and requested expanded tactical
terrain. Three winding maps/18 fixed pads, visible nonbuildable scenery and marked
high-ground pads (+20 local range) are authorized implementation defaults to test.
Cosmetic flight/impact does not delay/reorder damage or alter saved answer timing.
No LOS/blocking combat rule is implied by scenery. No persistence contract change.
