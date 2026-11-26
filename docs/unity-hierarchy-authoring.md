# Chỉnh giao diện Unity trong Hierarchy

Scene phát hành thống nhất: `Assets/_Game/Scenes/LearningPath.unity`.
Các màn `student-*` dưới Canvas/Body và hai root `Student Knowledge Defense`,
`Student Monster Brawl` đều thấy được trước Play (có thể đang inactive).
Các scene Prototype chỉ còn dành cho thử độc lập với nội dung mẫu; chỉnh chúng
không tự cập nhật scene chính. CMS giáo viên/Admin vẫn ở source web riêng.

## Learning Path

### Câu hỏi, phản hồi và kết quả — 24/11/2026

Các prefab QuizGameplayScreen, TrueFalseScreen, FeedbackScreen,
MatchingFeedbackScreen và ResultScreen có `Owl companion/Artwork`.
Trong component OwlCompanion, đổi `previewMood` để xem Question (đặt câu hỏi),
Correct (vui mừng), Encourage (trả lời sai nhưng được động viên) ngay ở Edit Mode.
Ba Sprite nằm trong Inspector; không đổi thứ tự các binding UiScreen.
`idleBob` và `celebrationJump` điều chỉnh chuyển động trong Play; nút Hiệu ứng
của game tắt chuyển động và các ngôi sao. Đây là chuyển động nhẹ của sprite,
không phải bộ khung nhân vật hay hoạt hình nói theo âm thanh.

Chỉnh `Question speech card`, `Owl question caption`, `Lesson progress track`,
`Feedback summary/Bonus card`, `Explanation card`, `Result stat` và các nút
ngay trong Hierarchy/Prefab Mode. AnswerButton vẫn là mẫu đáp án động.
LessonVisuals chỉ gắn trạng thái/giá trị từ DTO và chiều cao nội dung cuộn;
không tính điểm hoặc quyết định đúng sai. Phản hồi sai vẫn có chữ và lời giải,
không dựa riêng vào màu hoặc biểu cảm. Matching giữ bảng ghép hiện tại, thêm
cú nhỏ trong header và dùng màn phản hồi/kết quả mới.

Menu `GameGiaoDuc/UI/Apply Owl Lesson UI` là công cụ authoring chủ động, có
backup tại production/qa/evidence/owl-lesson-ui/backups; chạy lại sẽ áp lại bố
cục chuẩn này. Không dùng menu để lưu sửa nhỏ của họa sĩ. Chỉnh và lưu prefab
trực tiếp, không lưu trong Play. Bộ ảnh mới và prompt nguồn nằm trong
Assets/_Game/UI và design/references/owl-lesson-expressions-prompts.json.

Điều hướng mới ngày2026-11-23: sau đăng nhập hoặc khôi phục phiên, học sinh vào
thẳng danh sách Giáo trình (TopicSelectScreen), không qua màn hai thẻ Home nữa.
Nút header Giáo trình trở về danh sách; Lớp của tôi/Lịch sử giữ trên danh sách,
Student account trên SafeArea mở `/cms/#student/settings`. Trong lộ trình, mục
Tài khoản trên sidebar mở cùng trang đó. Web login cũng chuyển sang `/game/`;
Settings và `/cms/#student/history` là hai trang phụ riêng, không còn hai thẻ.
StudentHomeScreen.prefab/màn home cũ vẫn giữ inactive để bảo toàn tài sản/tham
chiếu, không phải màn cần chỉnh cho luồng hiện tại. Menu Skip Intermediate
Student Home cập nhật binding header này; chỉ chạy khi muốn áp lại thiết lập.

Bản lộ trình vui nhộn đã được người dùng duyệt ngày2026-11-23: các phần chỉnh
là LearningPathScreen → Learning navigation / Progress card / Learning companion;
UnitHeaderRow → Chapter banner; LevelNodeRow → Raised base / Next lesson hint /
Achievement stars; LevelDetailPanel → Lesson introduction. ResultScreen hiện
dùng Owl companion và Result stat theo mục24/11 phía trên. Đây là object/prefab
thật, không phải ảnh chụp nguyên màn hình.
JoyfulPathScreen giữ các vị trí tương đối của nhóm5 bài, chiều cao nhóm và mẫu
đường nối. Các bài API dài hơn5 tự xuống nhóm tiếp theo và cuộn trong viewport.
JoyfulLevelNode chỉ gắn màu, biểu tượng và trạng thái theo dữ liệu API.
StudentPathCompanion là sprite linh vật mới; StudentOwl cũ vẫn giữ cho Home/login.
Menu Apply Approved Playful Learning Path chủ động áp lại thiết kế này, có
backup; không dùng để lưu những chỉnh sửa Inspector nhỏ vì sẽ đặt lại bố cục.
Menu Check Approved Playful Learning Path chạy fixture tạm trong Play Mode;
không ghi nội dung mẫu hay tiến độ vào database. Runner chỉ chạy khi có yêu cầu.

Mở LearningPath → LearningPath → Canvas (UiShell) → Body.
Các màn home, login, topics, classrooms, path, question, True/False, Matching,
feedback, result, history, splash có sẵn dưới Body. Các popup nằm dưới Overlay.
LearningSceneScreens trên LearningPath giữ tham chiếu tới16 màn/popup.
Màn Home lịch sử dùng StudentHomeScreen.prefab. Mẫu màu/font/thẻ/nút theo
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

## Màn khen thưởng trong bài học — 25/11/2026

Trong scene `LearningPath`, chọn `milestone — Lesson encouragement` dưới Canvas
body. Đối tượng mặc định tắt; bật trong Edit Mode để xem trước, rồi tắt lại trước
khi lưu scene. Prefab dùng chung nằm tại
`Assets/_Game/Prefabs/UI/Screens/LessonMilestoneScreen.prefab`.

Component `LessonMilestoneScreen` tham chiếu tiêu đề, lời khen, số câu, thanh tiến
trình, huy hiệu chuỗi đúng, hàng chấm nửa bài và `OwlCompanion`. Có thể chỉnh vị
trí, font, màu, kích thước cú và nút Tiếp tục trong Hierarchy/Prefab Mode. Khi
chạy, script chỉ gắn thông báo, tiến trình và trạng thái hiển thị, không dựng lại
bố cục. Lời khen mới là “Bạn đang làm rất tốt!”. Các biến thể thông báo nằm trong
`LessonMilestoneScreen.cs`; quy tắc ba câu đúng/nửa bài nằm trong
`LessonMilestones.cs`. `LearningPathView` gắn hành động cho nút Tiếp tục.

Menu `GameGiaoDuc/UI/Add Lesson Encouragement` chỉ tạo prefab/đối tượng còn thiếu,
giữ lại prefab và bố cục đã chỉnh. Lệnh này không sửa các màn câu hỏi, phản hồi
và kết quả hiện có.
