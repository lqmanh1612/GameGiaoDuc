# Bàn giao kiểm chứng cục bộ — 2026-11-22

## Phạm vi và quyết định

ADR-0015 và ADR-0016 đã được người dùng phê duyệt. Lưu luyện tập riêng khỏi
điểm/sao/mở khóa giáo trình. Giữ cookie server session, CSRF và TTL hiện tại.
Không sửa framework CCGS hoặc GDD gốc, không mua hạ tầng, không commit/push.
Giai đoạn Production, Rigor Standard và Automation Guided được giữ trong cấu hình.
Production là giai đoạn làm việc, không phải xác nhận đã phát hành Internet.

## Những phần đã đạt

| Kiểm tra | Bằng chứng / kết quả |
| --- | --- |
| Migration trên bản sao | migration-rehearsal.json: khôi phục 26 bảng cũ, so sánh mọi dòng trước/sau |
| Áp dụng DB cục bộ | migration-applied-local.json: 25 bảng ứng dụng cũ không đổi, metadata migration thêm một dòng |
| Backend | backend-tests.log: hiện19/19 đạt sau ADR0017, xem thêm ../account-recovery/report.md; DB QA được dọn sau lượt chạy |
| Hợp đồng API | Backend/scripts/sync-openapi.ts: YAML/JSON hợp lệ, đủ 68 đường dẫn Express |
| Biên dịch | Backend npm run build; CMS npm run build và npx tsc --noEmit đạt |
| Source/lockfile cài mới | onboarding.json: đạt trên môi trường cô lập cùng máy; chưa thay thế máy vật lý khác |
| Tài khoản và lỗi mạng | verify-entry-access.mjs.log và ../entry-access/result.json: ba vai trò, retry hồ sơ, đổi mật khẩu và thu hồi phiên |
| Windows + WebGL giáo trình | platforms/result.json, run1795284200743: cùng tài khoản, ba mode mỗi nền tảng, sáu kết quả hoàn tất, 100%/3 sao, lịch sử/tiến độ trùng API |
| WebGL Release qua canvas thật | release-webgl/webgl-result.json và verify-release-webgl.mjs.log: đăng nhập/gia nhập lớp, ba mode, lưu kết quả, mở khóa sau relogin đạt; không dùng QA hook |
| Năm trò luyện tập | browser-result.json: Classic10, Đúng/Sai10, Matching15 cặp, KD9, MB3; tổng47/47 được server chấm; replay/quay về cùng bộ đạt |
| CMS báo cáo | teacher-practice-history.png: lọc Matching đúng một lượt; student-practice-history.png: cùng ID/lịch sử và các trạng thái dừng/đang trả lời |
| HTTPS phía ứng dụng | https-proxy.test.ts: Secure/HttpOnly/Strict, Origin/CSRF và proxy trust; bootstrap-admin.test.ts chặn nâng quyền/cấp Admin lặp |
| Build mới | unity-build.log: Windows/main WebGL/KD/MB thành công; production-build.log: Release WebGL/Windows thành công |

PracticeRun/PracticeItem/PracticeAnswer lưu snapshot phiên bản câu hỏi và thứ tự
câu lặp. Gửi lặp cùng đáp án không chấm hai lần; đáp án xung đột bị từ chối.
Lượt ANSWERED chỉ nghĩa đã trả lời đủ. Thắng/thua arcade do client báo là chưa xác
minh, không trở thành điểm học tập. Lượt RAM trước rollout không được tái tạo.

## Lệnh tái kiểm tra

Chạy từ Backend sau npm ci/generate và chuẩn bị PostgreSQL cục bộ:

- node --import tsx scripts/verify-completion.mjs
- node --import tsx scripts/verify-completion.mjs --entry-only
- node --import tsx scripts/verify-completion.mjs --platforms
- node --import tsx scripts/verify-completion.mjs --practice-browser
- node --import tsx scripts/verify-completion.mjs --release-browser

Mỗi helper tạo DB QA tên ngẫu nhiên riêng; không chạy hai helper cùng cổng3101.
Platform verifier mở cửa sổ Windows có hiển thị theo quyền người dùng đã cấp.
Release-browser dùng canvas thật, không Smoke hook. Kết quả riêng ở release-webgl.
Một số lần thử harness trước đó lỗi đọc body CDP/nhãn select/log có newline;
đã sửa harness/nhãn trợ năng và chạy lại đạt. browser-failure.txt cũ là bằng chứng
lần thất bại trước khi sửa; dùng browser-result.json và log PASS cho lượt cuối.

## Build và gói bàn giao

Builds là junction đã xác nhận tới D:/GameTTS/GameGiaoDuc/Builds. ReleaseWebGL và
ReleaseWindows dùng BuildOptions.None; hai arcade cũng là Release. Main Release
không chứa biểu mẫu QA. Development player vẫn giữ hook riêng để kiểm thử.
Release build có353 cảnh báo WebGL và510 cảnh báo Windows; không có lỗi build.
Không coi build thành công là kiểm chứng hiệu năng trên máy yếu/mọi trình duyệt.

Gói source và players nằm trong production/releases, kèm manifest SHA256.
Giải nén cả hai vào cùng đích, giữ cấu trúc GameGiaoDuc/{Backend,CMS,Builds,...}.
Source gồm tệp chưa track hiện tại; bỏ Library/node_modules/.runtime/database/
secret. Cài dependencies và Prisma trên OS đích, không copy node_modules Windows
sang Linux. ZIP không đồng nghĩa source đã được đẩy lên GitHub.

## Còn chờ hạ tầng và xác nhận bên ngoài

- Chưa có máy chủ/tên miền: chưa chạy Caddy/systemd/PostgreSQL Linux thật, DNS,
  chứng chỉ/renewal, header spoof qua proxy thật hoặc phục hồi backup production.
- Chưa kiểm thử source/lockfile và Unity trên một máy vật lý khác.
- Chưa đo tải và hiệu năng trên thiết bị thực tế theo số học sinh dự kiến.

Cấu hình/hướng dẫn ở deployment/https/README.md và ADR-0016. Những cổng trên phải
đạt trước khi công bố cho người dùng thật. Không ghi trạng thái nghiệm thu Internet
hoàn tất chỉ vì kiểm thử localhost đạt.
