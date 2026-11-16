# Story009 — Complete GDD authoring controls
Status: Done for local CMS scope. The user approved ADR-0010. All four ACs
were implemented and verified with a Chromium run on isolated PostgreSQL.
The additive migration was then applied to the local application database.
Standard/Guided, QAstandard, lean. GDD§7/LP19 and full delivery scope. No TR registry
or control manifest available; trace directly to GDD.
AC1: Topic/Unit metadata drafts private; save version409; publish title atomic,
ownership/parent guards; published positions immutable and legacy preserved.
AC2: Up/Down only for adjacent unpublished Unit/Level drafts, both versions advance;
stale/conflict/published neighbor rejects without partial data change.
AC3: From selected QuizSet author/publish new question and append draft membership,
optimistic hash guarded; no implicit republish/old snapshot mutation.
AC4: Read-only visual preview for all3modes, no GameSession/Submission/progress writes;
actual browser editing/sorting/error/retry and backend tests prove behavior.
AC1/AC2 evidence: production/qa/evidence/cms-path-drafts/result.json.
The browser verified Topic and Unit title privacy, publication, draft-only
sibling moves, both version increments, foreign Teacher and Student denial,
and rejection of stale writes and a published neighbor. Backend regression 12/12.
Local migration and API smoke evidence: migration-applied-local.json in that
directory. All 24 existing tables matched before and after migration.

Evidence for AC3/AC4: production/qa/evidence/cms-authoring/result.json.
The inline flow keeps the expectedHash, rejects a stale membership update,
and requires an explicit retry after reloading. The published revision is
unchanged. Visual preview renders all three modes and sends no gameplay writes.
Do not change auth transport, scoring, rule snapshots, fixed tuning or published
path placement. ADR0010 supersedes only ADR0006 metadata-edit deferral as specified.
