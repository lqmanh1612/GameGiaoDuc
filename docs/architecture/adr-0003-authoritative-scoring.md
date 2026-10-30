# ADR-0003 — Chấm điểm server và deadline

## Status
Accepted — 2026-10-28, theo GDD và lựa chọn Matching được người dùng duyệt.

## Decision
Đơn vị đúng: base=100; speed=floor(50*remaining/allowed) clamp 0..50;
combo=min(streak_before*10,50); score=base+speed+combo. Sai=0/reset streak.
Accuracy dùng số đơn vị đúng/tổng đơn vị, không dùng bonus để mở khóa.
MCQ/TF tăng streak theo câu; Matching theo bảng perfect, điểm từng cặp đúng.
Matching nộp trong hạn giữ điểm cặp đúng; tại deadline speed=0, không tự zero
điểm cặp đúng. Board sai/bỏ trống reset streak. Slice UI chỉ MCQ, không giả hoàn
thành Matching. Công thức thuần nhận clock server và rule snapshot, không nhận
remaining/score/isCorrect tin cậy từ client.

Mặc định slice: 15s/item, không grace period; thời điểm server nhận request quyết
định hạn (nhận trước/đúng deadline hợp lệ, sau hạn là timeout). GET current-item
kích hoạt mục chưa bắt đầu đúng một lần, không reset mục đã active. Item tiếp theo
chưa chạy timer khi người chơi còn xem feedback. Timer client chỉ hiển thị.
Nộp lại cùng item/payload trả kết quả đã ghi; payload khác trả 409. Submit/finish
đồng thời serializable/row lock không thể cộng điểm hai lần.

## Consequences
Slice chủ động dùng không grace để tránh chấp nhận điểm tốc độ do client khai.
Mất mạng không giữ mapping chưa tới server; không giả lập offline scoring.
Ngưỡng sao/pass snapshot: 60/80/90; pass >=60. Ba câu demo là cấu hình seed, không
thay default MVP 10 câu trong GDD. Tổng kết/điểm do server trả.

## GDD Requirements Addressed
GDD §3–4,8.2,10.1–2; TR-session-003/004/005, TR-scoring-001/002/003.

## Change Control
Không tự đổi công thức, denominator, deadline/grace hoặc streak. Đổi cần ADR,
approval người dùng, rule version mới cho session mới; không chấm lại history.

## Date
2026-10-28
