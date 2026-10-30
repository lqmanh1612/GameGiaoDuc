# Story 001: Login → Quiz → Persisted Result trên WebGL/Windows

> **Status**: Partial handoff — Windows verified; WebGL deferred by user
> **Last Updated**: 2026-10-28
> **Type**: Integration (secondary UI/Logic)
> **Estimate**: L
> **Layer**: Foundation/Core/Presentation
> **Manifest Version**: N/A — chưa có; cảnh báo đã ghi

## Context
GDD: C:/GameTTS/GDD/GDD_Quiz_Minigame_Education_MVP.md §4,7–13.
ADRs: docs/architecture/adr-0001-stack-and-boundaries.md,
adr-0002-server-session-auth.md, adr-0003-authoritative-scoring.md,
adr-0004-data-contract-and-snapshots.md. ADR Version: 2026-10-28.
Requirements: TR-auth-001, TR-session-001..007, TR-scoring-001..003,
TR-storage-001, TR-history-001, TR-platform-001.

## Acceptance Criteria
- Login đúng/sai rõ ràng; session server, CSRF; logout thu hồi; không JWT.
- Question/answer options từ Published DB revision; không answer key trong response.
- MCQ submit đúng/sai/timeout chấm server; base/speed/combo theo ADR-0003.
- Submit/finish replay hoặc cạnh tranh không cộng điểm/ghi kết quả trùng.
- Finish lưu kết quả và history đọc lại sau logout/login và API restart.
- Unity có loading/error/retry/result/history, không lưu secrets; Windows và WebGL
  cùng API. Có hai build và retained screenshot/evidence cho từng nền tảng.

## QA Test Cases
Backend integration với PostgreSQL thật: login/CSRF/fixation/logout, ownership,
answer concealment, đúng/sai/timeout, concurrent duplicate/conflicting submit,
finish idempotency và persisted history. Pure rules test biên floor/clamp/streak.
UI: login, 3 câu, finish, history, logout/relogin; ghi ảnh và kết quả thật.

## Out of Scope
CMS React hoàn chỉnh, đăng ký UI đầy đủ, ba modes đủ MVP, deployment production,
multiplayer/Knowledge Defense. Không tuyên bố slice là toàn bộ MVP.

## Dependencies
ADRs Accepted trước code; PostgreSQL và dependencies; Unity build modules.

## Test Evidence
See production/qa/evidence/vertical-slice/report.md.
Backend: TypeScript check and all 3 test groups pass against real PostgreSQL.
Windows: development build succeeds, real UnityWebRequest flow completes;
result JSON, screenshot and database comparison retained.
WebGL: module installer failed; no build/browser pass. User explicitly requested
Windows handoff with WebGL unfinished on 2026-10-28. Story is not Done.

## Files
Backend/, Assets/_Game/, docs/architecture/adr-0001..0004,
docs/api/, production/qa/evidence/vertical-slice/.
