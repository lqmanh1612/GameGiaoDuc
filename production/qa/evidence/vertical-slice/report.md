# Vertical Slice — bàn giao Windows, WebGL chưa xong

Ngày: 2026-10-28. Người dùng chọn tạm bàn giao Windows, ghi rõ WebGL chưa xong.
Không đánh dấu toàn bộ story Done hoặc MVP hoàn thành.

Sau lần gián đoạn, Backend/scripts/start-local.ps1 đã khởi động lại PostgreSQL
và API trong nền, xác nhận không có migration pending, seed thành công và API
health HTTP200. Lệnh chạy lại: pwsh -File scripts/start-local.ps1 từ Backend.

## Đã thực hiện và kiểm chứng

| Hạng mục | Kết quả và bằng chứng |
| --- | --- |
| PostgreSQL 17 + Prisma migration | PASS: migration 202610280001_vertical_slice áp dụng; seed Published, tiếng Việt UTF-8 |
| TypeScript | PASS: npm run build (tsc --noEmit) |
| Backend tests | PASS: npm test, 3 test groups, 0 fail, PostgreSQL thật |
| Windows build | PASS: Unity 6000.3.12f1, development Windows x64; build-StandaloneWindows64.txt: Succeeded, errors=0 |
| Windows runtime | PASS: executable → login cookie session → 3 câu API → submit → finish |
| Persisted result | PASS: verify-player-result.ts đối chiếu PostgreSQL, 149 điểm, 1/3 đúng, 3 submission |
| Giao diện kết quả | PASS: windows-result.png đọc được tiếng Việt, điểm/accuracy/session ID trùng dữ liệu |
| WebGL build và browser runtime | NOT RUN: module chưa cài thành công; người dùng duyệt hoãn để bàn giao Windows |

Test groups cuối cùng: 3 pass / 0 fail; duration 7754.3483 ms. Nhóm integration
bao gồm login sai/đúng, CSRF, đổi session ID khi login, ownership, không trả answer
key, current-item GET không reset deadline, submit đồng thời/replay/conflict,
đáp án đúng/sai/timeout, finish lặp/đồng thời, history và auth session qua restart
service, logout/login lại, user inactive, combo tăng, khóa/mở cấp sau, best stars,
Origin khác bị từ chối. Pure scoring tests kiểm tra floor/clamp/cap/reset,
Matching partial tại deadline ở hàm chấm điểm và ngưỡng sao.

Windows smoke chọn option đầu cho mỗi câu, không biết private answer key.
Kết quả 149 điểm và 1/3 đúng là kết quả thật, không phải fixture hoặc mock API.
Session: 0df10bde-d10a-4b0c-a8a1-1b6bf96bdddb. Xem windows-result.json và
database-verification.json. Cookie transport Windows được kiểm chứng qua toàn
bộ chuỗi request. Ảnh đầu chạy cửa sổ ẩn bị đen đã được thay bằng ảnh chạy hiển thị.
Manual click/keyboard toàn bộ flow chưa được xác nhận độc lập; smoke đi qua
methods/coroutines networking của client thật. Desktop capture tool trả sai
surface nên không dùng ảnh đó làm bằng chứng; ảnh giữ lại là ScreenCapture từ
chính executable và đã được kiểm tra bằng mắt.

## WebGL blocker và cách tiếp tục

Editor ban đầu không có WebGL Build Support. CLI chính thức đã tải và validate
module 6000.3.12f1, nhưng installer trả INSTALL_ERROR không kèm nguyên nhân chi
tiết. Ổ C đo được còn 1,167,171,584 bytes; đây là rủi ro dung lượng đáng kể, chưa
chứng minh là nguyên nhân duy nhất của installer failure. Không xóa dữ liệu user.
Người dùng yêu cầu hoãn WebGL; chưa có WebGL build hoặc browser verification.

Sau khi đủ dung lượng, cài module đúng version, mở lại Unity nếu cần, chạy
GameGiaoDuc > Slice > Build WebGL, rồi kiểm tra http://localhost:3100/game/.
Phải kiểm chứng cookie same-origin, CSRF, login→result/history, tiếng Việt và
retry/timeout trong browser trước khi coi story Done. Không đổi sang JWT để né
lỗi transport. Tài liệu CLI: https://docs.unity.com/en-us/unity-cli/unity-cli-reference

## Giới hạn bàn giao

- Slice Classic Quiz với 3 câu seed, 15 giây/câu; không phải toàn bộ MVP 3 mode.
- CMS React chưa triển khai; nội dung Published lấy từ DB seed, không hardcode Unity.
- Chưa có UI đăng ký/reset password, resume xuyên thiết bị, cleanup session dở.
- HTTPS/reverse proxy/hosting, tải đồng thời lớn và accessibility đầy đủ chưa QA.
- Prisma CLI 6.19.3 còn advisory deepmerge-ts (npm audit báo 3 high kể cả các
  package phụ thuộc); Zod đã lên 4.6.7. Cần xử lý compatibility trước production;
  không force upgrade Prisma và không merge untrusted Prisma config.
- MCP package ngoài dự án có cảnh báo transport/disposed-object sau reload;
  không có lỗi C# game khi build. Không chỉnh package/framework ngoài dự án.
- Không có Git repository ở game root; không tạo commit hoặc publish.

## Bảo toàn và quyết định

GDD gốc SHA256 giữ nguyên:
5C956EDC2ED4D481545FF264AE5EBB39CFB4400621B2B336EFB1F9A13744B7AB.
Framework CCGS không sửa. project.yaml và production/stage.txt giữ Systems Design,
Standard/Guided; trạng thái implementation riêng ghi trong story/checkpoint.
AGENTS.md được bổ sung quy tắc bắt buộc đọc ADR và xin duyệt thay đổi quyết định;
ADR-0001–0004 khóa stack/auth/scoring/schema cho slice.
