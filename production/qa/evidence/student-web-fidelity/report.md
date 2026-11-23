# Story016 — Original web layout revision

Run result: OBSERVED — scoped local UI implementation/verification, 2026-11-23
(Asia/Saigon). Ready for Review locally. Workflow Standard, QA Standard and
Guided from project.yaml; lean sequential self-review. Director skill gates
skipped under lean policy, not approved by an independent reviewer. No central
TR/control manifest exists; current story/user reference provide direct trace.

## Reference and delivered scope

The user rejected the first Unity translation and explicitly selected the
original tri thức./owl/two-card web design. References: CMS/StudentHome.tsx,
CMS/EntryAccess.tsx, CMS/entry.css and the prior web screenshots under
../student-web-unity/web-home-reference.png and web-login-reference.png.

Reworked the authored Unity Home and login: centered1280px design, capped density
on wide windows,50px hero/15px body/13px labels, compact raised actions, white
number badges, bordered mint/cream cards, matching spacing, role tabs, two-column
form/illustration, dot pattern and a four-point brand mark. Home/logout header
and the existing navigation remain. Short viewports scroll rather than compress
the entire page into16:9. Wide-window camera/background is white.

The bundled Liberation Sans font was copied to StudentWebSans.asset for these
pages, with synthetic boldSpacing7→0. Original theme font settings are retained.
This fixed a truncated login heading and wrapped button arrows. Body leading
was adjusted; labels/actions stay on one line. No OS font or external asset was
copied. Font rasterization still differs from the browser's Segoe UI/Arial.

Login extras bind show/hide password (masked on re-entry), existing recovery and
back links, and the teacher tab. Links use the currently edited server endpoint;
invalid URLs show a short message without throwing or navigating. Native server
configuration is separated from registration. All permanent visuals and bindings
are scene/prefab content, editable in Hierarchy. StudentViewportScale only
updates Canvas density; it does not rebuild UI or overwrite authored positions.

WebGL now fills the viewport and uses devicePixelRatio1 to keep layout in CSS
pixels at125% display scaling. This favors consistent layout over a larger
high-DPI framebuffer. Native Windows retains its normal pixel rendering.

## Observed verification

| Check | Evidence/result |
|---|---|
| Installed Unity compiler | Runtime/Editor Roslyn exit0 using existing project references; compile/ response files |
| Actual Editor Play | result.txt20:19UTC:16 roots, existing51 interaction checks, Home callbacks/scroll, mask/reset and URI-link checks |
| Visual comparison | unity-home/login/scroll screenshots and final player screenshots inspected against the web |
| Final Windows build | Succeeded,0 errors,132413789 bytes; build-progress.txt |
| Final LearningPath WebGL build | Succeeded,0 errors,64905034 bytes,20:33UTC; build-progress/result.txt |
| Windows player | Visible new login inspected through Computer Use; windows-player.log has no selected managed/binding errors |
| Final production WebGL | STUDENT_WEB_FIDELITY_PASS; player/result.json; bootstrap→Home→curriculum/classes/history, logout→UI login→Home; short-window scroll action |
| Display scaling | Browser deviceScaleFactor1.25; CSS viewports1280×1000,1600×1000 and1280×720 |
| Local delivery | STUDENT_WEB_DELIVERY_PASS; delivery.json matches all staged/live payload hashes plus served entry/loader and CMS/practice/CSRF200 |

Production builds use BuildOptions.None, not development login hooks. Windows
authenticated full gameplay was not repeated; native startup/login rendering
does not imply complete Windows acceptance. The browser check uses actual Unity
canvas keyboard/pointer input and API responses, with no SendMessage test hooks.
Its error check covers page errors and selected managed/binding exceptions.
Headless software WebGL is not hardware/performance or a browser-matrix test.

Run browser verification from Backend after building:

```powershell
$env:GAME_WEB_ROOT='../Builds/StudentWebFidelity20261123/WebGL'
node --import tsx scripts/verify-completion.mjs --student-ui-fidelity
```

Each run creates a guarded temporary database, applies migrations/seeds there,
uses synthetic credentials and drops that database afterwards. Final output
includes QA_DATABASE_REMOVED. No migration or seed was run on the user's database.

Intermediate diagnostics retained: invalid endpoint exception found by the
existing fixture was fixed; earlier heading/button wrapping was corrected after
inspecting screenshots. The first browser run passed normal navigation/login but
its short-window click assumed a wheel event jumped to page bottom. The actual
event moved252 pixels; the test now clicks the visibly reached CTA and requires
a successful topics response. earlier-browser-check.log and player/failure.png
are historical diagnostics; final player/result.json is authoritative. Initial
build logs are retained separately from the final camera/configuration build.

## Delivery and boundaries

Live http://localhost:3100/game/ now serves the final WebGL folder. Previous
ReleaseWebGL is preserved intact at
D:/GameTTS/GameGiaoDuc/Builds/BeforeStudentWebFidelity20261123. Same-volume directory
swap required no API restart. The Builds junction was verified before operations;
no old build was deleted. Current Windows executable:
Builds/StudentWebFidelity20261123/Windows/GameGiaoDuc.exe. Earlier Windows folders
remain previous UI snapshots. Ctrl+F5 discards cached older web player payloads.

Settings, set/minigame selection and practice history continue to use their
existing web pages. Native Home history is explicitly curriculum history.
Other gameplay templates and the two arcade builds were retained in this visual
revision; their previous evidence is not a new full regression claim. Legacy
VerticalSlice remains a historical prototype outside current release scenes.

No auth/scoring/progression/schema/public REST contract, package/engine version,
external framework or original GDD change. Source ZIP was not repacked. Existing
SMTP/Internet/other-machine delivery gaps are separate. Human aesthetic acceptance,
independent review and a full native authenticated playthrough remain unclaimed.
Story016 is reopened/revised and left Ready for Review, not formally closed.

Actual changes: StudentWebFidelity/Style/StyleQueue/BuildQueue Editor helpers;
StudentLoginExtras and StudentViewportScale; LearningPathView; LearningPath scene,
Home/Auth/Canvas prefabs; generated font/sprites/metas; core WebGL template;
guarded QA helper/dispatch; design/authoring guide, story/epic/checkpoint/evidence.
Self-review checked UI-only ownership, late endpoint validation, repeated event
binding, password-mask reset, authored references and target/runtime separation.
