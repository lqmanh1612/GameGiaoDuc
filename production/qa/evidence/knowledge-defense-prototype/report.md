# Knowledge Defense WebGL — 2026-11-17

**PASS cho bản thử cục bộ.** Unity 6000.3.12f1 chạy batch bằng
`KnowledgeDefenseBuild.BatchWebGL` và trả mã 0. Build Release có 0 lỗi,
353 cảnh báo và khoảng 64,7 MB chưa nén. Thư mục build
`Builds/KnowledgeDefenseWebGL` được phục vụ ở
[localhost:3121](http://localhost:3121/).

## Kiểm thử trên Chromium

- Trả lời đúng để nhận xu, đặt hai loại tháp, nâng cấp, qua đủ ba đợt và
  thắng với 9/9 câu đúng, 5/5 máu. [Xây tháp](03-build.png) ·
  [Đợt quái](04-wave.png) · [Kết quả thắng](06-win.png)
- Nút chơi lại đặt lại lượt. Lượt thứ hai kiểm tra phản hồi sai, không dựng
  tháp và thua khi máu về 0 tại đợt đầu. [Lượt mới](07-reset.png) ·
  [Phản hồi sai](08-wrong.png) · [Kết quả thua](09-loss.png)
- `node scripts/verify-knowledge-defense.mjs` chạy từ `Backend` trả mã 0.
  Không ghi nhận lỗi JavaScript dạng `pageerror`. [Dữ liệu kiểm thử](browser-result.json)

Tự soát tuần tự từ quy tắc chơi đến ảnh WebGL. Chưa có đánh giá của học sinh
hoặc giáo viên, chưa chạy trên thiết bị di động hoặc Windows native.
Kết quả, xu và tháp chỉ thuộc lượt thử trong trình duyệt. Việc tích hợp
tài khoản, lớp học, Quiz Set và báo cáo sẽ là phạm vi riêng.

### Dấu vết nguồn

| Tệp | SHA-256 |
|---|---|
| `DefenseRun.cs` | `55A3C4C88EA0D9F7010C75B328601B72772E48A18D2E651035E99FB7B2407F9F` |
| `KnowledgeDefenseScreen.cs` | `35B39ACF2AA6A0756535E73FEB6EFB2D575D161A0D978929FA345CCC6B25B29F` |
| `KnowledgeDefenseV1.json` | `CA0CAE4A89D047A92FC2C0A77419D45E2F0004BBAD85D19953415B16F4039F7C` |
| `KnowledgeDefensePrototype.unity` | `DF19807AEAEDC78255F0E92BBF69B8D356F531607F1BE46AEF5ED54A7C9FF0D2` |
