# Nghiệm thu hai bản build cuối — 24/11/2026

**PASS trong phạm vi kiểm thử cục bộ bên dưới.** Chơi bằng cửa sổ Unity Windows
thật và canvas Unity WebGL trên Chromium, không dùng smoke hook/development build
hoặc gọi API để thay thao tác trả lời. Sequential self-review, không phải nghiệm
thu độc lập hoặc xác nhận trên máy vật lý khác.

## Đúng bản chạy

- Windows: `Builds/DirectCurriculum20261123/Windows/GameGiaoDuc.exe`;
  Assembly-CSharp SHA256 `ed7c4ae906ddf79baff887b70e976494a4ff2e17e5e6dc5087b62db62f4a6707`.
- WebGL: `Builds/ReleaseWebGL`, Wasm SHA256
  `4d7f0a000370555683be898e61d78fd36623815c3608bdef2025555086963233`.
- `build-hashes.json`: exe, assembly, globalgamemanagers và5 tệp WebGL; cả8 hash
  được đối chiếu lại sau kiểm thử và không đổi. Không rebuild/promote player.
- QA API3101 phục vụ đúng ReleaseWebGL. Windows nhập endpoint3101 trong UI;
  phần thử lỗi transport dùng proxy loopback3102 tới cùng API/database QA.

## CMS → nội dung động → ba chế độ

Tạo một giáo trình/chương/bộ25 mục (10 Classic,10 TF,5 bảng Matching) sau khi
hai player đã build. Ba Level ban đầu là nháp; student thấy0 Level. Xuất bản
cả3 qua nút giao diện CMS thật, sau đó student thấy trạng thái mở/khóa
`[true,false,false]`. Chơi Classic → TF → Matching trên Windows theo đúng thứ tự.
Không nhúng nội dung QA vào Unity và không rebuild để nhận nội dung mới.

| Nền tảng/lượt | Chế độ | Đúng | Accuracy | Điểm | Sao |
| --- | --- | --- | --- | --- | --- |
| Windows | Classic | 10/10 | 100% | 1610 | 3 |
| Windows | True/False | 10/10 | 100% | 1598 | 3 |
| Windows | Matching | 12/15 cặp | 80% | 1264 | 2 |
| WebGL, cùng tài khoản | Classic | 9/10 | 90% | 1596 | 3 |
| WebGL, cùng tài khoản | True/False | 10/10 | 100% | 1789 | 3 |
| WebGL, cùng tài khoản | Matching | 15/15 cặp | 100% | 2424 | 3 |
| Windows, chơi lại thấp hơn | Classic | 1/10 | 10% | 130 | 0 |

Matching Windows có bảng tự nộp ở deadline giữ3/3 cặp đúng, speed0, base/combo
được giữ; một bảng tự nộp chỉ có1/3 cặp và một bảng nộp trong hạn2/3 cặp.
Thời gian thao tác của công cụ góp phần gây timeout; không xem đó là lỗi game.
Phản hồi và tổng12/15 đã được đối chiếu database. Classic WebGL chủ động chọn
sai một câu; lượt Windows cuối có đáp án sai/hết giờ để kiểm tra kết quả thấp.

## Phiên, lỗi mạng và đồng bộ

| Kịch bản thực tế | Kết quả |
| --- | --- |
| Windows login và gọi API có xác thực bằng cookie | Đạt qua UnityWebRequest của production player |
| Phiên Windows không còn hợp lệ → UI lỗi → login lại | Đạt, kết quả trước đó còn nguyên |
| Windows GET history bị ngắt kết nối → Thử lại | Đạt, lịch sử tải lại được |
| Windows POST đã commit nhưng mất phản hồi → Thử lại | Đọc lại feedback đã lưu; chỉ1 submission,130 điểm ở checkpoint reconcile |
| WebGL POST submission đã commit nhưng mất phản hồi | Retry đọc trạng thái; chỉ1 submission cho item |
| WebGL finish đã commit nhưng mất phản hồi | Retry xác nhận COMPLETED, không nhân đôi kết quả/progress |
| WebGL GET history lỗi → Thử lại | Đạt |
| WebGL phiên mất hiệu lực → login lại | Đạt,3 bài hoàn thành/best3 sao được giữ |
| Cùng tài khoản, Windows → WebGL | WebGL nhận best sao `[3,3,2]` và lịch sử Windows |
| Cùng tài khoản, WebGL → Windows | Windows thấy đúng1596/1789/2424 và best sao `[3,3,3]` |
| Chơi lại Classic1/10 | Không mất best1610/3 sao, không khóa lại bài sau |
| Logout Windows và WebGL | Đều về login; WebGL GET auth/me sau logout401 |

