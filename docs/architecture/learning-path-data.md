# Learning Path v2 — implemented data and API boundaries

Authority: external GDD v2.0, ADR-0002/0003/0005. This describes the scoped
Learning Path + Classic milestone, not a completed CMS publication workflow.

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
Best stars/score and stored unlocks never decrease. Only Classic is playable in
this milestone. An unsupported published mode is visible with an explanation,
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

Limitations: CMS CRUD/ownership/publication UI, TF/Matching execution, production
hosting and educator review of seeded fraction questions remain later work.
The GDD's referenced SVG wireframes were not present in the supplied GDD folder;
the implementation follows its textual layout and palette.
