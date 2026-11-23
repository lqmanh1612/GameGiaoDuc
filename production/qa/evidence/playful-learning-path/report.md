# Story017 — giao diện lộ trình vui nhộn

Ngày: 23/11/2026. Trạng thái: Ready for Review locally; bản WebGL mới đang phục vụ.

Người dùng duyệt ảnh mẫu tại `design/references/playful-learning-path-approved.png`
và yêu cầu triển khai. Standard workflow, Standard QA, Guided automation, lean
sequential self-review. Không có xác nhận review độc lập hoặc nghiệm thu thẩm mỹ
của người dùng cho bản chạy thật trong báo cáo này.

## Phạm vi đã thay đổi

- Lộ trình: sidebar có biểu tượng, banner chương, nhóm5 nút bài có đế nổi, đường
  nối chấm, vòng nhấn mạnh bài sẵn sàng, màu vàng/dấu tích/sao cho bài hoàn thành,
  khóa ở giữa bài chưa mở. Tiến độ và nội dung vẫn lấy từ API.
- Nhiều hơn5 bài xuống nhóm tiếp theo, đảo chiều để giữ đường đi liên tục;
  viewport cuộn, header và điều hướng đứng ngoài danh sách động.
- Kết quả: hình sao thật, linh vật, thông số kết quả, nút ghi số bài kế tiếp
  khi bài đó thực sự truy cập được; giữ replay khi chưa đạt và về lộ trình ở cuối.
- Bảng giới thiệu: tên/mô tả/loại/số câu/thời gian/mục tiêu/kết quả tốt nhất,
  nút bắt đầu và Để sau; bài khóa/không hỗ trợ vẫn không bắt đầu được.
- Root màn và tham chiếu cũ giữ nguyên. Bố cục tĩnh lưu trong scene/prefab,
  danh sách và đường nối instantiate từ prefab có thể xem/chỉnh trong Prefab Mode.
  Không dựng cả màn bằng mã khi chạy. Hướng dẫn: `docs/unity-hierarchy-authoring.md`.
- Giữ Home/login, CMS, gameplay câu hỏi và arcade. Không sửa backend, schema,
  xác thực, scoring, điều kiện mở khóa, nội dung xuất bản hay GDD/framework ngoài.

## Bằng chứng Editor

Unity6000.3.12f1, scene LearningPath. Lần cuối `checks.txt`08:25:07UTC:

| Hạng mục | Kết quả |
| --- | --- |
| Bộ kiểm tra UI hiện có | 51 callback checks đạt |
| Root màn/popup authored | 16 root giữ định danh, không bị thay thế |
| Trạng thái5 bài | Dấu tích/sao, hint chỉ bài sẵn sàng, đế dưới mặt nút |
| Sidebar | Classes/Settings callback đúng một lần |
| Chỉnh Inspector | Vị trí text thay đổi được giữ qua binding Path |
| Kết quả | Dùng đúng sprite Star, nút Học bài2 |
| Lộ trình dài | 12 node, content lớn hơn viewport và cuộn đến cuối |
| Khóa/không hỗ trợ | Nút bắt đầu không tương tác |

Ảnh thật đã mở xem: editor-path.png, editor-result.png, editor-detail.png,
editor-long-bottom.png, editor-locked.png. Đây là fixture trình bày trong Play,
không phải dữ liệu gửi lên API. Kiểm thử không ghi fixture vào scene/database.
Toggle reduced motion của dự án vẫn điều khiển pulse hiện có; không thêm hoạt
ảnh bắt buộc hoặc đổi luật chơi.

Các lần thử đầu đã phát hiện màu chữ/thứ tự lớp mặt nút và thời điểm chụp ảnh
cần sửa. Đã sửa và kiểm lại; kết quả cuối cùng phải đối chiếu timestamp trên.
Runner build gặp race với file request còn mở lúc ghi; đã sửa để retry claim,
không để cờ busy kẹt. File build-progress.txt ghi tiến trình thực tế.

## Assets và nguồn

