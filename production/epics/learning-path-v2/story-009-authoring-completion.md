# Story009 — Complete GDD authoring controls
Status: Backlog — user explicitly chose to retain current CMS2026-11-01.
ADR0010 deferred, not accepted; do not implement or apply proposed tables.
Stories004–007 technically done. This story is excluded from current acceptance
scope by the user's decision; retain it for a later approved extension.
Standard/Guided, QAstandard, lean. GDD§7/LP19 and full delivery scope. No TR registry
or control manifest available; trace directly to GDD. No implementation yet.
AC1: Topic/Unit metadata drafts private; save version409; publish title atomic,
ownership/parent guards; published positions immutable and legacy preserved.
AC2: Up/Down only for adjacent unpublished Unit/Level drafts, both versions advance;
stale/conflict/published neighbor rejects without partial data change.
AC3: From selected QuizSet author/publish new question and append draft membership,
optimistic hash guarded; no implicit republish/old snapshot mutation.
AC4: Read-only visual preview for all3modes, no GameSession/Submission/progress writes;
actual browser editing/sorting/error/retry and backend tests prove behavior.
Files planned after approval: additive Prisma migration/schema; cms metadata/order
handlers, CMS parent editors/preview/inline context, tests and evidence/docs.
Do not change auth transport, scoring, rule snapshots, fixed tuning or published
path placement. ADR0010 supersedes only ADR0006 metadata-edit deferral as specified.
