# Story 006 — Matching Pairs
Status: Done — scoped Windows/WebGL technical acceptance2026-11-01; full MVP incomplete.
Last Updated2026-11-01. Type Integration/UI, Estimate L, Standard/Guided, Unity6000.3.12f1.
Source external GDD v2 §§4.5,5,7; LP02/09/10/13/15/18/20.
Depends on Story005 and explicit Matching ADR approval. Existing ADR0002/0003/0004
remain binding; do not implement draft-sync or grace changes without approval.
AC1: CMS validates3–6 unambiguous pairs/board, >=5 valid boards, preview/publish.
AC2: Unity independently shuffled columns, editable connections, submit once and
deadline auto-submit; server-owned acceptance window, correct pairs survive valid timeout.
AC3: Per-pair accuracy/base/combo, perfect-board streak, speed0atdeadline; retries
idempotent, snapshots/history preserved. Tests edge/grace/empty/conflict/foreign IDs.
AC4: Real Windows/WebGL gameplay + LP09/20 and cross-mode progression evidence.
Files/evidence to finalize after ADR; engine risk not assessed until concrete board design.

Readiness: governing ADR0002/0003/0004/0005/0006/0008 accepted; no new SQL migration.
Implementation notes: remap board IDs to opaque session IDs, independently shuffle
columns, freeze snapshot; exact complete-body receipt timestamp before DB locks.
Tests must separate item-count5 from pair-denominator15..30, compare grace edges
and canonical-map retries. Standard/Guided, lean self-review, no control manifest
or TR registry present; trace directly to GDD LP IDs.
Actual files: Backend/src/{matching,rules,content,cms,app,learning-path}.ts;
Backend/tests/{matching,matching-rules,learning-path}.test.ts; CMS/src.tsx/style.css;
Assets/_Game/Scripts/LearningPath/{MatchingBoardView,MatchingLines,PathDtos,
LearningUiCatalog,LearningPathController,LearningPathView}.cs; Editor/MatchingUiSetup.cs,
Editor/UiPrefabChecks.cs; MatchingCard/MatchingScreen/MatchingFeedbackScreen prefabs
and catalog. QA scripts verify-matching-{cms,webgl,platforms,compatibility}.ts,
verify-player-result.ts, backup-before-matching.ts,rehearse-backup-restore.ts;
API/data/CMS/prefab docs and production/qa/evidence/matching/.
AC1 PASS: CMS browser create/preview/publish5boards; backend3–6card/key validation
and4/5publication422. AC2 PASS:43Unitychecks and actual Windows/WebGL shuffled
lines,45second current-map auto-submit. AC3 PASS:10backendgroups, exact grace,
weighted14/22 denominator, canonical replay and immutable revision tests.
AC4 PASS: Windows19/20 and WebGL17/20, each5submissions; partialtimeout300points
speed0; WebGL lost committed response reconciled with no second POST. Platform
proof sameaccount/Level/history,best3stars preserved. Matching→Classic successor
locked before pass/unlocked after with old QUESTION/15second contract.
Evidence: production/qa/evidence/matching/report.md. No independent sign-off.
Manual evidence-based closure under AGENTS (compatible story-done absent).
Run result: OBSERVED — Matching scoped technical acceptance complete.
