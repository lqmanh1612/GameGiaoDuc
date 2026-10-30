# ADR-0001 — Stack và ranh giới Vertical Slice

## Status
Accepted — 2026-10-28. Người dùng duyệt stack trong chat và yêu cầu xây slice.

## Decision
Unity 6000.3.12f1 C# cho WebGL/Windows x64; Node.js + Express + TypeScript API;
PostgreSQL và Prisma; CMS sau này React + TypeScript. Một modular monolith,
client không kết nối DB, không nhúng câu hỏi hoặc answer key trước trả lời.
Slice dùng Classic Quiz, ba câu trong DB, login → session → submit → finish →
history. Không phải MVP đủ ba minigame/CMS. CMS chưa cần để kiểm chứng slice.

## Consequences
Seed có thể dùng thay CMS nhập nội dung demo, không dùng thay nguồn API/DB.
Development PostgreSQL local/embedded vẫn là PostgreSQL thật. Không tự đổi engine,
stack hoặc ORM. Major versions/lockfile cần giữ nhất quán với client được generate.

## Engine Compatibility
UnityWebRequest bất đồng bộ; WebGL same-origin với API, Windows cùng JSON API.
Phải kiểm thử cả build; Editor pass không đủ. Code trong Assets/_Game, tests trong
Assets/_Game/Tests; backend ngoài Assets. Không chỉnh framework/GDD gốc.

## GDD Requirements Addressed
GDD §0–2,7–13; TR-platform-001, TR-content-008, TR-api-001, TR-storage-001.

## Change Control
Thay stack/boundary cần ADR superseding, lý do, tác động migration/contracts,
phê duyệt người dùng và tests. Không sửa Accepted decision để che thay đổi.

## Date
2026-10-28
