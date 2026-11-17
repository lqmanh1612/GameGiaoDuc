# Trở về bộ câu hỏi — 2026-11-18

Kết quả: PASS trên WebGL trong luồng Chơi tự chọn.

## Thay đổi

- Màn kết quả Monster Brawl và Knowledge Defense có hai lựa chọn: Trở về bộ câu hỏi và Chơi lại.
- Trở về đúng bộ và lớp vừa chơi trong cùng tab. Học sinh có thể chọn minigame khác hoặc quay lại danh sách bộ.
- Kết quả Đúng/Sai và Ghép cặp dùng cùng nhãn; Classic giữ nút quay lại hiện có.
- Liên kết ở góc dưới hai trò cũng giữ đúng bộ/lớp.
- Không đổi schema, xác thực, scoring hoặc tiến độ.

## Kiểm chứng

Hai build Release WebGL thành công: `KD_BUILD Succeeded errors=0 warnings=353` và `MB_BUILD Succeeded errors=0 warnings=353`. Chi tiết trong [build.log](build.log). Các cảnh báo vẫn tồn tại; không coi build là không có cảnh báo.

Chạy `Backend/scripts/verify-student-practice.mjs` với `PRACTICE_EVIDENCE_DIR=../production/qa/evidence/practice-return` trên API QA cổng 3101 và database riêng. Kết quả `STUDENT_PRACTICE_BROWSER_PASS`, exit 0; database QA được xóa khi kết thúc.

- Hoàn thành Classic 10 câu, Đúng/Sai 10 câu và Ghép cặp 5 bảng/15 cặp.
- Knowledge Defense thắng sau 3 đợt, 9/9 câu đúng; bấm nút mới về đúng classroomId và quizSetId.
- Monster Brawl sống sót 40 giây, 3/3 câu đúng; bấm nút mới về đúng classroomId và quizSetId.
- Sau điều hướng, tên bộ và lựa chọn minigame hiển thị, học sinh vẫn đăng nhập.
- Lịch sử và tiến độ chính thức trước/sau giống nhau; số lượt hoàn thành chính thức của lớp vẫn 0.
- Tạo lượt chơi lại mới và phản hồi đáp án lặp giữ tính nhất quán.
- Không có lỗi trình duyệt được bộ kiểm thử thu nhận. Kiểm tra cú pháp hai file JavaScript và `git diff --check` đạt.

Kết quả máy đọc: [browser-result.json](browser-result.json).

## Bằng chứng giao diện

- [Knowledge Defense hoàn thành](knowledge-defense-complete.png)
- [Knowledge Defense trở về đúng bộ](knowledge-defense-returned-to-set.png)
- [Monster Brawl hoàn thành](monster-brawl-complete.png)
- [Monster Brawl trở về đúng bộ](monster-brawl-returned-to-set.png)

Đã xem trực tiếp bốn ảnh trên để kiểm tra nhãn, bố trí nút và trang đích.

## Giới hạn

Kiểm thử quan sát đường thắng của hai trò; màn thua dùng chung hàm kết quả nhưng chưa được chơi kiểm chứng riêng trong đợt này. Chưa build/kiểm thử Windows cho thay đổi này. Bản demo độc lập không gắn bộ câu hỏi không có nút trở về một bộ cụ thể.

Lượt QA đầu gặp lỗi Playwright khi đọc body phản hồi chậm; đã sửa bài kiểm thử để đọc body ngay khi nhận response và chạy lại toàn bộ thành công. `failure.png` còn giữ bằng chứng lần thử đầu, không phải kết quả cuối.
