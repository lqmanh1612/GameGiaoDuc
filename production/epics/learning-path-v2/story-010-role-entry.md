# Story010 — Clear Student/Teacher/Admin entry flow
Status: Done (scoped technical verification)2026-11-03, explicit user request. Standard/Guided, QAstandard,
lean self-review. Existing ADR0002/0009 binding. No registration/classroom/schema/
auth/scoring changes; ADR0010/Story009 remain backlog.
AC1: Student login explains account issuance, links to Teacher/Admin portals;
API configuration hidden behind an explicit advanced control on desktop.
AC2: CMS entry explains3roles, actual authenticated role chooses appropriate
workspace; Student gets game link, Teacher authoring/reports, Admin accounts.
AC3: Role choice is navigation only; server role/ownership and cookies unchanged.
UI labels do not imply class registration or individual-student tracking exists.
AC4: Prefab references/layout and callbacks verified; actual CMS roles/browser
links, Windows/WebGL login/routes and basic game regression after rebuild.
Files planned: LoginPortalLinks/view and Auth prefab via Editor helper; CMS entry/
guide components, root navigation redirect, existing UI regression and browser
evidence. Source backup production/recovery/before-role-entry.

Acceptance evidence: production/qa/evidence/role-entry/report.md. AC1 Unity
AuthScreen prefab/callbacks51PASS, native/WebGL layouts inspected. AC2 CMS actual
Student/Teacher/Admin browser tests PASS,390px responsive layout verified. AC3
Teacher choosing Admin remains Teacher; Student cannot author; backend11groups
PASS and only root navigation changed. AC4 new Windows/WebGL builds succeeded,
native Classic10/10 with persisted1840score and cookie expiry/relogin/logout
verified; actual WebGL Teacher/Admin popups and Student authenticated topics PASS.
Lean sequential self-review only; no independent reviewer or new usability
sign-off claimed. Other-machine setup still deferred under Story008 exception.
