# Learning Path v2 — implemented data and API boundaries

Authority: external GDD v2.0, ADR-0002/0003/0005. This describes the scoped
Learning Path + Classic milestone, with minimum CMS publication now implemented under ADR-0006.

```mermaid
erDiagram
  User ||--o{ Topic : owns
  Topic ||--o{ Unit : orders
  Unit ||--o{ Level : orders
  Level ||--o{ LevelRevision : versions
  LevelRevision }o--|| QuizSetRevision : pins
  QuizSet ||--o{ QuizSetRevision : versions
  QuizSet ||--o{ QuizSetItem : drafts
  QuizSetItem }o--|| Question : selects
  Question ||--o{ QuestionRevision : versions
  QuizSetRevision ||--o{ QuizSetRevisionItem : pins
  QuizSetRevisionItem }o--|| QuestionRevision : references
  User ||--o{ GameSession : plays
  GameSession }o--o| LevelRevision : pins
  GameSession }o--o| QuizSetRevision : pins
  GameSession ||--o{ SessionItem : snapshots
  SessionItem ||--o| Submission : answers
  Question ||--o| QuestionDraft : edits
  Level ||--o| LevelDraft : edits
  Unit ||--o{ LevelDraft : draft_unit
  QuizSetRevision ||--o{ LevelDraft : draft_source
  User ||--o{ UserLevelProgress : unlocks
  Level ||--o{ UserLevelProgress : tracks
  User ||--o{ UserModeBest : scores
```

Published pointers select immutable revisions. SessionItem stores presentation
and private answer snapshots; a later publication cannot alter an active run.
New sessions require revision references. Historical sessions retain nullable
references and their original snapshots/results. No historical result is rewritten.

Migration `202610280002_learning_path` is additive, transactional and backfills
one Unit and pinned content revisions for each legacy level. A disabled TEACHER
owns imported content; PLAYER becomes STUDENT. Legacy Topic/LevelQuestion fields
remain for compatibility/history. Session creation now rejects client-selected
mode: the v2 client sends levelId and a stable requestId. The old Windows slice
is historical evidence and must not be used against this updated API.

Ordering is Topic → Unit.sortOrder → Level.sortOrder. The first published level
in each Topic is open. Passing unlocks its successor across Unit boundaries.
Best stars/score and stored unlocks never decrease. Classic and True/False use the existing option contract in
the current continuation. An unsupported published mode is visible with an explanation,
but the server refuses session creation. Missing question count returns 422.

Authentication remains server-side cookie + CSRF on BOTH platforms. WebGL uses
same-origin browser cookie handling; Windows uses UnityWebRequest's cookie jar.
No Bearer token or credentials in PlayerPrefs. Expiry QA changes only the local
test learner's PostgreSQL session expiry; it adds no bypass endpoint.

Scoring remains ADR-0003: base 100, floored speed bonus up to 50, combo capped at
50, 60% pass, stars at 60/80/90%. Server timestamps and snapshots are authoritative.
GET current-item whitelists public text/options and never returns keys/explanation.
After a submission, feedback includes the answer text and explanation. Retry
reconciles GET session before replaying the same item/answer; duplicate item
submissions are idempotent and conflicting answers return 409.

CMS draft/publish boundaries: one QuestionDraft per Question and one LevelDraft
per Level, version409, FK Restrict, no history rewrite. QuizSetItem remains mutable
draft membership; QuizSetRevisionItem immutable. Actual migration202610300003.

Matching (ADR0008 accepted2026-11-01) adds board JSON in existing immutable fields,
rules version2 and one official Submission per board. No SQL migration is needed.
SessionItem presentation has left/right arrays with opaque shuffled IDs; the
separate private key stores pairs. GameSession.totalUnits/Submission.totalUnits
count pairs; public totalItems counts5boards. Existing MCQ/TF rulesv1 and historical
snapshots remain unchanged. See adr-0008-matching-proposed.md and OpenAPI contract.

ADR0009 adds scoped Teacher/global Admin reports and account/moderation operations
without a schema change. Mean accuracy weights stored completed sessions equally;
weighted accuracy uses total correct/total units; groups pin session mode/QuizSet
revision. User role/active changes revoke target auth_sessions atomically and
never delete gameplay records. Active Admin locks/self-change guard protect access.

Limitations: published Topic/Unit draft editing, production
hosting and educator review of seeded fraction questions remain later work.
The GDD's referenced SVG wireframes were not present in the supplied GDD folder;
the implementation follows its textual layout and palette.

## Later accepted extensions

The older deferral above is historical: ADR0010 implemented TopicDraft/UnitDraft.
ADR0015 added PracticeRun/PracticeItem/PracticeAnswer, separate from official scoring.
ADR0017 adds User.verifiedEmail UNIQUE nullable/emailVerifiedAt nullable and
EmailToken (user FK Restrict, purpose, tokenHash UNIQUE, targetEmail, created/expiry/
consumed/revoked timestamps). Existing users retain null email until verification.
No backfill or recalculation of published revisions/game results/progress.
