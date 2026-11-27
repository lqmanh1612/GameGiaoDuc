# Cài đặt âm thanh — hoàn tất bản cục bộ, 27/11/2026

Đã build, kiểm thử và đưa đúng bản đã kiểm chứng vào ReleaseWindows và ReleaseWebGL.
Mở http://localhost:3100/game/ rồi tải lại trang và chọn Cài đặt.
Windows: Builds/ReleaseWindows/GameGiaoDuc.exe (cần API cục bộ đang chạy).

## Thay đổi

- Ba thanh 0–100%: âm lượng chung, nhạc nền và âm hiệu ứng.
- Tắt/bật tiếng trả về mức trước đó; chuyển động được điều chỉnh độc lập.
- Lưu trên thiết bị/browser bằng PlayerPrefs, không thay dữ liệu tài khoản.
- Header và Defense dùng Cài đặt; Brawl có nút riêng.
- Minigame tạm dừng simulation/input khi bảng mở. Đồng hồ giáo trình vẫn tiếp tục,
  có ghi chú trong bảng; không thay scoring/timing/progression/auth/API/schema.
- UI được author trong ba scene và prefab GameSettings; giữ các clip/BGM map người dùng.
- Sửa thanh trượt bị stretch dọc: Fill area 8px và Handle area 24px riêng.
  Authoring unpack riêng prefab Settings trước khi sửa hierarchy rồi lưu/liên kết lại.

## Kết quả build cuối

Unity 6000.3.12f1, GameSettingsQa.Batch, batch/nographics, job-worker-count 1,
DOTNET_PROCESSOR_COUNT=1 và EMCC_CORES=1, không dùng -quit.
Wrapper in UNITY_SETTINGS_BATCH_EXIT=0; xem final-build.log.

| Nền tảng | Kết quả | Lỗi | Kích thước báo cáo |
| --- | --- | --- | --- |
| Windows | Succeeded | 0 | 166558157 bytes |
| WebGL | Succeeded | 0 | 84408798 bytes |

Builds/GameSettings20261127 là staging cuối; Builds là junction tới ổ D đã được duyệt.
ProjectSettings tạm dùng cho build đã được khôi phục; không đổi engine/dependencies.

## Kiểm thử

- Authoring PASS: cả ba scene, đầy đủ tham chiếu và giữ clip hiện có.
- PlayMode PASS: listener/category volume, keyboard slider, mute/restore,
  motion độc lập, preferences, mở/đóng modal và giới hạn kích thước slider.
- Backend/scripts/verify-game-settings.mjs in GAME_SETTINGS_WEBGL_PASS.
  Trình duyệt thực: master40/music25/SFX60, reload giữ thiết lập, phím mũi tên,
  Escape; nhạc tăng gain từ0.01799885 lên0.03599954 khi25%→50%; nhạc0 tắt kênh;
  master mute đưa gain WebAudio về0 và restore đúng mức cũ.
- Defense wave đứng yên khi modal mở; Brawl từ câu hỏi→feedback→arena, timer/máu
  đứng yên trong khi giữ phím di chuyển với modal mở. WASD có thể điều chỉnh slider
  đang focus qua UI navigation; gameplay phía sau không chạy.
- WebGL không có page/runtime exception được harness ghi nhận. Đã xem ảnh main,
  Defense và Brawl: slider mảnh, nhãn không bị chồng, modal hiển thị đúng.
- Windows bản cuối chạy cửa sổ1280×900: mở bảng, chuột đổi cả ba slider40/25/60,
  mute0→restore40, Xong đóng; đóng/mở lại ứng dụng vẫn40/25/60.
  Quan sát UI thực qua Computer Use và log GAME_AUDIO. Tùy chọn âm lượng trước QA
  đã được khôi phục, không để mức test ghi đè lựa chọn người dùng.
- Native log không có NullReference/MissingReference/InvalidOperation/ArgumentException
  hay thiếu authored object. Lúc đầu API3100 đang dừng gây Curl7; sau khi khởi động
  API/Postgres hiện có, Retry thành công. Có warning ComputeBuffer khi thoát;
  không phải exception và không chặn kiểm thử.

Giới hạn: đây là regression cho phần Cài đặt âm thanh, không phải chạy lại toàn bộ
nghiệm thu MVP. Không khẳng định đã nghe loa vật lý, kiểm thử native keyboard hoặc
chơi combat có xác thực trên Windows trong đợt này. Gain thật được kiểm tra trên
WebGL, còn Windows kiểm tra UI/log/persistence; PlayMode kiểm tra AudioListener.

## Bàn giao và dọn QA

final-player-proof.json ghi SHA256 của198tệp. scripts/promote-game-settings.ps1
ValidateOnly và promotion đều PASS; bản cũ giữ trong Release*-before-game-settings-*
với rollback guard. Lần copy đầu gặp giới hạn sandbox trên junction D, chưa đổi
release; chạy lại với quyền cho đường dẫn build đã được duyệt rồi thành công.

SETTINGS_RELEASE_HTTP_HASH_PASS files=3 health=200: index.html, WebGL.data và
WebGL.wasm thực sự trả từ3100 khớp Release mới (delivery-proof.json).

API QA3101 đã dừng hợp tác; database gameduc_adr0011_ui_7c2bc6c307124879b2796e8005a896dc
đã được xác nhận không còn. Database thật không reset/seed. API3100 và PostgreSQL
hiện có được để chạy; cửa sổ game QA đã đóng, Unity Editor đã thoát an toàn.
Không commit/push hay triển khai Internet.

Các lần lỗi cũ được giữ riêng: WebGL lần đầu10 lỗi MCP, batch gặp lock từ Editor,
QA phát hiện reparent prefab không hợp lệ; harness từng dùng sai vị trí entry và
nhầm Brawl vào Arena ngay sau Welcome. Đã sửa và kiểm tra lại bằng kết quả cuối ở trên.
