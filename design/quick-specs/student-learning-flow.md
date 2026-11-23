# Luồng học sinh — thiết kế hiện hành, cập nhật 23/11/2026

Status: Authorized by the user. Addendum to the external GDD v2.0; preserve the original.
Governing decisions: ADR0002/0003/0004/0011/0012/0013/0015. No schema/scoring changes.

## Luồng chính

Trang vào → Đăng nhập → Giáo trình. Theo yêu cầu mới của người dùng, bỏ màn
trung gian hai thẻ Giáo trình/Lớp của tôi trên cả web và Unity.

Từ danh sách Giáo trình: chọn giáo trình → lộ trình → bài học → kết quả → bài
tiếp theo/về lộ trình; giữ luật điểm/sao/mở khóa chính thức.

Hoặc chọn Lớp của tôi → Chọn lớp → Bộ câu hỏi → Chọn trò → Chơi → Kết quả →
Ôn lại câu sai / Chơi lại / Về bộ. Luyện tập vẫn tách khỏi điểm/sao/mở khóa.
Tài khoản mở riêng `/cms/#student/settings`; lịch sử luyện tập ở
`/cms/#student/history`, không quay lại màn hai thẻ. Giữ trang vào/đăng ký/
đăng nhập/khôi phục khi chưa có phiên; phiên sẵn có vào thẳng Giáo trình.

| Màn | Thông tin và hành động chính |
| --- | --- |
| Lớp của tôi | Tên lớp, nhập mã một lần, chọn lớp, về Giáo trình |
| Bộ câu hỏi | Tên bộ, giáo viên, chọn bộ; danh sách rỗng có hướng dẫn |
| Chọn trò | Mô tả, số câu/loại tương thích, nút chơi; lý do trò bị khóa |
| Chơi quiz | Tên bộ, vị trí câu, phản hồi/giải thích, trạng thái đã lưu; về bộ |
| Kết quả | Đúng/đã chấm, số câu đã gửi, trạng thái; ôn câu sai, chơi lại, về bộ |
| Lịch sử | Xem kết quả/ôn lại; tiếp tục quiz còn hạn; vào đúng bộ/lớp |

## Tiếp tục và rời lượt

- Classic/Đúng-Sai/Matching: đọc GET run cùng ID, bắt đầu ở feedback.length.
  Đáp án đã lưu được cộng từ feedback server, không gửi lại hoặc thay đổi.
- Đưa run ID vào URL; reload/back/relogin đọc lại dữ liệu server. ID không phải
  credential; ownership và quyền lớp luôn do API kiểm tra. Không lưu mật khẩu/token.
- ACTIVE có hạn một giờ theo ADR0015. Không reset TTL khi tiếp tục. Tạo lượt mới
  làm lượt ACTIVE cũ dừng giữa chừng như quyết định hiện hành. Hỏi xác nhận trước
  khi chọn trò/lượt mới nếu có lượt đang trả lời trong lịch sử vừa tải.
- Hai arcade không lưu máu/xu/vị trí/quái. Không hiện nút tiếp tục trận; kết quả
  câu hỏi đã nộp vẫn đọc được, giải thích rõ và cho bắt đầu trận mới.
- Hết hạn/dừng: chỉ xem phần đã trả lời và bắt đầu lượt mới. Khi bị gỡ khỏi lớp,
  vẫn xem được tóm tắt trong lịch sử; API có thể từ chối đọc chi tiết/tiếp tục.
- Mất mạng sau POST: giữ lựa chọn, chỉ retry cùng payload. Reload GET run để xác
  định đáp án nào đã được lưu. Không hiển thị "đã lưu" trước phản hồi thành công.

## Kết quả và ôn lại

- Kết quả chỉ dùng feedback đã được server chấm; không tự suy ra key câu chưa trả lời.
- "Ôn lại câu sai" là thẻ xem lại các lượt có correctCount < total, kèm đáp án đúng
  và giải thích đã trả về. Matching có sai một phần cũng xuất hiện. Câu lặp vẫn
  tính theo lượt hỏi; không diễn giải thành số kiến thức độc nhất đã thành thạo.
- Ôn lại là read-only, không tạo PracticeRun/Answer, không cộng điểm/đổi lịch sử.
  "Chơi lại" tạo lượt đủ điều kiện của trò hiện hành; chưa có chế độ sai-only có chấm.
- ANSWERED = trả lời đủ, không đồng nghĩa thắng arcade. Kết quả thắng/thua client
  tiếp tục ghi "chưa xác minh". Không thêm leaderboard/reward hoặc điểm chính thức.

## Ngôn ngữ và UI

Tên chung: Trang chính học sinh, Lớp của tôi, Bộ câu hỏi, Chọn trò, Tiếp tục trả lời,
Xem kết quả, Ôn lại câu sai, Chơi lại, Trở về bộ câu hỏi. Giữ tên riêng hai arcade.
Practice dùng cùng tông teal, nền sáng, font hệ thống, focus bàn phím và card với
trang chính; breadcrumb và nút quay về rõ ràng. Loading/error/empty luôn có hướng
phục hồi; nút gửi bị khóa khi pending. Không thay theme/prefab Unity trong slice web.

## Phần tiếp theo được duyệt và phạm vi loại trừ

Khôi phục email tự động theo ADR0017 đã được duyệt và triển khai cùng Story012.
Không có cloud-save trận arcade, tự chọn câu sai làm lượt chấm mới, thích nghi độ
khó, SMS, học bạ, import câu hỏi hoặc tính năng multiplayer.
