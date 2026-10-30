# Vertical Slice REST contract v1

Base: `/api/v1`. JSON UTF-8. Auth/scoring/data decisions: ADR-0001–0004 in
`docs/architecture`. This contract implements Classic Quiz only; it does not
claim completion of the three-mode MVP or CMS. Published content is seeded into
PostgreSQL; Unity contains no question text or private answer keys.

## Authentication

1. `GET /auth/csrf` → `{csrfToken}` and anonymous HttpOnly session cookie.
2. `POST /auth/login` `{username,password}`, with `X-CSRF-Token` and cookie →
   `{user:{id,displayName,role},csrfToken}`. Session ID and CSRF rotate on login.
3. Cookie is sent by browser/UnityWebRequest. Every POST uses the latest token.
4. `GET /auth/me` → `{user}`; `POST /auth/logout` `{}` destroys session.

WebGL and API share one origin. Local demo runs at `http://localhost:3100/game/`.
Windows API default `http://localhost:3100/api/v1`, editable before login.
HTTP is for loopback development only. Production needs HTTPS and configured
proxy trust before secure cookies work; production deployment is out of scope.

## Play

| Request | Body | Response |
| --- | --- | --- |
| GET /levels | — | `{levels:[{id,title,isUnlocked,bestStars}]}` |
| POST /game-sessions | `{levelId,mode:"CLASSIC_QUIZ",requestId:UUID}` | `{id,status,totalItems}` |
| GET /game-sessions/:id/current-item | — | `{status:"QUESTION",id,sequence,totalItems,text,options:[{id,text}],deadlineAt,serverTime}` or terminal status |
| POST /game-sessions/:id/submissions | `{itemId,selectedOptionId:string\|null}` | `{correct,timedOut,awardedScore,speedBonus,comboBonus,totalScore,streak}` |
| POST /game-sessions/:id/finish | `{}` | Result below |
| GET /history | — | `{results:[Result]}`, latest 50 completed sessions |

Result: `{sessionId,levelId,status:"COMPLETED",score,correctUnits,totalUnits,accuracy,stars}`.
Private snapshots include answer keys; public question DTOs never include them.
First retrieval starts the item deadline; repeating GET does not reset it.
Unity displays a server-relative countdown, but only server receipt time scores.
After the deadline MCQ earns zero; exactly at the deadline a correct answer keeps
base/combo with zero speed bonus, per ADR-0003. Null submits a blank answer. Every item must be
submitted before finish, including timeout via a null submission. Client retries
use the exact original payload. Create request IDs are scoped to the learner.
Submitting another payload for an already answered item returns 409. Finish is
idempotent. Database transactions serialize submissions and update result,
personal best and next-level unlock atomically.

## Failure and compatibility

Errors: `{error:{code}}`. 400 invalid input; 401 login required/invalid credentials;
403 CSRF/origin/locked level; 404 inaccessible session/item; 409 conflicting or
incomplete state; 429 login limit; 500 generic internal error without secrets.
Transport timeout: Unity 20 seconds. No automatic POST retry with a new identity.
Returning to login does not delete an unfinished server session. This slice has
no cross-device resume UI, registration UI, password reset, CMS editor, TF/Matching
UI, abandonment cleanup job or production deployment configuration.

Breaking auth, scoring or schema changes require a reviewed ADR superseding the
accepted decision, impact analysis, user approval and updated migration/tests.
