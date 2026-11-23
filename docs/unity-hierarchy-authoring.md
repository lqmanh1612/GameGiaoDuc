# Chỉnh giao diện Unity trong Hierarchy

Các scene đang dùng: Assets/_Game/Scenes/LearningPath.unity,
KnowledgeDefensePrototype.unity, MonsterBrawlPrototype.unity.
Mở từng scene để chỉnh, không cần Play để thấy cấu trúc giao diện.

## Learning Path

Mở LearningPath → LearningPath → Canvas (UiShell) → Body.
Các màn home, login, topics, classrooms, path, question, True/False, Matching,
feedback, result, history, splash có sẵn dưới Body. Các popup nằm dưới Overlay.
LearningSceneScreens trên LearningPath giữ tham chiếu tới16 màn/popup.
Trang chính học sinh dùng StudentHomeScreen.prefab. Mẫu màu/font/thẻ/nút theo
design/student-ui-web-unity.md; Settings và chọn bộ/minigame vẫn mở phần web.

Bản sửa bám sát web ngày2026-11-23: home/login dùng WebPage → Viewport → Content.
Thẻ nằm trong Curriculum card/Classroom card; form đăng nhập trong Web form và
hình minh họa trong Web illustration. Đây là phần cần chỉnh. Một số object bố
cục cũ được giữ inactive để bảo toàn tham chiếu, không còn là giao diện đang dùng.
Trang dài cuộn trong viewport; không thu nhỏ cả trang để vừa một khung16:9.
Canvas/SafeArea co giãn theo chiều cao. Nút, input và binding hiện có được giữ.
StudentWebSans dùng font đã có trong dự án, bỏ giãn chữ đậm của mẫu cũ. Có thể
chỉnh font qua TMP trong Inspector. Menu Match Original Student Web Layout áp
lại bố cục bản web đã chọn; không dùng menu này cho những sửa nhỏ hằng ngày.

Bật một màn bằng checkbox Active trong Inspector và tắt các màn khác để xem.
Để sửa popup, bật cả Overlay và popup cần chỉnh. Khi Play, controller tự chọn
màn cần hiển thị; không xóa và tạo lại root màn hình nữa.

Chỉnh vị trí/kích thước qua RectTransform, font qua TMP và hình qua Image.
Các đối tượng có liên kết prefab: sửa scene instance để tạo override; mở prefab
để chỉnh mẫu dùng chung. Nội dung câu hỏi/tên lớp/số điểm vẫn được script gắn
từ API khi chạy. Chiều cao nội dung dài, thanh tiến độ, vị trí nhân vật và màu
phản hồi theo trạng thái vẫn thay đổi theo dữ liệu/gameplay.

TopicCard, LevelNodeRow, AnswerButton, HistoryRow và MatchingCard là mẫu cho
danh sách động. Mở prefab tương ứng trong Assets/_Game/Prefabs/UI bằng Prefab Mode
để thấy và chỉnh trong Hierarchy. Các instance lấy dữ liệu API chỉ xuất hiện
khi chạy; không lưu danh sách giả vào dữ liệu học tập. Vùng Content/columns dành
cho các instance này, không đặt nội dung trang trí cố định bên trong vùng động.

## Knowledge Defense và Monster Brawl

Mở scene tương ứng → đối tượng controller → Knowledge Defense UI hoặc Monster
Brawl UI. Canvas là instance của prefab trong Assets/_Game/Prefabs/UI/Arcade.
Dưới Game/Arena and controls có HUD, bản đồ/đấu trường, Player/Enemy/Crystal
pool và các bảng Welcome, Quiz, Feedback, Build/Upgrade, Wave/Arena, Won, Lost,
Loading, Error. Các bảng chưa dùng được để inactive, vẫn xem/chỉnh trong Hierarchy.

Bật một bảng để chỉnh. Các control đã gắn dữ liệu vẫn giữ RectTransform/font
của bạn khi chạy. Có thể thêm text/trang trí tĩnh vào bảng; phần thêm không bị
ẩn khi đổi trạng thái. Màu nút theo đáp án, các thanh chỉ số và vị trí/size actor
vẫn do logic cập nhật. Đặt đối tượng dưới đúng Canvas/container để giữ hệ tọa độ.

AuthoredUiLayout giữ tham chiếu serialized cho các control cũ. ID slot là định
danh bố cục gốc, không phải tọa độ hiện tại: không sửa ID khi kéo control, đổi
tên hay đổi thứ tự trong Inspector. Thêm control có hành vi mới cần nối script
và binding trong Editor; không tự sinh toàn bộ giao diện trong Start.

## Chuyển đổi và kiểm tra

Menu GameGiaoDuc → UI → Hierarchy Authoring:

- Convert Current Project: chỉ bổ sung phần chưa chuyển; không ghi đè prefab
  arcade đã có AuthoredUiLayout. Giữ backup scene trước khi đổi.
- Run Conversion And Smoke Checks: chuyển đổi, kiểm tra Edit/Play, chụp ảnh rồi
  trở về LearningPath ngoài Play. Chỉ chạy khi bạn chủ động chọn menu.
- Check Current Arcade Bindings: kiểm tra các trạng thái của scene minigame hiện tại.
- Check Learning Path In Play: kiểm tra callback/giao diện trong Play Mode.

Khi MCP tạm mất kết nối, runner nhận yêu cầu một lần trong
production/qa/evidence/hierarchy-authoring/convert.request; không có request thì
không tự sửa scene. Báo cáo, ảnh, backup và lỗi được lưu cùng thư mục. Runner
phải chạy xong trước khi chỉnh scene tiếp để tránh trộn trạng thái kiểm thử.

VerticalSlice.unity/VerticalSliceClient là nguyên mẫu lịch sử dùng OnGUI, không
nằm trong ba scene phát hành hiện tại; được giữ nguyên để bảo toàn tham chiếu
và các thử nghiệm cũ. CMS/backend là ứng dụng web/server riêng, không nằm trong
Hierarchy của Unity. Mỗi lần chỉnh scene cần build lại và kiểm thử player để
cập nhật bản chạy. Story016 đã build Windows và ba WebGL sau đợt đồng bộ UI;
xem production/qa/evidence/student-web-unity/report.md để biết phạm vi kiểm thử.

Menu GameGiaoDuc → UI → Apply Student Web Design là công cụ chủ động áp lại
thiết kế đã duyệt, có backup; có thể ghi đè lựa chọn bố cục/màu của bạn nên không
chạy lại khi chỉ muốn chỉnh một nút. StudentWebStyleQueue/StudentUiBuildQueue
không có request thì không tự sửa scene hay build. Các marker completed là lịch
sử, không phải yêu cầu đang chờ. Tham chiếu Inspector và GUID prefab được giữ.
