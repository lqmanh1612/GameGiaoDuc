# Story015 — Unity Hierarchy authoring

Date2026-11-23, Unity6000.3.12f1, Standard workflow and QA / Guided / lean self-review.
User requested visual Unity work inspectable before Play and authorized conversion.

## Changes

LearningPath scene now contains15 serialized screen/modal bindings. Startup
finds the authored Canvas and screens; switching hides/shows roots instead of
destroying and instantiating whole screens. Static registration/class controls
exist before Play. API list items/answers still instantiate editable prefabs;
UiScreen tracks transient items, and Matching clears its old cards/dictionaries.

Defense/Brawl now use scene Canvas prefab instances in Prefabs/UI/Arcade.
HUD, map/arena, actor pools and9 phase/loading/error panels per minigame exist
before Play. UiKit binds existing serialized slots under AuthoredUiLayout instead
of generating their visual tree. Missing slots fail explicitly. The original
coordinate-based IDs are compatibility binding identifiers; moving/renaming a
RectTransform does not change them or reset its Inspector layout. Additional
unbound static decorations remain visible. Dynamic text, button feedback colours,
meters and actor positions still follow game state. New behavior needs explicit
Editor binding, not automatic runtime layout generation.

Before conversion: disk backups of three scenes, plus saved Editor-state backups
in backups/. LearningPath originally had unsaved work and an inactive historical
layout root; it was preserved. Scene/prefab .meta GUIDs retained; two new arcade
prefabs created. Later conversion runs preserve existing authored layouts.
TMP serialized additional dynamic font glyph/atlas cache during preview/play;
font GUID and gameplay tuning were not replaced.

## Verification

Runtime and Editor C# compiled with the installed Unity Roslyn compiler and
the project's actual Bee response references/defines, separate QA output, exit0.
Editor imported the source, converted/saved scenes and ran Edit/Play checks.
See conversion.txt, queue-result.txt and individual *-edit.txt/*-play.txt files.

- LearningPath:15 authored roots retained across repeated transitions; classes,
  quiz, Matching pair reset and error modals. Existing interaction checks adapted
  to validate the authored scene,51 checks pass (motion, login callbacks, role
  links, path, locked Level, answers, TF, Matching6cards, feedback, results,
  history, retry/leave/empty states). UI callbacks are not real transport tests.
- Defense:265 RectTransforms, no new fixed UI nodes across all phases;
  Inspector position, extra designer decoration and start/answer/continue tested.
- Brawl:390 RectTransforms, same phase/count/layout/callback checks.
- Screenshots lp-play.png,kd-play.png,mb-play.png captured during actual Editor
  Play and inspected. Saved hierarchy inventories document inactive roots.

Earlier enhanced run failed a stale test assumption that TrueFalse GameObject
name must start with a fixed string. Replaced with serialized-binding identity
check; no production name constraint introduced. Earlier queue-error is retained
as diagnostic evidence; final result/timestamps identify passing run. Runner now
refreshes/compiles before entering Play to avoid testing an older assembly.

MCP execute_code was unsupported by the installed Editor bridge; save/refresh
also lost transport during reload. User saved/reopened Editor. A project-local
Editor menu/explicit one-shot request runner performed conversion and tests,
surviving domain reloads. No request file means no automatic scene edits.
Other Unity projects were not targeted. Computer-use services timed out; no
desktop input was performed. GameGiaoDuc instance was explicitly selected.

## Boundaries

No API, database, authentication, scoring, progression or minigame simulation
rules changed. Test questions are preview fixtures, not new production content.
Real API/network fault injection and full arcade survival playthrough were not
rerun for this authoring change. No new Windows/WebGL build or player acceptance;
existing binaries remain previous snapshots. Source package not repacked.
Legacy VerticalSlice.unity OnGUI prototype is historical and outside these three
release scenes, preserved intact. CMS remains web UI, not Unity GameObjects.

Guide: docs/unity-hierarchy-authoring.md. Independent review not performed;
Story015 Ready for Review locally, formal closure separate.
Run result: OBSERVED — conversion and scoped Editor checks verified.
