# ADR-0007 — True/False extension using the existing option/snapshot contract

Status: Implementation record for user-authorized scope, 2026-11-01.
Governing decisions ADR0001–0006 remain accepted. This records an additive mode
implementation under the user's explicit instruction to implement True/False;
it does not approve a change to existing authentication/scoring/persisted shapes.
Depends on technical CMS/Classic closure before implementation.

## Decision
Use existing Question.type TRUE_FALSE and LevelRevision.gameMode TRUE_FALSE;
both are already string fields in the adopted GDD/Prisma model. Keep the existing
serialized content `{text,explanation,options:[{id,text}]}`, private `{optionId}`
key, `{itemId,selectedOptionId}` submission and immutable revision/snapshot chain.
TF uses exactly canonical options `true`/`false` with labels Đúng/Sai. The Teacher
chooses a boolean answer, represented by its canonical option ID at this boundary.
No arbitrary extra TF option, answer text or change of Question.type after create.
No new table/migration or rewriting historical JSON. MCQ payload remains compatible.

CMS Question create accepts optional type (default MULTIPLE_CHOICE); draft/save
validates same immutable Question type. Level fields accept optional gameMode
(default CLASSIC_QUIZ for existing callers). Supported publish modes are Classic
and TF, fixed10items/15seconds/pass60/stars60/80/90. QuizSet becomes mode-independent:
at least1 valid published supported question to publish; each Level independently
requires10 matching questions. Mixed sets pin all selected revisions; sessions
filter by matching Question.type. Old revisions/sessions/results remain unchanged.

## Compatibility and verification
Shared option evaluator/scoring/transaction/retry remains authoritative. UI routes
from the server mode, uses an editable TrueFalseScreen prefab and exactly two
large buttons without MCQ A/B prefix. Old build distributions predate TF support;
ship and test newly built Windows/WebGL clients together before TF acceptance.
Unknown modes remain disabled/refused. Cookies unchanged on both platforms.
Tests must cover mixed filtering, incomplete set/type count, boolean choices,
wrong/timeout, duplicate/conflicting submission, mode revision switches preserving
old session and best progress. Source/GDD/ADR permission controls remain binding.

This adapter preserves the existing exact JSON shape instead of introducing
answerBoolean/selectedBoolean fields or silently migrating MCQ records. Any future
board payload, timer grace or persisted shape change needs a separate approved ADR.