Linh vật mới: `Assets/_Game/UI/StudentPathCompanion.png`, tạo bằng built-in
imagegen với nền trong suốt từ ảnh mẫu đã duyệt; file nguồn đã copy vào dự án.
Prompt: `design/references/student-path-companion-prompt.txt`.
StudentOwl.png cũ được giữ cho Home/login. Biểu tượng điều hướng, khóa và dấu
tích là các sprite hình học do công cụ authoring tạo; UI vẫn là từng control thật.
Backup scene và5 prefab cũ ở `backups/`; GUID cũ giữ nguyên. Giữ font family và
font assets hiện hành, không đổi dependency hoặc engine. Hash các nguồn chính
ở source-hashes.json, đối chiếu sau build cuối.

## Player — kết quả quan sát thực tế

Build mới: `Builds/PlayfulLearningPath20261123/Windows` và `WebGL`, qua junction
đã kiểm tra tới D:/GameTTS/GameGiaoDuc/Builds. Windows build thành công0 lỗi,
138863549 bytes; WebGL thành công0 lỗi,66219115 bytes, kết thúc08:44:41UTC.
`build-progress.txt` và `build-result.txt` ghi bằng chứng thực tế.

Windows: đã mở đúng production executable mới, quan sát màn đăng nhập và kiểm
tra log không có lỗi managed thuộc mẫu đã kiểm tra. `windows-startup.json`/
`windows-player.log` ghi phạm vi này; cửa sổ QA PID19956 được để mở. Chưa chơi
lại trọn luồng có xác thực trên native Windows trong đợt này.

WebGL staging localhost3101 đạt08:49:14UTC (`player/staging-result.json`). Sau
đó promote riêng core WebGL vào ReleaseWebGL bằng `promote-local.ps1`; bản trước
được giữ nguyên tại Builds/BeforePlayfulLearningPath20261123. Không khởi động lại
API3100, không sửa CMS/Practice/arcade. `delivery.json` xác nhận hash HTML,
loader/framework/data/Wasm đang phục vụ trùng stage/live và các route CMS,
Practice, CSRF đều200.

Kiểm lại trực tiếp localhost3100 đạt08:52:17UTC (`player/transition-result.json`):
bootstrap → giáo trình → đúng topic → chơi lại LV1 đúng10/10,3 sao,1775 điểm →
kết quả → Học bài2 → giới thiệu LV2 → tạo phiên đúng LV2 → tải câu nhân/chia.
Điểm khác fixture1780 vì speed bonus dùng thời gian trả lời thật, công thức
không đổi. Bố cục path/detail ở1280×1000 và1280×720, browser DPR1.25 đã chụp
và mở xem; không có pageerror hoặc managed exception thuộc mẫu được theo dõi.
Ảnh01–10 là ảnh từ bản chạy thật. `preview.html` tập hợp các ảnh chính.

Lần thử trình duyệt đầu bị lỗi CDP đọc response body sau khi Unity đã tiến màn;
đã sửa bộ kiểm thử để đọc khi phản hồi hoàn tất ngay lập tức, không gửi lại POST.
`transition-failure*` là chẩn đoán trước lần đạt, không phải kết quả cuối.

`Backend/scripts/verify-playful-learning-path.mjs` dùng tài khoản QA dành riêng,
đã có LV1 hoàn thành từ kiểm thử trước; chơi lại LV1 để kiểm chứng UI mới rồi
đi sang LV2. Không reset tiến độ để tạo bằng chứng mở khóa giả; LV3–LV5 vẫn khóa,
LV2 đã mở từ kiểm thử cũ. Các phiên QA dở dang được abandon qua API, kết quả
hoàn thành QA được giữ; không thay tiến độ tài khoản người dùng khác. API staging
chỉ nghe localhost3101, dùng config/database hiện có, không migration/seed hay
ghi đè cấu hình API3100; dừng sau kiểm thử, giữ log riêng trong Backend/.runtime.

Giới hạn: native authenticated full gameplay, multi-unit/empty-path visual cases
và cảm nhận thực tế của học sinh chưa được kiểm chứng trong đợt này; không suy
rộng bằng chứng UI này sang nghiệm thu toàn bộ MVP. Source ZIP chưa đóng lại.

Sequential self-review: nguồn, template và ảnh mẫu có đủ; trình bày không giữ
game state, callback do controller cấp, không đổi API/ADR/persisted contracts.
Đã đối chiếu phiên bản Unity thực tế, compile/build và51 checks, hash delivery,
GUID gốc và diff. Không thấy lỗi bắt buộc còn lại trong phạm vi đã kiểm chứng;
review độc lập/thẩm mỹ và các giới hạn trên vẫn được ghi nhận riêng.
