# ADR-0008 — Matching board, per-pair accuracy and deadline acceptance

Status: ACCEPTED — 2026-11-01. User explicitly approved ADR-0008 and Matching implementation in chat. Filename retained for existing links.
Depends on ADR0002/0003/0004/0005/0006 and successful True/False verification.
GDD v2 §4.5, LP09/20. User requested this ADR before implementing Matching.

## Accepted decision

Keep one official submission per board, no synchronized draft-per-pair service.
Default5boards/session,45seconds/board,3–6pairs/board. Server validates IDs and
duplicate/empty normalized text per side; one-to-one mapping. Teacher chooses
content; server shuffles left/right arrays independently once when creating each
SessionItem snapshot. No key or explanation in public current-item DTO.

New Matching JSON only (existing MCQ/TF shape unchanged):
- Revision content: `{text,explanation,left:[{id,text}],right:[{id,text}]}`.
- Private answer key: `{pairs:[{leftId,rightId}]}`.
- Submission: `{itemId,pairs:[{leftId,rightId}]}`; omitted pairs count blank.
- Public item: `status=BOARD`, arrays plus item/timing fields. No private mapping.
- Feedback: correctPairs,totalPairs,canonical correct mapping AFTER submit, explanation,
  totalScore,streak,awardedScore and bonus breakdown.

Use **2000ms server receipt grace** for Matching only, with version2 rule
snapshot `{...existingRules,version:2,matchingGraceMs:2000}`. Existing version1
Classic/TF and old rules unchanged. Matching receipt timestamp is captured after the complete JSON body has been
received/parsed and before transaction/row-lock waiting; sending headers early
cannot reserve a deadline. Existing Classic/TF receipt behavior is unchanged.
Timer/receipt time from server; no client clock
or claimed completion time. Receive before deadline: normal remaining-time bonus.
At/after deadline through deadline+2000ms inclusive: accepted current board,
base+combo for correct pairs, speed0. Later: official zero-point timeout (mapping
cannot prove timely input), blanks/incorrect reset board streak. Grace is a bounded
late-acceptance policy, not proof that the client made choices before deadline.

Unity locks input at deadline and submits current mapping once; all retries use
GET session before replaying exactly the same board payload. Treat pairs as a map
and sort by leftId for idempotency: equivalent order yields original feedback,
different mapping409. Foreign/duplicate left/right IDs rejected400; invalid payload
must not consume the valid first submission. Zero-point expired boards can advance.

Accuracy denominator = sum(pair counts across all selected boards); GameSession
totalUnits counts pairs, while public totalItems counts boards. Per-board correct
units feed the same scoreUnits formula; streak advances only on perfect boards.
Each correct pair uses streak BEFORE board. Finish locks session and updates
progress/best once; pass60, stars60/80/90. No rescoring old history.

## Data impact, compatibility and rollback
Reuse existing tables and immutable JSON storage; no planned SQL migration.
Additive mode-specific JSON/DTO and rule v2 require explicit approval under AGENTS
and ADR0004 even without a new table. Readers accept version1 and Matching version2;
never change old JSON in place. Publish validates at least5 MATCHING questions.
Only new builds claim Matching support. Disable publication/new sessions of mode
on rollback while retaining all content/results/snapshots. Never drop or reset DB.

## Alternatives
Zero grace preserves strict current deadline but conflicts with desired timeout
auto-submit over real networks. Draft-per-pair improves connectivity recovery but
adds API/state/schema complexity and is explicitly deferred. Longer grace grants
more late decision time. The user approved the 2000ms policy in this ADR; it is an
explicit architecture decision supplementing the GDD.

## Approval gate and acceptance
User approved grace2000ms, exact pair JSON, rule version2 and pair denominator before
implementation. Tests:3/4 valid timed-out=75% accuracy, base/combo retained, speed0;
at deadline, grace edge/edge+1; duplicate/foreign/conflicting/reordered pairs; empty
board; unequal board sizes; perfect/nonperfect streak; old sessions unchanged;
Windows/WebGL actual auto-submit/retry and missing5boards publish rejection.