Hết phiên được mô phỏng bằng thu hồi session của riêng tài khoản QA trong DB;
không chờ đo thực tế idle30 phút/absolute8 giờ. Proxy chỉ gây lỗi trên QA,
không thay cookie/CSRF/TTL, scoring, schema hoặc logic production.

## Database và dashboard

`final-proof.json`/`final-database.json`: **7 COMPLETED,60 submission,67/80
đơn vị đúng,6 lượt qua bài,1 học sinh**. Không trộn số bảng Matching với số cặp.
Mean accuracy82,857%; weighted accuracy83,75%. API báo cáo và dashboard CMS thật
khớp các số này, cả nhóm theo mode/Level/QuizSet. Đã xem `dashboard-final.png`.
Lượt chơi lại thấp vẫn nằm trong thống kê attempts, không ghi đè lịch sử cũ.

## Bằng chứng và lệnh đã chạy

- `verify-final-builds.mjs prepare/publish/snapshot/expire/finalize`: fixture,
  CMS UI, kiểm chứng database/report/hash/logout; các lệnh thành công exit0.
- `node --import tsx scripts/verify-final-webgl.mjs`: exit0,
  `FINAL_WEBGL_THREE_MODES_RECOVERY_AND_SYNC_PASS`.
- Native thao tác bằng computer-use/Sky; ảnh `windows-01` đến `windows-20` và
  `windows-player.log`, không dùng cờ smoke hoặc sửa assembly của player.
- `before-publication.json`, `after-publication.json`, `webgl-result.json`,
  `windows-three-modes.json`, `windows-reconciled.json`, `network-events.jsonl`.
- Node syntax checks cho3 helper mới và git diff --check đạt. Không tuyên bố
  chạy lại toàn bộ backend19 tests trong đợt chỉ bổ sung công cụ QA này.

## Dọn dẹp và giới hạn

Cửa sổ Windows QA đã logout và đóng. Proxy3102/API3101 đã dừng; database UUID
tạm đã xóa và xác minh không còn. `cleanup.json` xác nhận API3100 vẫn healthy.
Stdin tiến trình nền đóng sau thời gian tạm dừng, nên cleanup kiểm tra đúng
PID/command/port rồi dừng riêng QA và DROP đúng DB có prefix/UUID được guard.
Database ứng dụng, nội dung, tài khoản và tiến độ thật không bị sửa.

Không phát hiện lỗi chặn trong những kịch bản đã chạy. Ghi nhận UI nhỏ: ở bài
cuối, nút chính và phụ đều có nhãn “Về lộ trình”; điều hướng vẫn hoạt động.
Player log có Curl52 do cố tình ngắt phản hồi và cảnh báo ComputeBuffer khi
shutdown; chưa có bằng chứng rò bộ nhớ trong gameplay, chưa chạy benchmark dài.

Đợt này kiểm chứng giáo trình chính thức3 chế độ, không chạy lại toàn bộ ma trận
5 trò luyện tập/lớp học, mọi trình duyệt, máy yếu, máy vật lý khác, SMTP hoặc
HTTPS Internet. Các bằng chứng cũ cho những phần đó không được nâng thành pass
mới. Không commit/push, đóng ZIP, đổi framework/GDD hoặc chính sách kiến trúc.
