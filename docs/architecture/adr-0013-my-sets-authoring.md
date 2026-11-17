# ADR-0013 — Bộ câu hỏi của tôi

Accepted cho yêu cầu ngày 2026-11-18 chuyển sang luồng soạn theo bộ.
Giáo viên tạo bộ bằng tên, thêm và sửa câu ngay trong bộ, sau đó chọn lớp
và phát hành toàn bộ bằng một thao tác. Lưu câu chỉ lưu nháp. Phát hành
kiểm tra mọi câu và tạo revisions trong một transaction.

Dùng schema hiện có. Mỗi bộ mới có một Topic CLASSROOM riêng được tạo tự
động. Quan hệ ClassTopic xác định các lớp được chia sẻ bộ đó. Topic riêng
không yêu cầu giáo viên thao tác. Bộ cũ dùng chung chủ đề hoặc có liên kết
lộ trình được đưa vào luồng mới bằng thao tác tạo bản riêng có nhãn rõ.
Các bản cũ và các lượt dùng revision cũ tiếp tục được tham chiếu.

Editor dùng hash gồm tên, thứ tự và phiên bản nháp câu, bản xuất bản và
các lớp đang được chia sẻ. Lưu hoặc chia sẻ với hash cũ trả 409 để tránh
ghi đè. Khi một câu thuộc nhiều bộ, sửa câu trong editor tạo bản riêng.
Phát hành và cập nhật lớp là atomic. Chia sẻ lần đầu cần ít nhất một câu
hợp lệ. Thay đổi câu chưa phát hành không hiện cho học sinh.

Cookie, chấm điểm, dữ liệu lượt chơi và chính sách lặp ADR-0012 tiếp tục
được dùng. Kiểm thử yêu cầu tạo bộ → thêm các loại câu → chia sẻ cho lớp
→ học sinh mở đúng bộ, sửa nháp không đổi bản hiện hành, lỗi giữa chừng
không xuất bản một phần và lưu xung đột bị từ chối.
