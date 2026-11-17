# Monster Brawl WebGL — Vườn tinh thể

**PASS cho bản thử cục bộ.** Unity 6000.3.12f1 chạy batch với
`MonsterBrawlBuild.BatchWebGL` và trả mã 0. Build Release có 0 lỗi, 353
cảnh báo và khoảng 64,7 MB chưa nén. Bản thử phục vụ ở
[localhost:3122](http://localhost:3122/) từ `Builds/MonsterBrawlWebGL`.

## Kiểm thử Chromium

| Tình huống | Kết quả |
|---|---|
| Giữ phím mũi tên và giữ chuột trong đấu trường | Hai cách đều làm nhân vật di chuyển |
| Nhặt tinh thể đạt 2 và 5 XP | Mở hai câu tiếp theo. Đồng hồ và XP giữ nguyên khi đang đọc câu và phản hồi |
| Trả lời đúng và chọn Tia mạnh | Tăng cấp 1 → 2 → 3 qua ba câu |
| Sống đủ thời gian mục tiêu | Thắng sau 40 giây, 3/3 câu đúng, 21 tinh thể, 2/6 máu |
| Chơi lại, trả lời sai và chờ hết máu | Lượt mới đặt lại thời gian, XP và số câu. Câu sai hiện giải thích và không cấp nâng cấp. Hết máu tại giây 22, 0/3 câu đúng |

`node scripts/verify-monster-brawl.mjs` chạy từ `Backend` kết thúc với mã 0.
Trình duyệt không ghi nhận lỗi JavaScript dạng `pageerror`.
[Kết quả và nhật ký chuyển màn](browser-result.json) ·
[Đấu trường](03-arena.png) · [Câu hỏi từ XP](04-xp-question.png) ·
[Thắng](05-win.png) · [Thua](07-loss.png)

Tự soát theo [đặc tả](../../../../design/quick-specs/monster-brawl-prototype.md).
Lượt kiểm thử trên ghi nhận hành vi của Tia mạnh. Chưa kiểm thử tác dụng của
Bước nhanh và Khiên lá qua trình duyệt. Chưa đánh giá trên thiết bị di động
hoặc với học sinh. Trạng thái nằm trong bộ nhớ của lượt chơi thử.

### Dấu vết nguồn

| Tệp | SHA-256 |
|---|---|
| `BrawlRun.cs` | `27537E96D2A161C74922DCB8D77B8A113CF134F51D033FE57DFF98D6F46DCABC` |
| `MonsterBrawlScreen.cs` | `A7D9D5CC922D76C1FC9AB57BC33C6E8CA28EA700F1302390AF5495CF2E85137E` |
| `MonsterBrawlV1.json` | `30482A442CB0D2EC56762B486DDE0610822B09E7BBB99BDD04AB588F106586BE` |
| `MonsterBrawlPrototype.unity` | `7F5D5F6659C4A047ABDBC3AE40767CE1E44922E886DD5B85E0A9E084B7DFCFFB` |
