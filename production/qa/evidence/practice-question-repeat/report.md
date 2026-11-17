# Lặp câu hỏi trong minigame luyện tập — 2026-11-18

PASS cho thay đổi chọn câu hỏi. Knowledge Defense cần ít nhất một câu
trắc nghiệm đã xuất bản để tạo 9 lượt hỏi. Monster Brawl tạo 3 lượt hỏi.
Máy chủ xáo trộn các vòng, dùng hết bộ trước khi lặp, tránh cùng câu sát
nhau khi bộ có nhiều câu. Mỗi lượt hỏi có chỉ số và phản hồi riêng.

- Backend TypeScript build đạt, OpenAPI khớp 56 đường dẫn.
- Hai kiểm thử thuần về một câu, bộ rỗng, vòng lặp và tránh lặp sát nhau
  đạt 2/2 trong `tests/practice-questions.test.ts`.
- Kiểm thử tích hợp lớp đạt 1/1 trên database QA riêng. Bộ một câu được
  mở với cả hai mode, nộp đủ 3 và 9 đáp án, lặp lại request nhận đúng phản
  hồi cũ. Khi câu bị archive, mode bị từ chối. Database QA được dọn.
  [Kết quả tích hợp](integration.txt)
- Trang chọn minigame dùng thuộc tính `repeat` của API để mở nút chơi
  từ một câu và giải thích việc lặp lại cho học sinh.

Thay đổi ở bước chọn nội dung trên API và nút mở trò. Chưa chạy lại toàn
bộ vòng chiến đấu Unity trong lượt kiểm thử này. Bằng chứng chạy trọn
minigame với bộ giáo viên có tại [báo cáo trước](../student-practice/report.md).
