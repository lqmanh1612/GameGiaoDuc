# ADR-0012 — Học sinh chọn bộ câu hỏi và minigame

**Accepted cho luồng luyện tập.** Người dùng đã chọn chỉ luyện tập, cho học
sinh chơi lại để ghi nhớ bộ câu hỏi. Giáo viên soạn và chia sẻ bộ. Học sinh
chọn trò. Các bài và báo cáo hiện có tiếp tục theo lộ trình chính.

## Luồng đề xuất

1. Giáo viên tạo, gom và xuất bản câu hỏi thành Quiz Set, rồi chia sẻ qua lớp.
   Luồng này không yêu cầu chọn minigame hoặc tạo bài học. Trước mắt dùng
   quan hệ Quiz Set → chủ đề → lớp hiện có để xác định bộ đã chia sẻ.
2. Học sinh vào **Lớp của tôi → Chơi tự chọn**, chọn Quiz Set đã xuất bản
   rồi chọn minigame tương thích. Chỉ thành viên đang hoạt động của lớp
   nhìn thấy nội dung đã chia sẻ. Giáo trình của Admin có luồng riêng.
3. Học sinh có thể chọn cả năm minigame khi bộ có đủ câu đúng loại cho
   chế độ tương ứng. UI hiển thị số câu đang có và lý do nếu thiếu.

| Minigame | Dữ liệu sử dụng cho bản đầu |
|---|---|
| Classic Quiz | 10 câu trắc nghiệm từ Quiz Set |
| True/False | 10 câu đúng/sai từ Quiz Set |
| Matching Pairs | 5 bảng ghép cặp từ Quiz Set |
| Knowledge Defense | Ít nhất 1 câu trắc nghiệm, lấy đủ 9 lượt hỏi bằng cách lặp |
| Monster Brawl | Ít nhất 1 câu trắc nghiệm, lấy đủ 3 lượt hỏi bằng cách lặp |

Người dùng chốt ngày 2026-11-18 rằng hai minigame hành động và các trò
phát triển sau áp dụng việc lặp ngẫu nhiên để đáp ứng điều kiện hoàn thành
trò. Mỗi vòng xáo trộn dùng hết các câu trong bộ trước khi lặp. Với bộ có
nhiều câu, tránh lặp cùng câu sát nhau tại ranh giới vòng. Số lượt hỏi và
điều kiện thắng vẫn do từng minigame quyết định. Bộ một câu có thể được
hỏi nhiều lần, mỗi lượt hỏi được chấm và phản hồi riêng. Cấu hình chế độ
có thuộc tính `repeat` để danh mục dùng cùng chính sách với máy chủ.

Không tự chuyển trắc nghiệm thành câu đúng/sai hoặc bảng ghép. Máy chủ chốt
phiên bản đã xuất bản khi mở lượt, chỉ trả câu hỏi và các lựa chọn công khai,
chấm đáp án trên máy chủ và trả phản hồi sau khi nộp. Xu và nâng cấp của
hai minigame hành động chỉ áp dụng cho lượt đang chơi. Mọi lần nộp lại của
cùng câu cần trả cùng kết quả, tránh cộng xu hoặc nâng cấp hai lần.

## Tác động và ranh giới

ADR-0005 ghi minigame của Level do bản xuất bản quyết định và học sinh
không gửi lựa chọn chế độ. `GameSession` cần `levelId` và luồng hoàn tất
hiện tại có thể cấp sao, mở bài kế tiếp và ghi vào báo cáo lớp.
Đề xuất khởi đầu bằng **lượt luyện tập tách khỏi lộ trình**. Giữ bài cũ và
lịch sử đã có, giữ công thức và mở khóa của lộ trình, chưa ghi lượt tự chọn
vào báo cáo chính thức trong đợt đầu. Chốt cơ chế lưu và báo cáo luyện tập
trong quyết định kế tiếp nếu giáo viên cần theo dõi các lượt này.

Giữ cookie session và kiểm tra thành viên lớp đã có. Danh mục chỉ đọc
`GET /api/v1/practice/quiz-sets?classroomId=<uuid>` là phần nền dùng quyền
hiện tại. Phản hồi có ID, tiêu đề bộ, chủ đề, tên giáo viên và số câu từng
loại, kèm yêu cầu nội dung của mỗi minigame. Danh mục không chứa câu hỏi,
đáp án hoặc dữ liệu nháp. API `/practice/runs` và `/practice/runs/:id/answers`
phục vụ lượt luyện tập tạm trong bộ nhớ máy chủ, giới hạn một lượt mỗi học
sinh, tối đa 250 lượt và hết hạn sau một giờ. Bắt đầu lại chọn ngẫu nhiên
các câu phù hợp từ bản đang xuất bản. Trả lời không có đồng hồ. Khởi động
lại máy chủ làm mất lượt đang dở. Các lượt này không ghi vào PostgreSQL.

## Kiểm thử khi triển khai

- Giáo viên xuất bản bộ và chia sẻ cho lớp, học sinh chọn cùng bộ cho
  hai minigame tương thích mà giáo viên không cần cấu hình mode.
- Học sinh ngoài lớp, đã bị gỡ hoặc lớp đã đóng không truy cập được bộ.
  Câu bị archive và bộ chưa xuất bản không dùng được cho lượt mới.
- Kiểm tra đổi minigame, bộ thiếu câu, sửa bản nháp giữa lượt, gửi lại đáp án
  sau lỗi mạng và việc giữ nguyên điểm/sao/lịch sử của lộ trình hiện hành.
