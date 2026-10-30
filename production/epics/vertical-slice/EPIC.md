# Epic: Vertical Slice Classic Quiz

Layer: Foundation/Core/Presentation integration.
Status: Partial handoff — Windows verified; WebGL deferred by user.
Source: GDD §7–13 và yêu cầu user 28/10/2026.
ADRs: ADR-0001..0004 Accepted, version 2026-10-28.

Scope: login bằng server session → câu hỏi PostgreSQL qua API → trả lời MCQ →
server score → lưu session result/history; build và kiểm chứng WebGL/Windows.
Không CMS hoàn chỉnh, không thêm future game modes; nội dung seed trong DB.

## Stories
| # | Story | Status |
| --- | --- | --- |
| 001 | story-001-login-quiz-result.md | Partial handoff; not Done |
