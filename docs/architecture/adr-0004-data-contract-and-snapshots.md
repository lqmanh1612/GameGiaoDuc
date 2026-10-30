# ADR-0004 — Dữ liệu PostgreSQL, revisions và transaction

## Status
Accepted — 2026-10-28. GDD §9 và yêu cầu user khóa data decisions trước slice.

## Decision
Giữ entities User, Topic, Level, Question, QuestionRevision, LevelQuestion,
GameSession, SessionItem, Submission, UserLevelProgress theo GDD. Thêm AuthSession
store riêng với GameSession. QuestionRevision là immutable; SessionItem giữ
revision_id, public presentation snapshot và private answer snapshot; GameSession
giữ rules snapshot/version. Public DTO tách riêng, tuyệt đối không serialize toàn
bộ Prisma entity cho người chơi. Một submission/item; FK không cascade phá history.

Finish và progress cùng transaction. Khóa session trước submit/finish và ràng buộc
unique ở DB; replay không tạo extra writes. History dùng completed sessions;
best score theo user/level/mode để không so điểm khác số đơn vị, best stars/unlock
ở user/level. Slice chỉ một level/mode nên giữ boundary, chưa triển khai toàn bộ
progress UI. Accuracy tổng tính theo units, không trung bình các phần trăm.

Prisma migration SQL có version trong source; không db push thay migration của
môi trường có dữ liệu. Seed Published demo revisions trong DB, không câu hỏi trong
Unity. Giao diện chưa có CMS không làm mất điều kiện nội dung từ server.

## Consequences
Session result giữ được sau logout/API restart. Dùng JSON có schema/version để
snapshot ba loại question tương lai, nhưng runtime chỉ cho mode đã implement.
Không auto sửa schema hoặc xóa DB khi startup. Seed idempotent, không overwrite
revision lịch sử. Prisma models và OpenAPI phải đi cùng contract version.

## GDD Requirements Addressed
GDD §5,9–10; TR-content-007, TR-progress-003, TR-history-001, TR-storage-001.

## Change Control
Đổi cấu trúc/core JSON shape cần ADR superseding, approval người dùng, migration
không mất lịch sử, compatibility strategy và integration tests. Không rewrite
migration đã áp dụng, không sửa score/history cũ do cập nhật content.

## Date
2026-10-28
