# GDD v2 alignment — 2026-10-28

Primary design source: C:/GameTTS/GDD/GDD_QuizLearningPath_v2_0.md, read in full.
Original GDD remains untouched. Current delivery scope: Learning Path + one
complete 10-question Classic Quiz level; not all three modes simultaneously.

| GDD proposal | Current decision |
|---|---|
| Windows opaque Bearer (§0/6.2/10) | NOT APPROVED. User explicitly retained cookie server sessions for Windows/WebGL; ADR-0002 authoritative. |
| SameSite=Lax; longer student TTL | DRAFT, not applied. Strict / 30-minute idle / 8-hour absolute retained. |
| AuthSession token_hash schema | DRAFT tied to unapproved auth redesign; PostgreSQL express-session store retained. |
| Topic→Unit→Level, QuizSet/Level revisions, STUDENT | Adopted in ADR-0005 per user's GDD v2 update request; migration preserves history. |
| Configurable star thresholds | This delivery retains 60/80/90 and pass60 per ADR-0003; no new threshold editor. |
| Matching grace | Deferred together with Matching implementation; no silent change to current Classic timing. |
| Full Teacher CMS, all three games | Deferred by explicit priority on path + Classic. Published seed enables real API/UI validation, not claimed as CMS proof. |
| SVG wireframes | Referenced directory absent. Text layout specification used; no copied reference art. |

Cookie verification required: login, authenticated API, expiry and logout through
real UnityWebRequest on Windows and WebGL. If Windows cookie transport fails,
report it and propose a superseding ADR; do not implement Bearer without approval.

## Continuation2026-11-01
The original deferral table above is historical. Minimum Teacher CMS is now
implemented under acceptedADR0006, with Windows gameplay/auth proof added and
visual proof pending. User authorized TF→MatchingADR→Matching→Dashboard/Admin
next. Fixed thresholds/cookie policy remain authoritative; Matching grace still
requires explicit approval. OpenAPI now covers CMS and ERD includes both drafts.
