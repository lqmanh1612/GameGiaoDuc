# Knowledge Defense — nguyên mẫu WebGL

Phạm vi: một lượt chơi 2D độc lập với nội dung mẫu về phân số. Ba đợt, mỗi
đợt mở đầu bằng ba câu. Mỗi câu đúng cấp 30 xu đúng một lần. Lượt mới có 60
xu và 5 máu. Tháp bắn giá 60 xu, tháp làm chậm giá 55 xu, nâng cấp một lần
giá 45 xu. Ô xây được đặt sẵn. Khi đợt bắt đầu, bàn xây đóng cho đến đợt sau.

Quái lọt qua làm mất một máu. Qua đủ ba đợt khi còn máu là chiến thắng.
Hết máu là thua. Màn kết quả ghi câu đúng trên số đã trả lời và đợt đã qua.
Nút chơi lại tạo lượt mới. Câu hỏi không giới hạn thời gian trong nguyên mẫu.
Nguồn nội dung và thông số là JSON có phiên bản.

Đây là chế độ thử độc lập theo phạm vi sau MVP trong GDD v2.0. Toàn bộ
trạng thái sống trong lượt chơi trên trình duyệt. Chưa tích hợp tài khoản,
lớp học, CMS hoặc mở khóa lộ trình. Kiểm tra trên WebGL các nhánh trả lời
đúng/sai, xây và nâng cấp, thắng, thua, và đặt lại lượt.

## Mở bản thử cục bộ

- Unity 6000.3.12f1 chạy batch với `-buildTarget WebGL -executeMethod
  KnowledgeDefenseBuild.BatchWebGL`. Bản build nằm trong
  `Builds/KnowledgeDefenseWebGL`.
- Từ thư mục `Backend`, chạy `node scripts/serve-knowledge-defense.mjs`.
  Mở [Knowledge Defense](http://localhost:3121/) bằng trình duyệt trên cùng máy.
- Trong lượt chơi, chọn đáp án và đọc phản hồi, sau đó chọn một loại tháp.
  Bấm ô có dấu cộng để đặt tháp, hoặc bấm một tháp đã đặt để nâng cấp.
  Bấm **Bắt đầu đợt** để vận hành phòng thủ.
