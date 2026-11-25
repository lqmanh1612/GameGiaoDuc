# Four UX improvements before pilot — 2026-11-25

User authorized the first four recommendations: student navigation, prominent
wrong-answer review, clear authoring state/validation, actionable teacher History.
Standard/Guided; manual scoped implementation, no independent review claimed.
Existing ADR0002/0003/0004/0011/0013/0015/0017/0019 remain authoritative.
No authentication, scoring, schema or stored snapshots change. No new minigame.

Acceptance:
1. Practice shows class/set/play/results context and explicit return links;
   student login explains native/browser session separation without sharing tokens.
2. Results prioritize submitted accuracy and wrong-answer review, explain the
   next action, handle perfect/zero/partial runs, and review makes no writes.
3. Shared Teacher/Admin editor shows per-question readiness and draft/published
   boundaries; incomplete questions cannot publish; server remains authoritative.
4. Teacher practice History shows per-set aggregates and difficult revisions
   (minimum five answers), matching weighted by pairs. Selected class+set can
   compare current enrollment with observed learners, never claim all-time absence
   or complete counts when a 5000-run cap truncated the report. Arcade outcomes
   remain unverified context. Scope and date filters remain server-enforced.

Validation: typechecks/build, isolated DB integration/security regressions,
browser student results/review/navigation and Teacher/Admin editor/History,
desktop/mobile overflow/screenshots. Changes target CMS/web practice only;
Unity official screens and player binaries remain unchanged in this slice.
Native/browser handoff explanation is presented at the student web login.
