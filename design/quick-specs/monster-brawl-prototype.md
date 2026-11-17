# Monster Brawl — Vườn tinh thể

Nguyên mẫu WebGL chơi đơn sau MVP. Tham khảo vòng chơi di chuyển, nhặt XP và
trả lời để nâng cấp từ [Monster Brawl](https://help.blooket.com/hc/en-us/articles/42500615266967-Game-Overview-Monster-Brawl).
Dùng đấu trường, hình ảnh và câu hỏi tiếng Việt riêng.

- Hỏi một câu trước khi vào đấu trường. Quái xuất hiện ở rìa, đuổi theo
  người chơi và gây mất máu khi chạm. Vũ khí cơ bản tự tấn công.
- Quái bị hạ rơi một tinh thể. Nhặt đủ mốc 2 và 5 XP thì tạm dừng trận,
  hỏi tiếp một câu. Câu đúng mở một lựa chọn nâng cấp. Câu sai có giải
  thích rồi tiếp tục trận với kỹ năng đang có.
- Điều khiển bằng WASD, phím mũi tên hoặc giữ chuột trên đấu trường.
  Thắng khi sống đủ 40 giây chiến đấu và làm xong ba câu. Thua khi hết
  máu. Kết quả ghi riêng số câu đúng, số tinh thể và thời gian sống sót.
- Dữ liệu mẫu về chu vi và diện tích, không cần kết nối tài khoản.
  Lượt chơi, câu hỏi, nâng cấp và kết quả thuộc riêng bản thử.

Bản Unity được build qua `MonsterBrawlBuild.BatchWebGL`. Chạy
`node scripts/serve-monster-brawl.mjs` từ thư mục `Backend` rồi mở
[Monster Brawl](http://localhost:3122/).
