# Story011 — Tiếp tục và ôn lại lượt luyện tập

Epic: learning-path-v2. Status: Ready for Review — local technical checks passed.
Last Updated: 2026-11-22. Formal closure remains separate from implementation.
Layer: Presentation. Type: UI, secondary Integration. Estimate: M.
Manifest Version: N/A — none exists. Workflow/QA standard, automation guided,
review lean from project.yaml rigor expansion. Director gates skipped at lean;
sequential self-review required, no independent sign-off. No sprint status/index.

## Context

User authorized student class→set→play→results→review/resume and UI consistency.
Source: design/quick-specs/student-learning-flow.md; GDD LP13/14 and §5; ADR0002,
0003,0004,0011,0012,0013,0015 Accepted. Versions: legacy unversioned decisions
read directly, trusted-unverified stamps; no claim of a TR registry/manifest.
ADR0015 preserves one-hour run expiry and separates practice from official scores.
Unity6000.3.12f1 is unchanged; this story edits web client only, no engine APIs.
Engine risk N/A for web-only edits; cross-client arcade-state resume excluded.

## Acceptance criteria and QA cases

1. Class→set→mode navigation uses explicit back links and consistent labels/styles;
   empty/loading/error states visible. Browser desktop/mobile screenshots.
2. Active quiz run URL reload/resume reads saved feedback and continues exactly
   at first unanswered question. Completed/expired/abandoned run shows results,
   not a new submission. Verify against server answer counts after reload.
3. Results show submitted accuracy, replay/back and read-only wrong-answer review;
   partial Matching included; unanswered keys never exposed. Review performs no POST.
4. Student history links results/quiz resume; arcade warns no battle-state restore.
   Unauthorized/removed-member reads show helpful retry/back without leaking content.

## Files

Planned: Backend/public/practice/{practice.js,practice.css,index.html},
CMS/PracticeHistory.tsx, Backend/scripts/verify-student-flow.mjs,
Backend/scripts/verify-completion.mjs and design/spec/checkpoint documentation.

## Dependencies and exclusions

Depends on implemented ADR0011/13/15 flows (evidence practice-history/report.md).
Unlocks Story012 recovery only after ADR0017 acceptance. No schema, auth, score,
timer/repetition changes; no Unity rebuild, arcade resume, new graded review mode.
Evidence: production/qa/evidence/student-flow/report.md and result.json: all four
ACs observed in browser QA. Five-mode regression passed under practice-history.
No source changes to Unity; engine build N/A for this web slice. Self-review used
CCGS code-review method, no independent sign-off. Screenshots visually inspected.
