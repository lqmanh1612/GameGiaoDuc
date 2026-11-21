# ADR-0015 — Persistent practice history and teacher reports

Status: ACCEPTED — user explicitly approved on 2026-11-22.
Supersedes only ADR-0012's RAM-only storage and exclusion from practice reports.
Depends on accepted ADR-0002, 0004, 0011, 0012, 0013 and 0014.

## Accepted behavior

Students keep choosing a teacher Quiz Set and any compatible minigame. Persist
practice separately from official Learning Path scores, stars, unlock and history.
Keep existing answer evaluation, question repetition policy and cookie/CSRF.
No new official points, pass threshold, ranking, or changes to scoring constants.

Teacher History gets separate Practice and Official views. Practice shows each
owned set, class, mode, learner, start/last activity/finish timestamps, answered
prompts out of required prompts, correct units out of total units, accuracy and
attempt status. Repeated prompts count as repeated answers; label this explicitly,
not as unique questions mastered. Matching accuracy counts each pair. Display
in-progress/abandoned/expired attempts separately from completed-answer metrics.
Only completed answer sequences contribute to the completed accuracy summary.

For Knowledge Defense and Monster Brawl, academic completion means all 9/3
required prompts answered. It does NOT prove survival/victory: gameplay runs on
the client. A finish event may record the client's game outcome as unverified
context, never authoritative score or a condition for academic progress. Do not
turn quiz completion into a claim that the student won the game.

## Additive data design

Three new Prisma tables, all generated UUIDs and FK Restrict:

- PracticeRun: studentUserId, classroomId, quizSetId, quizSetRevisionId,
  contentOwnerUserId captured at start, mode, title snapshot, status, createdAt,
  expiresAt, lastActivityAt, finishedAt; requestId unique with student for safe
  creation retries. States ACTIVE, ANSWERED, ABANDONED, EXPIRED. ANSWERED means
  the complete required answer sequence was received by the server.
- PracticeItem: runId + index unique, questionRevisionId, public presentation
  snapshot, private answer snapshot and explanation. Preserve the shuffled/
  repeated sequence through API restart and content updates.
- PracticeAnswer: itemId unique, canonical answer, correctUnits, totalUnits,
  feedback snapshot, answeredAt. Retry same payload returns same feedback;
  different payload returns 409. Answers are ordered and written under a run lock.

Accuracy is derived from stored answers; never accept correct/score/timing from
the client. Client gameplay outcome is optional unverified run metadata, separate
from status/academic metrics. No password, cookie or token is stored in these tables.

Keep one active run per student; creating a new run marks the old one ABANDONED,
not deleted. Preserve the one-hour lifetime; expired runs stay readable in history
but cannot accept more answers. Resolve expiry consistently at reads/writes.
Use bounded pagination/date filters; never return another student's answers or
private answer snapshots. No automatic history deletion/backfill is authorized.
Storage growth and future retention policy remain a deployment follow-up.

## Access and contracts

- Student accesses only own runs, after current class membership/content access
  checks for active play; own historical summary stays readable after class exit.
- Teacher reads practice reports only for their owned sets and classes, checked
  against session identity and stored ownership, including archived class history.
- Admin reads system reports using existing role policy. Removed/disabled users
  cannot use old cookies to bypass current permission checks.
- Extend /practice/runs DTOs compatibly; optional requestId on creation, same
  existing answer payload. Add authenticated student practice history and a
  teacher/admin reporting endpoint separate from /reports official aggregates.
- OpenAPI, CMS History and browser/Unity clients must be updated together.

## Migration and compatibility

After approval: take a consistent private backup, generate a new versioned Prisma
migration, rehearse it on a copy and compare IDs, revisions, sessions, submissions,
results, progress and existing row counts. Existing published pointers and applied
migrations remain untouched. RAM-only runs before rollout cannot be reconstructed;
show a reporting start boundary rather than fabricated old results.

Deploy backend and clients as a unit. New tables start empty. Rollback disables
new reporting/writes and leaves stored history intact; never DROP tables or restore
an old backup over newer user results. Do not apply production migration before
successful rehearsal and backup verification.

## Acceptance tests

All five modes: publish/share -> student selects set/mode -> answer -> finish or
abandon -> relogin/restart -> student history and teacher report agree with DB.
Verify same-answer retries, concurrent create/answer, stale/different retries,
expiry, interrupted sessions, repeated questions, per-pair accuracy, revision
pinning and archive behavior. Reject other students, other teachers and removed
members for active play; do not leak private keys. Confirm official histories,
progress, stars, points and existing published revisions are unchanged.

## Implementation and rollout

Migration 202611220006_practice_history was rehearsed against a restored copy of
all 26 preexisting tables, then applied locally after approval. Old application
rows were identical before/after; only migration metadata gained one row.
All five modes persist separately; server restart/concurrency/ownership checks
pass on a disposable database. See production/qa/evidence/practice-history.
Actual Internet deployment remains a separate ADR-0016 acceptance gate.
