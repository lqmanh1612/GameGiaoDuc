# Compact illustrated chooser v2 — 2026-11-25

User asked to improve the current practice screen further. Reused original cover
art, enlarged the three game cards across the page, replaced the tall detail
sidebar with a compact launch panel, removed duplicate illustration and copy,
and simplified chooser breadcrumbs. Classic subtype controls and play remain
together. Selection has a visible check and aria-pressed state. The last Classic
subtype is remembered only while switching game families in the current view.

Actual verification:
- node --check public/practice/practice.js: exit0.
- node --import tsx scripts/verify-pilot-acceptance.mjs --mode-v2: exit0.
- Actual1366x768 browser assertion: play button bottom <=768 before scrolling.
- Keyboard ArrowDown changed Classic subtype; switching Monster Brawl -> Classic
  retained it. All three Classic choices still create the expected stored run mode.
- Three covers loaded, arcade selection and short-set compatibility retained;
  insufficient quiz types disabled;390px layout had no horizontal overflow.
- Desktop/mobile screenshots read visually; both show the compact layout.
- QA helper stopped/dropped its disposable database. No real-user content changed.

No gameplay, schema, auth, scoring, packages, Unity scene/player or artwork edits.
No Unity rebuild required; refresh web practice tab. Self-review only, user pilot
and earlier delivery gates remain separate. Evidence JSON and screenshots here.
