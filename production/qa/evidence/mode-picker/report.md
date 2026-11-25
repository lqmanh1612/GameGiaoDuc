# Illustrated game selection — 2026-11-25

PASS for scoped web selection UI. Three original image cards: Classic,
Knowledge Defense, Monster Brawl; desktop detail panel and mobile stacked detail.
Classic groups three existing API modes, selectable by radio. It does not mix
question types into a new run or change saved results/scoring/count requirements.

Original imagegen assets are under Backend/public/practice/art; provenance in
design/references/minigame-covers-v1.json. Labels are HTML, not baked into art.
No Blooket assets copied. Static files are included by the existing source packager.

Observed checks:
- Node syntax check passed.
- `node --import tsx scripts/verify-pilot-acceptance.mjs --mode-only`: exit0.
  Three cards/images loaded; browser starts each Classic subtype and stored run
  mode matches; arcade selection/availability; short-set Classic blocked while
  arcade stays available;390px layout no overflow. Result/checks JSON retained.
- `--browser-only`: My Sets, student read-only review/resume/recovery, teacher
  History and Admin curriculum editor/publish/network/mobile regressions passed.
  Existing test controls updated to select grouped cards/radios explicitly.
- Read desktop and mobile screenshots visually. Initial mobile capture occurred
  before asynchronous PNG decode; awaited image.decode() in screenshot harness,
  reran successfully and confirmed all three covers visible. No runtime workaround.
- Live3100 JS/CSS/three PNGs SHA256 matched source; live-check.json.
  Both QA helpers stopped and their disposable DBs were removed.

No backend gameplay, auth, schema, Unity scene/player or dependencies changed.
No native builds or full arcade gameplay replay claimed in this UI slice.
Existing Unity clients open this updated web page without rebuild. Reload an
already-open browser tab. Sequential self-review; pilot/user acceptance pending.
