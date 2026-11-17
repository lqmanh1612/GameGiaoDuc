# Nghiệm thu cục bộ luồng lớp học — 2026-11-16

**PASS cho phạm vi MVP cục bộ.** Story008 giữ trạng thái Done.
Lần chạy này bổ sung hồi quy tích hợp sau ADR-0010 và ADR-0011. Kiểm thử
trên máy thành viên khác vẫn tạm hoãn và chưa được xác minh theo
[ngoại lệ nghiệm thu](../mvp-acceptance/acceptance-exception.md).

## Môi trường và cách kiểm tra

- CMS được build lại từ source hiện tại. API hiện tại chạy tại
  `http://localhost:3101` trên PostgreSQL QA riêng, áp dụng cả 5 migration
  Prisma chính thức. Cơ sở dữ liệu và thông tin đăng nhập tạm đã được dọn
  sau khi lưu bằng chứng.
- Dùng Unity 6000.3.12f1 với build hiện hành
  `Builds/ADR0011Windows/GameGiaoDuc.exe` và `Builds/ADR0011WebGL`.
  Trang `/game/qa.html` nạp cùng player WebGL như `/game/`.
- Chromium thao tác trực tiếp trên giao diện CMS và Unity WebGL. Windows
  dùng player thật và chế độ QA tích hợp, với cùng một tài khoản học sinh
  qua ba lần mở player theo thứ tự bài. Hai nền tảng sử dụng hai tài khoản
  học sinh riêng trong cùng lớp để mỗi tài khoản có tiến độ ban đầu độc lập.
- Câu hỏi và Quiz Set mẫu được chuẩn bị qua API CMS của giáo viên. Giáo viên
  tạo và xuất bản chủ đề, chương và ba bài học trên giao diện. Các bước xem
  trước từng bài, tạo lớp và gắn chủ đề cũng thực hiện trên giao diện.

## Kết quả

| Bài | Windows | WebGL |
|---|---|---|
| Classic Quiz | 10/10, 1.840 điểm, 3 sao | 10/10, 1.819 điểm, 3 sao |
| True/False | 10/10, 1.840 điểm, 3 sao | 10/10, 1.819 điểm, 3 sao |
| Matching Pairs | 15/15 cặp, 2.535 điểm, 3 sao | 15/15 cặp, 2.499 điểm, 3 sao |

- Học sinh vào lớp bằng mã. Lớp vẫn hiển thị sau khi đăng xuất và đăng nhập lại.
- WebGL xác nhận trạng thái ban đầu mở Classic và khóa hai bài sau, rồi hoàn
  thành theo thứ tự và xác nhận cả ba bài đều mở sau khi đăng nhập lại.
  Windows chạy ba bài theo thứ tự trên cùng tài khoản, mỗi lần chỉ chọn bài
  khi lộ trình do API trả về cho phép mở bài.
- Sau khi đăng nhập lại qua API, lịch sử của từng học sinh khớp cả sáu lượt
  theo ID, bài, điểm, số câu hoặc cặp đúng, số sao và trạng thái hoàn thành.
  Tiến độ lưu đủ ba bài hoàn thành và 3 sao tốt nhất cho mỗi tài khoản.
- CMS giáo viên hiển thị 2 thành viên, 6 lượt hoàn thành, 2 học sinh có lượt
  hoàn thành và tỷ lệ đúng trung bình 100%. Đối chiếu số liệu lưu trong
  [cms-report.json](cms-report.json) với [ảnh CMS](04-cms-results.png).

## Bằng chứng

- Từ thư mục `Backend`, chạy `node scripts/verify-adr0011-platforms.mjs` lần lượt
  với đối số `prepare`, `webgl` và `reports`. Cả ba lệnh kết thúc với mã 0.
- [WebGL và trạng thái mở khóa](webgl-result.json) ·
  [Lộ trình ban đầu](webgl-initial-locks.png) ·
  [Lộ trình sau khi đăng nhập lại](webgl-path-after-relogin.png).
- Windows
  [Classic](windows-0/windows-result.json) ·
  [True/False](windows-1/windows-result.json) ·
  [Matching](windows-2/windows-result.json) ·
  [Ảnh kết quả Matching](windows-2/05-result.png).

Không phát hiện lỗi sản phẩm trong phạm vi lần chạy. Thay đổi được thực hiện
trong bộ kiểm thử và hồ sơ nghiệm thu.
