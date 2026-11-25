# Illustrated mode picker — 2026-11-25

UX refinement v2, authorized by user's follow-up: use three larger horizontal
covers and a compact launch panel below them, remove duplicate selected artwork
and redundant text. Desktop1366x768 must show the play action without scrolling.
Keep Classic subtype choice while switching families within this catalogue view;
do not persist a new preference or change default server behavior. Reduce the
chooser breadcrumb to class/catalogue/current step. Mobile390px must remain
readable without horizontal overflow. Evidence: mode-picker-v2.

User requested images for minigame selection, grouping Classic Quiz, True/False
and Matching under Classic. Implement three visual choices: Classic, Knowledge
Defense, Monster Brawl. Original owl-themed cover art; HTML titles remain readable.
Classic detail has three radio choices, retaining the existing API mode IDs,
question compatibility/counts, gameplay, persistence and authoritative scoring.
This is navigation grouping, not a mixed-mode run or a new gameplay rule.

Cards select a game family, detail panel explains it, one play action starts the
chosen existing mode. Availability comes from API modes/counts. Incompatible quiz
types are disabled with reason; arcade repetition remains unchanged. Native and
WebGL clients opening this web page use the update without a player rebuild.
Desktop uses image cards and a detail panel; mobile stacks the detail and avoids
duplicating the large selected illustration. Keyboard focus, pressed state,
radio labels and reduced-motion behavior must remain available.

Verify three illustrated choices/assets; start all three Classic subtypes through
actual browser controls and confirm stored API mode; arcade selection/short-set
availability; no overflow at390px; previous student review/resume and CMS flows.
No schema/auth/scoring/official Learning Path changes or new dependency.
