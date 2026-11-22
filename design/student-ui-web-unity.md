# Student UI — web reference and Unity alignment

User-approved reference2026-11-23: CMS/StudentHome.tsx, CMS/entry.css and the
current student practice CSS. Teacher/Admin dashboard layout remains separate.

| Role | Token/reference |
|---|---|
| Primary action | #087d7a teal, white label |
| Main text | #243f49 |
| Supporting text | #637980 |
| Page | White; practice surface #f7faf9 |
| Curriculum card | #f1f8f5, border #dcebe5 |
| Classroom card | #fff9e9, warm border |
| Error text | #962e38; clear retry/login actions |
| Corners | Unity9-slice sprite12px reference, rounded cards/buttons |

Web uses Segoe UI/Arial/system fallbacks. Unity retains the project's existing
Vietnamese TMP font, with zero extra tracking and aligned heading/body/button
hierarchy. This is a shared visual language, not a claim of identical platform
font rasterization or pixel-perfect browser layout. No OS font was copied.
The same project-owned owl SVG is rasterized into StudentOwl.png for Unity;
the brand icon is a sprite, avoiding an unsupported symbol glyph.

Student login/bootstrap → native StudentHomeScreen → Curriculum or My classes.
Home also exposes official history, logout and the existing web account page.
Class→set/minigame selection and practice account/history remain existing web
surfaces; this task does not introduce a native five-mode launcher or change API.
Header home action is hidden during question/board/feedback, preserving the
existing confirm-leave/abandon behavior. No scoring, unlock, cookie or role-policy
change. Teacher/Admin accounts retain their existing topic behavior in Unity.

Login uses the two-column form/illustration; educational cards, quiz/TF/Matching,
results/history/modals share tokens. Arcade HUD/controls follow the palette;
arena, enemy silhouettes and gameplay cues retain necessary contrast.

Authoring: all permanent UI exists in scene/prefabs. New Home is a prefab;
LearningUiCatalog.home and LearningSceneScreens serialize its binding. Styling
is an explicit Editor migration with backups, never a runtime layout rebuild.
Future artist layout edits remain possible in Hierarchy/Inspector. Applying
StudentWebStyle again intentionally reapplies the approved visual choices.

Use the existing Vietnamese data-driven labels at runtime. Preview names/questions
are QA fixtures only. Editor evidence is not a player acceptance; build and test
Windows/WebGL before switching the served build. Source ZIP snapshots are separate.
