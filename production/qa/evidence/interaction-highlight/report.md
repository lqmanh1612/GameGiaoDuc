# Interaction highlight — 2026-11-27

User requested visible borders for clickable controls, including owl tiles.
Implemented shared Unity Windows/WebGL presentation only:3px warm gold ring with
dark contrast rim, rounded/circular geometry inside existing control bounds.
Pointer hover and keyboard focus show it; exit/deselect, disabled/component-disabled/
CanvasGroup-disabled, hide/reuse clear it. Pointer click does not leave sticky
keyboard focus; input editing retains focus. Essential static feedback remains
when effects are off. No animation, scale/layout or answer-state color overrides.

Authored Interaction highlight child graphics with raycast off and LayoutElement
ignoreLayout. Initial install331 additions across prefab templates/scene controls;
dynamic API cards, level nodes and answers inherit templates. All current student
screens and both minigames covered, including maps/difficulty, owl choices, build
pads, upgrades/sell/priority, inputs. Inspector controls: InteractionFrame Color,
Rim, Thickness, Radius, Ellipse. Existing artist layouts/audio preserved by authoring
assertions and pre-change backups. Current user scene/font changes and BGM_Audio
assets were not reverted; no audio installers ran.

CMS also receives enabled-only inset CSS hover/focus outlines (including links,
inputs/selects and details summaries), preserving layout and existing shadows.

Verification:

- Authoring PASS: references, nonblocking/layout checks, audio references unchanged.
  Evidence authoring.txt. Backups stored locally under backups/ (not versioned).
- PlayMode PASS hover/exit, keyboard/deselect, mouse not sticky, disabled/component/
  CanvasGroup, reenable/hide/reuse, rendered border geometry, raycast/layout.
  Evidence runtime-qa.txt. First harness attempts required explicit CanvasGroup
  reenable before removal and the exact VertexHelper mesh overload; runtime code
  was unchanged by those harness fixes.
- Windows build Succeeded/errors0,166525805bytes.
- WebGL build Succeeded/errors0,84391213bytes. CMS build PASS.
- `node scripts/verify-interaction-highlight.mjs`: PASS13 actual mouse/pixel checks:
  entry, minigame card, map, difficulty, answer,6 owl choices, circular build pad,
  unaffordable upgrade. Active controls gain visible gold pixels; exiting clears
  the ring. Disabled upgrade stays0 gold pixels.3 answers graded by QA API.
  No browser exceptions. Evidence webgl-proof.json and screenshots.
- `node scripts/verify-cms-highlight.mjs`: PASS enabled hover, keyboard focus and
  disabled state. Test waits for initial session checking before measuring an
  enabled button. No login/account mutation. Evidence cms-proof.json/screenshots.
- Native Windows boot and entry navigation visually verified. A pointer gesture
  navigated to login; no credentials entered. Native hover was not separately
  confirmed visually; do not confuse boot smoke with13 WebGL pixel checks.

Initial batch launch found user Editor lock. Used MCP to save current dirty scene
before authoring; user later explicitly saved/closed Editor. Batch QA/build runs
without competing Editor. No auth/API/schema/combat/scoring changes; no Git commit,
push or public deployment performed for this task.

Disposable local QA database used for3 graded practice answers, then server stopped
cooperatively and DB dropped. Existing persistent PostgreSQL/API were stopped at
test start; restarted existing data directory without reset/reseed. Real game data
preserved. Promotion uses scripts/promote-interaction-highlight.ps1 with exact
player SHA256 guards and old ReleaseWindows/ReleaseWebGL archives (promotion.json).
Promotion completed. Local3100 index/data/wasm SHA256 match the new player; API
health200 (served-proof.json). Local API/PostgreSQL left running; owned Unity batch
and native test window closed. User Editor remains closed after the requested
batch handoff. Earlier harness error retained as qa-harness-initial-error.txt.
