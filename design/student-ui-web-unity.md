# Student UI — web reference and Unity alignment

Latest user-approved navigation revision2026-11-23: skip the former two-card
student Home. Web login/default student route opens /game/; Unity authenticated
bootstrap/login opens curriculum directly. Header and path sidebar retain class,
history and own-account access; /cms/#student/settings and #student/history are
focused pages. The native Home prefab is retained inactive. Learning Path/result/
detail use the approved playful mockup (Story017), not the original web two-card
composition. Home/two-card references below describe the historical alignment;
login styling remains current. Evidence: production/qa/evidence/direct-curriculum.

User-approved reference2026-11-23: CMS/StudentHome.tsx, CMS/entry.css and the
current student practice CSS. Teacher/Admin dashboard layout remains separate.

Revision2026-11-23: user rejected the first Unity interpretation and confirmed
the existing web screenshots (tri thức./owl/two cards) as the exact visual target.
Matching colors alone is insufficient. Use the web's50px hero,15px body,13px
labels, compact15px button labels,24px card radius,32px card padding, white badge,
border, small raised actions, header account/logout and vertically scrolling
page. Login retains the web's two-column470px form/art layout, role tabs, large
welcome heading, compact fields, visibility toggle and existing recovery link.
WebGL fills the browser viewport. The centered1280px design stops scaling up
on wider windows, matching the web's content width rather than enlarging every
font/button; narrower windows scale down. Short Windows viewports scroll the authored
page instead of squeezing every element into16:9. Existing gameplay pages keep
their current templates. Evidence for this replacement: student-web-fidelity.
The WebGL template uses devicePixelRatio1 so authored dimensions follow CSS
pixels at125% browser display scaling; this favors consistent layout over a
larger high-DPI framebuffer. Native Windows retains its normal pixel rendering.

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
Vietnamese TMP font, with zero body tracking, CSS-like eyebrow tracking and aligned heading/body/button
hierarchy. This is a shared visual language, not a claim of identical platform
font rasterization or pixel-perfect browser layout. No OS font was copied.
The same project-owned owl SVG is rasterized into StudentOwl.png for Unity;
the brand icon is a sprite, avoiding an unsupported symbol glyph.

Student login/bootstrap → native StudentHomeScreen → Curriculum or My classes.
Home also exposes official history, logout and the existing web account page.
History is labeled as curriculum history to distinguish it from web practice.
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
