# Architecture Decision Records

[ADR0022](adr-0022-neon-trial-database.md) ACCEPTED2026-11-26 for user-selected
Neon Postgres trial only; existing auth/scoring preserved, Render ingress pending.

[ADR0021](adr-0021-unified-student-unity.md) ACCEPTED2026-11-26 by explicit user
direction: all student UI/gameplay in Unity shared by Windows/WebGL using the
latest approved UI; Teacher/Admin CMS stays web. Presentation/routing integration
only; cookie/CSRF/scoring/progress/schema contracts remain unchanged. Story020.

[ADR0020](adr-0020-defense-local-combat.md) ACCEPTED scope2026-11-25: user-authorized
Knowledge Defense map/difficulty/tower upgrade. Local combat tuning only; existing
nine server prompts, academic scoring/auth/schema/history stay unchanged.


[ADR0019](adr-0019-login-portals.md) ACCEPTED2026-11-25: các form đăng nhập
chỉ nhận đúng vai trò của khu đã chọn; API chặn trước tạo phiên, CMS/Unity không
tự đi vào khu khác từ phiên cũ. Cookie/CSRF/TTL và RBAC giữ nguyên; không migration.

[ADR0018](adr-0018-admin-curriculum-editor-proposed.md) ACCEPTED2026-11-22:
Admin uses the shared inline question editor in an existing CURRICULUM Topic;
publishes a set, then explicitly attaches/previews/publishes a Level on the same
screen. Extends ADR0013's editor boundary without schema/auth/scoring changes.
Set publication never automatically repins existing Levels or historical sessions.

[ADR0017](adr-0017-account-recovery-proposed.md) ACCEPTED2026-11-22: optional
verified email, automatic single-use reset, Student account settings; no manual
Admin verification. EmailToken + nullable User email columns; cookie/CSRF/TTL and
official scoring unchanged. Real SMTP/domain acceptance is separate from QA capture.

[ADR-0013](adr-0013-my-sets-authoring.md) Accepted for the user-authorized
My Sets editor. Saves draft questions within a set and publishes/shares the
complete set atomically through existing revisions and classroom permissions.

Các quyết định đã chốt cho Vertical Slice, ngày 2026-10-28:

| ADR | Quyết định | Trạng thái |
| --- | --- | --- |
| [0001](adr-0001-stack-and-boundaries.md) | Unity; React/TypeScript CMS; Express/TypeScript; PostgreSQL/Prisma; giới hạn slice | Accepted |
| [0002](adr-0002-server-session-auth.md) | Server-side session, cookie opaque, PostgreSQL session store; không JWT | Accepted; Windows/WebGL runtime verified; revoke policy extended by0009 |
| [0003](adr-0003-authoritative-scoring.md) | Server authority; base/speed/combo; accuracy mở khóa; snapshot rules; deadline | Accepted |
| [0004](adr-0004-data-contract-and-snapshots.md) | Revisions/snapshots; một submission/item; transaction finish/progress; migrations | Accepted |

Các mặc định triển khai của slice được đánh dấu trong từng ADR. Chúng không thay
thế toàn bộ quyết định sản phẩm còn mở trong GDD. Ba câu demo là seed cấu hình;
MVP vẫn gồm Classic Quiz, True/False và Matching Pairs. CMS đầy đủ làm sau slice.

## Quy tắc thay đổi

Accepted 2026-10-30: [ADR-0006 CMS drafts](adr-0006-cms-drafts-proposed.md).
User explicitly approved QuestionDraft/LevelDraft and minimum Teacher CMS.
Applied additive migration202610300003 after verified backup.

Update 2026-10-28: [ADR-0005](adr-0005-learning-path-v2.md) supersedes the direct
LevelQuestion linkage for new sessions following the user's GDD v2 adoption.
ADR-0002 auth and ADR-0003 scoring remain binding; GDD v2 auth details are DRAFT.

Không tự thay cơ chế xác thực, công thức tính điểm, denominator hoặc schema sau
slice. Đề xuất phải ghi ADR superseding, phân tích tác động và phương án tương
thích, được người dùng duyệt trước implementation. Không sửa migration đã áp dụng
hoặc tính lại kết quả lịch sử. Phiên mới dùng rules mới có version; phiên đã tạo
giữ snapshot cũ. Cập nhật contract, migration và kiểm thử cùng thay đổi được duyệt.

Nguồn yêu cầu: GDD gốc tại `C:/GameTTS/GDD/GDD_Quiz_Minigame_Education_MVP.md`.
Không sửa hay nhân bản GDD. Architecture tổng thể v0.2 vẫn là bản nháp; các ADR
này chốt phần cần thiết cho Vertical Slice do người dùng yêu cầu triển khai.

## Continuation2026-11-01
[ADR0007](adr-0007-true-false-compatible-options.md) records the user-authorized
TF scope using the existing option/key/snapshot shape; Windows/WebGL technical
acceptance is recorded in production/qa/evidence/true-false/report.md.
[ADR0008](adr-0008-matching-proposed.md) is ACCEPTED by explicit user approval
2026-11-01: five 45-second boards, 3–6 pairs, server-controlled 2000ms grace,
pair payload and rules version2. Both platform gates passed; see matching/report.md.
Existing cookie/scoring/history decisions remain unchanged.

[ADR0009](adr-0009-admin-operations-proposed.md) ACCEPTED2026-11-01: conditional
user approval activated after Matching verification. Admin account/role/active
operations with last-Admin protection, revoke-on-change, global CMS moderation;
scoped reports. Cookie transport/TTL/scoring/schema unchanged; extends security
policy explicitly. Story007 may proceed.

[ADR0011](adr-0011-registration-and-classrooms-proposed.md) ACCEPTED:
user confirmed immediate Teacher self-registration, Admin curriculum versus
Teacher lessons through class codes, and persistent one-time class enrollment.
The technical policy is approved. Prisma migration, backend, CMS and Unity were
verified together on an isolated database with Windows and WebGL. The
[legacy-topic mapping](adr-0011-legacy-topic-mapping.md) was finalized after
comparison with the live database on 2026-11-15.

[ADR0010](adr-0010-cms-path-drafts-proposed.md) ACCEPTED and applied locally.
Story009 covers private Topic/Unit metadata drafts and draft sibling ordering,
plus the inline question and visual preview authoring flows.

[ADR0012](adr-0012-student-choice-practice-proposed.md) ACCEPTED for practice
only. Students choose published teacher Quiz Sets and compatible modes in class.
Practice runs remain temporary and separate from official progression and reports.

Update 2026-11-22: RAM-only storage above is superseded by
[ADR0015](adr-0015-practice-history-proposed.md), explicitly ACCEPTED by the user.
PracticeRun/PracticeItem/PracticeAnswer persist separate academic practice history;
official results/stars/unlocks remain unchanged. Client arcade outcomes are unverified.

[ADR0016](adr-0016-https-deployment-proposed.md) ACCEPTED 2026-11-22: single Linux
host with public Caddy HTTPS and loopback-only API/PostgreSQL, restricted proxy
trust and existing cookie/CSRF policy. No real host/domain exists yet; templates
and simulated app tests are not proof of public deployment.

[ADR0014](adr-0014-teacher-account-settings-proposed.md) ACCEPTED by user on
2026-11-18: teacher self-service display-name and password changes. Implemented
with current-password verification, CSRF, bounded passwords, rate limiting and
all-session revocation. Does not approve persistent practice reporting.
