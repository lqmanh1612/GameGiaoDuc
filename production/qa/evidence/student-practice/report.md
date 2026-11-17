# Chơi tự chọn với bộ câu hỏi của lớp

Phạm vi nghiệm thu cục bộ theo
[ADR-0012](../../../../docs/architecture/adr-0012-student-choice-practice-proposed.md).
CMS và API đã build thành công. Unity 6000.3.12f1 chạy
`PracticeWebGlBuild.Build` với mã thoát 0. Knowledge Defense và Monster Brawl
đều có 0 lỗi build. Bản cục bộ phục vụ tại
[Chơi tự chọn](http://localhost:3100/practice/).

## Kiểm thử

- Tạo lớp và một Quiz Set gồm 10 câu trắc nghiệm, 10 câu đúng/sai và 5 bảng
  ghép cặp qua CMS API. Chia sẻ chủ đề, sau đó học sinh nhập mã và chọn cùng
  bộ cho mọi trò. [Màn chọn minigame](mode-selector.png)
- Kiểm thử lớp học `tests/classrooms.test.ts` đạt 1/1. Danh mục chỉ hiện
  bộ đã xuất bản cho thành viên. Mở bộ bị từ chối với học sinh ngoài lớp
  hoặc khi bộ thiếu câu. OpenAPI kiểm tra khớp 56 đường dẫn.
- Chromium hoàn thành Classic Quiz 10/10, Đúng/Sai 10/10 và Ghép cặp
  15/15 cặp đúng. Bấm Chơi lại mở từ câu đầu bằng cùng bộ.
- Knowledge Defense xác nhận máy chủ chấm cả 9 câu của bộ, người chơi thắng
  qua 3 đợt và bấm Chơi lại tạo lượt mới. [Kết quả](knowledge-defense-complete.png)
- Monster Brawl xác nhận máy chủ chấm cả 3 câu, người chơi sống sót đến hết
  lượt và bấm Chơi lại tạo lượt mới. [Kết quả](monster-brawl-complete.png)
- Lịch sử và tiến độ giống nhau trước và sau khi chơi. Báo cáo lớp vẫn có
  0 lượt chính thức. Gửi lại cùng đáp án trả cùng phản hồi. Tạo lượt mới
  ngừng lượt cũ. [Dữ liệu kiểm thử](browser-result.json)

Lệnh `node scripts/verify-student-practice.mjs` trả mã 0. Kiểm thử chạy
trên database QA riêng với dữ liệu giả lập và đã dọn database sau khi chạy.
Lượt tự chọn giữ
trạng thái trong bộ nhớ. Một giờ hoặc một lần khởi động lại máy chủ có thể
làm hết hạn lượt, học sinh có thể tạo lượt mới từ trang chọn bộ.
