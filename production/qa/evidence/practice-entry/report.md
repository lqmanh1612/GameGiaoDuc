# Mở bộ câu hỏi từ lớp trong Unity — 2026-11-18

**PASS trên WebGL cục bộ.** Dữ liệu TestLopHoc được đọc kiểm tra, có hai
bộ tên TestLopHoc (bản riêng), mỗi bộ đã phát hành 3 câu, không có Level.
Đường vào Unity trước đó mở màn lộ trình, gây thông báo 0/0 bài.

Topic của lớp không có bài đã xuất bản nay trả practiceUrl. Thẻ Unity có
nút **Chọn bộ và minigame**, mở trang Chơi tự chọn với lớp và chủ đề tương
ứng. Chủ đề có bài đã xuất bản tiếp tục dùng lộ trình. CMS giáo viên hiển
thị tên và số câu của các bộ đã chia sẻ, với nút quản lý bộ.

Unity 6000.3.12f1 đã build thành công, 0 lỗi. Bản hiện hành ở
`Builds/PracticeEntryWebGL`, được phục vụ tại `/game/`.
Đã sửa vị trí template LearningPathQA về Assets/WebGLTemplates và giữ
metadata của template. Cấu hình template/nén tạm cho build được phục hồi.

Backend/CMS build thành công. Cả 14 kiểm thử backend đạt. Browser QA trên
database riêng đã xác nhận từ Unity mở lớp, bấm bộ, mở tab Chơi tự chọn
với cùng phiên học sinh, chọn bộ và thấy nút Monster Brawl được bật.
Kiểm tra thêm lớp giáo viên hiển thị đúng 3 câu. Database QA đã dọn.

- [Lớp trong Unity](../my-sets/06-unity-class.png)
- [Từ Unity sang chọn minigame](../my-sets/07-unity-to-practice.png)
- [CMS lớp hiển thị số câu](../my-sets/05-classroom-sets.png)
- [Kết quả](../my-sets/result.json)

Chưa build lại Windows cho thay đổi điều hướng này.
