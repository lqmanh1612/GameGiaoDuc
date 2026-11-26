# Story020 — ứng dụng học sinh Unity thống nhất

Ngày kiểm chứng: 26/11/2026. Hoàn thành tích hợp và cập nhật bản chạy cục bộ.
Windows/WebGL dùng cùng scene LearningPath; CMS giáo viên/Admin tiếp tục là web.
Giao diện mới nhất được giữ: thương hiệu tri thức., cú phản hồi, lộ trình, các
thẻ chọn trò có ảnh, bản đồ Defense mở rộng và sáu loại cú. Không đổi database,
cookie/CSRF/TTL, cách chấm điểm, sao hay mở khóa. ADR0021 ghi quyết định của user.

## Kết quả thực tế

| Kiểm tra | Kết quả và bằng chứng |
| --- | --- |
| Hierarchy/prefab | 12 màn hình + template thẻ + hai root arcade; `authoring.txt` |
| Editor/API | 174 kiểm tra đạt; đăng ký, vào lớp, chơi, kết quả, ôn lại, tiếp tục, tài khoản/khôi phục; `editor-qa.txt` |
| Backend | 24/24 đạt, database test đã dọn; `backend-tests.txt` |
| Windows release | Build thành công, 0 lỗi; `StandaloneWindows64-build.txt` |
| WebGL release | Build thành công, 0 lỗi; `WebGL-build.txt` |
| WebGL 5 chế độ | Classic, Đúng/Sai, Ghép cặp, Defense thắng 3 đợt, Brawl thắng 40 giây; `webgl-proof.json`, `arcade-proof.json` |
| Giáo trình WebGL | Ba mode 100%, 3 sao; mở khóa level kế tiếp và mốc khích lệ; `curriculum-proof.json` |
| CMS riêng | Teacher/Admin đăng nhập thực tế; sai cổng không phá phiên hiện có; `staff-portals-proof.json` |
| Windows 5 chế độ | Classic 10/10, Đúng/Sai 9/10, Ghép cặp 15/15; Defense 9/9 thắng đủ 3 đợt, Brawl 3/3 thắng 40 giây; `windows-proof.json` |
| Dữ liệu xuyên nền tảng | Windows thấy lịch sử WebGL, tiếp tục Classic từ câu 2 và hoàn thành; 9 đáp án Windows được đối chiếu timestamp; lịch sử giáo trình không đổi |
| Điều hướng Windows | Ôn câu sai, tài khoản, đăng xuất và về đúng bộ sau cả năm mode đều ở Unity; ảnh `windows-fixed-*.png` |
| Lượt hết hạn | Đăng nhập lại/thử lại không nộp thêm vào lượt đã đóng; giữ 9 đáp án cũ; `expired-pending-qa.txt` |
| Bản cục bộ | 197 file khớp SHA256; tài nguyên WebGL được phục vụ đúng; CMS #home chuyển vào Unity, Teacher ở CMS; `final-player-proof.json`, `promotion.json`, `live-proof.json` |

Lỗi phát hiện trong lần bị gián đoạn: lượt Đúng/Sai hết hạn tự nhiên khi còn
pending answer. Đã thêm kiểm tra trạng thái server khi đăng nhập lại và reconcile;
hai nhánh hết hạn được kiểm chứng trước khi rebuild cả hai player. Bằng chứng
trước sửa được giữ ở `backups/before-expiry-fix`, không dùng làm nghiệm thu bản cuối.

## Bản đang sử dụng

- WebGL: <http://localhost:3100/game/>.
- CMS: <http://localhost:3100/cms/#login/teacher> hoặc `#login/admin`.
- Windows: `Builds/ReleaseWindows/GameGiaoDuc.exe`.
- Scene chỉnh giao diện: `Assets/_Game/Scenes/LearningPath.unity`;
  prefab màn học sinh: `Assets/_Game/Prefabs/UI/Student`.
- Hai bản cũ được giữ trong `Builds/ReleaseWindows-before-unified-20261126-212954`
  và `Builds/ReleaseWebGL-before-unified-20261126-212954`. Builds là junction ổ D
  đã xác minh theo ngoại lệ lưu trữ được user cho phép.

API 3100 đã khởi động; 7 migration hiện có, không có migration mới. Database QA
`gameduc_adr0011_ui_*` được dọn sau đối chiếu; database thực vẫn hoạt động.
Không có commit/push, ZIP mới hay công bố Internet trong lần này.

## Rà soát và giới hạn

CCGS code-review áp dụng cho điều hướng, DTO/rules, vòng đời view và nhánh
pending/expiry; rà soát tuần tự bởi cùng người triển khai, không phải đánh giá
độc lập. Standard/Guided lấy từ project.yaml; lean được suy ra từ Standard,
các cổng director được bỏ qua theo cấu hình này. Engine pin/build thực tế:
Unity 6000.3.12f1. Không phát hiện thay đổi trái ADR0021/0002 ở phạm vi rà soát.
Backend/CMS typecheck và CMS build đã đạt trong lần triển khai; không chạy lại
suite 24 test sau các cập nhật script bằng chứng và tài liệu không đổi server.

Điểm UI còn lại: phần lời giải rất dài trong Monster Brawl có thể tràn xuống
vùng nút (MonsterBrawlScreen.ShowQuestion, vùng text cao 69). Đây là bố cục arcade
được giữ lại; kiểm thử thao tác vẫn đạt. Cần bổ sung vùng cuộn có mask cho đoạn
lời giải ở lần chỉnh UI tiếp theo. Không coi đây là bằng chứng mọi độ dài nội dung
đã được hiển thị hoàn hảo.

SMTP thật, hạ tầng Internet/HTTPS thật và dựng source trên máy vật lý khác vẫn
chưa được kiểm chứng. Trạng thái chiến đấu arcade không khôi phục sau reload;
lịch sử đáp án vẫn lưu theo ADR0015/0021. Hai client cần cùng API/database để
đồng bộ; mỗi môi trường giữ phiên cookie riêng.
