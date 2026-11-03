# ADR-0010 — Topic/Unit metadata drafts and final authoring controls

Status: DEFERRED TO BACKLOG2026-11-01. User explicitly chose to keep the current
CMS and backlog these items. This ADR is NOT accepted; no schema/implementation
is authorized by it. DDL remains an unapplied proposal outside migrations.
Depends on accepted ADR0002/0004/0005/0006/0008/0009. GDD v2 §7, LP19 and delivery.
ADR0006 explicitly deferred published Topic/Unit metadata edits until a draft design.

## Proposed decision

Add TopicDraft and UnitDraft, each one-to-one with its existing parent, with
title,sortOrder,version,updatedAt. Immutable owner/Topic links remain on existing
Topic/Unit; drafts cannot transfer ownership or move Unit to another Topic.
Migration creates two EMPTY tables only, no backfill or gameplay/history rewrite.
DDL proposal: proposals/cms-path-draft-schema.sql (not an applied migration).
Opening an editor lazily copies current metadata into a missing draft; new Topic/
Unit creation also initializes its private draft. Saving checks actor ownership
(Admin global), locks parent, requires expected version; stale409. Draft metadata
is never included in learner APIs. CMS content listing can include private drafts.

Publish validates names/ownership/parent publication, updates public metadata/status
and increments draft version atomically. A Topic/Unit that is already published
may change its TITLE through draft/publish; its sortOrder is locked. Published
Level movement/reordering stays prohibited under ADR0006. Legacy published orders
(including an inherited0) can remain unchanged when publishing a title edit;
new positions must satisfy existing positive integer validation.
Parent display names are current metadata, not new immutable gameplay revisions;
renaming never changes Level/QuizSet/Question revisions, answers, rules or results.
Existing session/learner API shapes and IDs remain unchanged.

Provide Up/Down controls for adjacent unpublished Unit/Level drafts only. Both
neighbors must be DRAFT and have no published revision/public position; otherwise
show the locked reason. Lock affected siblings in stable ID order; exchange source
reserved positions and draft positions atomically, increment both draft versions.
Use a transient transaction-only spare position if necessary for unique indexes;
no invalid intermediate position may commit. Never shift a published neighbor,
delete progress, silently insert a reordered published path or version the path.
Topic ordering is editable only before first publication. Existing published
ordering remains stable. Creating new content follows existing publication rules.

Finish existing-architecture authoring conveniences: create/publish a question
from the selected QuizSet flow then append its ID to that set's mutable draft
membership using expectedHash; it must not republish the QuizSet/Level implicitly.
Add a read-only visual minigame sample to Level preview using existing private
preview data. It never creates GameSession/Submission/progress. Reuse the question
editor and validation rather than a separate scoring implementation.

Retain fixed authorized tuning: Classic/TF10questions×15seconds; Matching5boards×
45seconds and2000ms grace; pass60/stars60/80/90; base/speed/combo formula unchanged.
Do not add threshold/count/timer tuning UI, JWT/Bearer, password reset, classrooms,
multiplayer, media or a permanent moderation-lock schema under this ADR.

## Compatibility and rollout

Backup DB and verify protected gameplay tables before/after additive migration.
No existing migration edit, DROP, restore-over-live or old JSON/rule mutation.
Nullable private draft inclusion is additive. No Unity source/build change is
planned: public Topic/Unit DTOs are unchanged. Old clients continue to read only
published metadata. Rollback disables new authoring endpoints/UI while retaining
draft tables and all content/history; no destructive down migration.

## Acceptance and approval

Approve the two tables, lazy draft copy, title-only published edits and locked
published order before implementation. Test student never sees draft names,
foreignTeacher403, Admin global edits preserve owner, optimistic/concurrent409,
atomic publish and parent validation, unpublished adjacent Up/Down, published
neighbor denied with no partial swap, legacy order preservation, immutable active
sessions/history/progress, inline question stale hash behavior, visual preview
has no gameplay writes, and actual browser controls/loading/errors.
This closes authoring gaps; it does not substitute for educator/usability sign-off
or claim hosted production deployment. All files stay inside GameGiaoDuc.
