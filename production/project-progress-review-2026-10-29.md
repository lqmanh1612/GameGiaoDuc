# Rà soát tiến độ — 29/10/2026

Phạm vi rà soát: tài liệu, mã nguồn, schema, build artifacts và bằng chứng QA đã
lưu. Không chạy lại test/build trong lần rà soát này; không xác nhận dịch vụ hiện
đang online. GDD gốc và framework bên ngoài được giữ nguyên.

## Kết luận
Learning Path + một level Classic 10 câu đã có implementation và development
build Windows/WebGL được kiểm chứng bằng smoke thực. Story 002 Ready for Review;
chưa có review/nghiệm thu độc lập. Chưa hoàn tất toàn bộ MVP theo GDD v2.

| Hạng mục | Trạng thái và giới hạn |
|---|---|
| Baseline kiến trúc | ADR-0001–0005; cookie session theo 0002, scoring theo 0003; 0005 đổi liên kết nội dung có bảo toàn lịch sử |
| Dữ liệu/API | Topic→Unit→Level, QuizSet/Level revisions, snapshots, progress/history; migration và seed có sẵn |
| Learning Path | UI động, khóa/current/completed/disabled, detail, scroll; fixture 12 level và chữ Việt dài đã chụp kiểm tra |
| Classic | 10 câu, deadline/score/combo, feedback, result/replay/history; server chấm và lưu |
| Windows/WebGL | Build tồn tại; auth proofs đều login/authenticated/expired/relogin/logout=true |
| Backend tests | Báo cáo lần trước 4/4 nhóm đạt; source kiểm thử có 5/10 fail, 6/10 pass, unlock xuyên Unit, replay, revision pinning, idempotency |
| CMS | Chưa có thư mục/source CMS; dữ liệu demo dùng seed. Chưa đạt Teacher authoring/publish workflow LP-01/11 |
| True/False, Matching | Chưa triển khai gameplay, được hoãn theo phạm vi người dùng |
| Dashboard/production | Chưa hoàn thiện dashboard, HTTPS deployment, educator review, nghiệm thu toàn bộ LP-01..20 |

Kết quả smoke Windows: b1c9d0a6-5d7e-4ef9-b8b4-cc4250674f58.
WebGL: d4fff2ef-6c41-412d-a11b-4f0b63907b94. Mỗi lượt chọn đáp án đầu tiên,
2/10 đúng, 298 điểm, 10 submissions; không dùng các lượt này làm bằng chứng đạt
ngưỡng qua bài. Ngưỡng qua bài được kiểm tra riêng trong backend integration.
Script verify-platform-history đã xác nhận hai lượt cùng tài khoản/lịch sử.

## Chênh lệch tài liệu và rủi ro
1. project.yaml/stage.txt còn Systems Design. Theo hướng dẫn stage trong CCGS
   start, có accepted ADR phù hợp ít nhất Technical Setup. Cần đối soát gate trước
   khi chốt stage; không tự suy ra Production chỉ từ việc đã có code/build.
2. architecture.md v0.2 DRAFT còn ghi chưa sẵn sàng viết code/chưa có accepted
   ADR. ADR index vẫn nhắc GDD cũ và seed 3 câu. Cần cập nhật nguồn/ranh giới hiện tại.
3. Epic Learning Path ghi In Progress và WebGL deferred, trong khi Story 002 đã
   Ready for Review. Checkpoint/report có nhiều mục lịch sử trái trạng thái cuối;
   nên tách lịch sử và một phần trạng thái hiện hành để tránh hiểu nhầm.
4. Báo cáo build đếm Windows 7 errors/491 warnings, WebGL 15 errors/388 warnings.
   Có lỗi transport MCP trong log và player thực chạy được; chưa có bằng chứng
   phân loại từng warning/error. Không gọi đây là build sạch hoặc release-ready.
5. Còn QA thao tác chuột/bàn phím, accessibility, mất mạng/timeout/500/retry trên
   UI và duyệt nội dung giáo dục. Không thay những kiểm tra này bằng smoke nhanh.

## Thứ tự đề xuất
1. Code review + QA bổ sung cho Story 002; phân loại toàn bộ lỗi/cảnh báo build,
   kiểm tra phục hồi khi mạng lỗi và thao tác người dùng trên hai nền tảng.
2. Đồng bộ architecture/ADR index/epic/checkpoint; đề xuất stage Technical Setup
   hoặc stage tiếp theo theo gate, giữ Standard/Guided; chưa sửa settings lúc này.
3. Sau nghiệm thu slice, triển khai CMS content chain tối thiểu: Teacher ownership,
   Question→QuizSet→Topic/Unit/Level, draft/publish validation và immutable revisions.
4. Mở rộng TF/Matching sau đó theo GDD; multiplayer/Knowledge Defense vẫn tương lai.

Tham chiếu: production/qa/evidence/learning-path-v2/report.md,
windows-final/windows-auth.json, webgl-auth.json, webgl-result.json;
production/epics/learning-path-v2/story-002-learning-path-classic.md.
