# Architecture Decision Records

Các quyết định đã chốt cho Vertical Slice, ngày 2026-10-28:

| ADR | Quyết định | Trạng thái |
| --- | --- | --- |
| [0001](adr-0001-stack-and-boundaries.md) | Unity; React/TypeScript CMS; Express/TypeScript; PostgreSQL/Prisma; giới hạn slice | Accepted |
| [0002](adr-0002-server-session-auth.md) | Server-side session, cookie opaque, PostgreSQL session store; không JWT | Accepted; Windows transport đã chạy thật, WebGL còn chờ kiểm chứng |
| [0003](adr-0003-authoritative-scoring.md) | Server authority; base/speed/combo; accuracy mở khóa; snapshot rules; deadline | Accepted |
| [0004](adr-0004-data-contract-and-snapshots.md) | Revisions/snapshots; một submission/item; transaction finish/progress; migrations | Accepted |

Các mặc định triển khai của slice được đánh dấu trong từng ADR. Chúng không thay
thế toàn bộ quyết định sản phẩm còn mở trong GDD. Ba câu demo là seed cấu hình;
MVP vẫn gồm Classic Quiz, True/False và Matching Pairs. CMS đầy đủ làm sau slice.

## Quy tắc thay đổi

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
