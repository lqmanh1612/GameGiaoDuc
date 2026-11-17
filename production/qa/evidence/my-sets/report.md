# My Sets — 2026-11-18

**PASS cho phạm vi CMS cục bộ.** Giáo viên đăng nhập vào Bộ câu hỏi của tôi,
tạo bộ bằng tên, thêm câu ngay trong bộ và chia sẻ bộ cho các lớp bằng một
thao tác. Luồng học sinh tiếp tục ở Chơi tự chọn.

## Bằng chứng

- Backend và CMS TypeScript build thành công. OpenAPI kiểm tra đủ 61
  đường dẫn. Cả 14 kiểm thử backend đều đạt trên PostgreSQL QA riêng.
  [Kết quả hồi quy](backend-tests.txt)
- Chromium tạo bộ và thêm Trắc nghiệm, Đúng/Sai, Ghép cặp qua biểu mẫu.
  Lưu và thêm tiếp giữ giáo viên trong trình soạn. Giáo viên chọn lớp và
  Lưu và chia sẻ để phát hành bộ. Học sinh thấy đúng bộ vừa chia sẻ.
  [Trình soạn](01-editor.png) · [Thư viện bộ](04-library.png) ·
  [Học sinh chọn trò](03-student.png)
- Sửa nháp vẫn giữ câu đã phát hành. Lượt đang chơi giữ nội dung snapshot.
  Xuất bản bản sửa thay đổi nội dung cho lượt mới.
- Lưu bằng hash cũ bị từ chối. Bộ có câu không hợp lệ bị từ chối toàn bộ,
  kể cả khi một câu trước đó trong bộ đã sửa hợp lệ. Học sinh vẫn nhận
  bản đã phát hành trước đó.
- Thử sắp xếp lại câu, gỡ chia sẻ, tạo bản riêng cho bộ dùng chung chủ đề,
  bảo vệ quyền của giáo viên và học sinh. Thử lưu 12 câu dài với request
  lớn hơn 64 KiB qua đường My Sets có giới hạn 2 MiB.
- Lệnh `node scripts/verify-my-sets.mjs` kết thúc với mã 0.
  [Kết quả trình duyệt](result.json) · [Nhật ký](browser-test.txt)

Database QA và dữ liệu thử được dọn sau khi lưu bằng chứng. Không cần
migration schema cho thay đổi này. Tự soát tuần tự về transaction, quyền,
snapshot và biểu mẫu. Chưa có đánh giá sử dụng từ giáo viên thực tế.
Các trò Unity dùng phiên bản hiện hành, lần này kiểm tra đường mở bộ
ở Chơi tự chọn và quyền nội dung.

## Dấu vết nguồn

| Tệp | SHA-256 |
|---|---|
| Backend/src/my-sets.ts | 84AFB4B4A1655FB36F0E1BD2B8CD6D8FB434F9CCA679B2550F2FBD723B8469E7 |
| CMS/MySetsPanel.tsx | 4659F997E3630A2F517B64428FC618632EF404A9977D069A0D1F3B4864C4BA04 |
| Backend/src/cms-question.ts | F126AA196AE182BD7DEDF61F7C123C155A4C445BB8D8D5ABAA93561FB317B87B |
