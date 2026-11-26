# ADR 0021 Unified student application

Status: Accepted by explicit user direction 2026-11-26.

## Decision

All student presentation/gameplay runs in Unity and shares one authored source
for Windows and WebGL. Teacher/Admin CMS remains React on the web. Use the latest
approved UI: playful path, owl question/feedback/results and lesson milestones,
compact three-family illustrated practice chooser, and current Defense terrain,
six owls and projectile effects. Do not restore superseded student Home/screens.

Port registration, class/set selection, practice quiz/review/history and own-account
settings to Unity. Reuse the five existing mode implementations and public REST
contracts. Student navigation and returning from arcade stays in the application;
no Application.OpenURL for student functions. Teacher/Admin entry links may open CMS.
Entry, menus, forms and gameplay roots/templates are inspectable in scene/prefabs
before Play; dynamic content instantiates authored row/card templates only.

## Compatibility and boundaries

ADR0002 cookie/CSRF/TTL and role-specific login remain unchanged; no Bearer/JWT,
cookie bridge, schema change or API scoring/progression rewrite. Official and
practice remain distinct, including Matching full-board practice rules and
server-confirmed answers. Arcade outcomes remain unverified context; local
combat state is not restored after reload. Existing practice URLs are legacy
entry links, mapped to the corresponding native student route after verification.

Verified-email recovery uses existing ADR0017 endpoints and limits. Mail opens
in the user's mail application; Unity can accept the existing verification/reset
link explicitly, keep its token in RAM and redeem only on confirmation. No native
OS deep-link protocol or auth-policy change is introduced. SMTP is still deferred.

## Validation

Check current content from CMS, student registration/login, enrollment and sets,
all five modes, same-set replay/back, saved history and read-only review, quiz
resume, expiry/relogin/logout, account/password policies and network reconciliation.
Verify authored Hierarchy and current visuals, then stage actual production
Windows/WebGL players before promoting. Preserve accepted player backups, old
revisions, user data and external GDD/framework. A compile is not platform acceptance.
