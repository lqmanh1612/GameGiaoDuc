# True/False — compatible option representation

Scope authorized2026-11-01 after CMS/Classic technical acceptance. ADR0002 cookie,
ADR0003 score/deadline/threshold and ADR0004 immutable snapshots remain unchanged.
No new database model/migration. See ADR0007 for implementation record.

POST /api/v1/cms/questions:
```json
{"type":"TRUE_FALSE","text":"Một phần hai bằng hai phần tư.","explanation":"Nhân tử và mẫu với2.","options":[{"id":"true","text":"Đúng"},{"id":"false","text":"Sai"}],"correctOptionId":"true"}
```
The Teacher boolean choice is encoded by the canonical option ID true/false using
the exact existing option/key schema. It is not a truthy-string comparison: server
compares selectedOptionId to the private optionId. Exactly2canonical choices with
the labels above required at publish; incomplete drafts may be saved and corrected.
Question.type cannot change after create (409 QUESTION_TYPE_IMMUTABLE); create a
new question for another type. Missing type defaults MULTIPLE_CHOICE for existing callers.

POST /cms/levels and /draft accept gameMode TRUE_FALSE (or CLASSIC_QUIZ default).
Both use count10,seconds15,pass60,stars60/80/90. QuizSets can contain published MCQ
and TF; publishing needs at least1 valid supported question, while publishing each
Level requires10questions of its matching type. Preview returns availableCount,
the matching first10 private question revisions and detailed problems. A Level
pins a QuizSetRevision; publishing a new set does not automatically change it.

Learner APIs retain existing shapes:
- create-session: levelId + requestId, never a client-selected mode.
- current-item: status QUESTION, text/options/timing, never private key/explanation.
- submission: itemId + selectedOptionId ("true", "false", or null timeout).
- feedback/result/retry/history unchanged. Wrong/timeout resets streak; accuracy
  uses answered units, not speed points. Identical replay returns saved feedback.

Unity gets gameMode from session response, selects TrueFalseScreen prefab and uses
the shared transport/timer/feedback/results. Two choices have no MCQ A/B prefix.
Only new TF-capable builds claim this mode; older player builds remain historical.
Matching stays unavailable until its ADR and code are complete. No grace introduced.
