# Chỉnh sửa UI bằng prefab

ADR0021/Story020: mọi màn học sinh và gameplay phát hành nằm trong
`Assets/_Game/Scenes/LearningPath.unity`. Các màn `student-*` ở Canvas/Body dùng
prefab `Assets/_Game/Prefabs/UI/Student/`; ba thẻ có ảnh ở StudentGameChooser.
Đăng ký, lớp/bộ, lịch sử/review, kết quả luyện tập và tài khoản đều sửa tại đây.
Hai root `Student Knowledge Defense`/`Student Monster Brawl` trong scene chính
chứa UI/gameplay arcade hiện hành. Các scene Prototype giữ để thử riêng; sửa
chúng không tự áp dụng sang scene chính. Không chạy lại công cụ UI cũ để build.

Story010: `AuthScreen.prefab` có hướng dẫn ba vai trò và component
`LoginPortalLinks`. Giữ các tham chiếu Teacher/Admin/settings/endpoint/accountHelp
khi chỉnh bố cục. API Windows nằm sau nút Cấu hình kết nối; WebGL ẩn nút này.
CMS UI nằm trong `CMS/RoleAccess.tsx`, không nằm trong Unity prefab.

Sau khi chuyển đổi thành công, mở `Assets/_Game/Prefabs/UI/Screens/` trong Project.
Double-click prefab để vào Prefab Mode; sửa RectTransform, font, màu, sprite và
layout, rồi Save. Thay đổi trực tiếp tại prefab gốc là cách dùng được qua mọi
lần chuyển màn hình. Nếu chỉnh instance trong Scene, cần Apply Overrides về prefab
để các instance tạo mới cũng nhận thay đổi. Không sửa rồi lưu trong Play Mode.

- LearningCanvas: CanvasScaler, nền, header, vùng màn hình/overlay, loading, motion.
- AuthScreen, TopicSelectScreen, LearningPathScreen, QuizGameplayScreen:
  đăng nhập, chọn chủ đề, lộ trình, chơi Classic.
- SplashScreen, FeedbackScreen, ResultScreen, HistoryScreen: trạng thái còn lại.
- LevelDetailPanel, ConfirmLeaveModal, ErrorModal: các hộp thoại.
- TopicCard, UnitHeaderRow, LevelNodeRow, HistoryRow: mẫu cho dữ liệu API.
- AnswerButton tại thư mục UI cha: mẫu nút đáp án.

UiScreen giữ các tham chiếu serialized tới chữ/nút/input/scroll. Có thể đổi tên
và sắp xếp hierarchy mà không đổi tham chiếu. Không xóa component được bind hoặc
sửa thứ tự mảng binding nếu không cập nhật code. Chữ dữ liệu API, điểm/timer,
trạng thái khóa và nhãn hành động được cập nhật khi chạy; vị trí/phông/kích thước
khung tĩnh lấy từ prefab. Màu trạng thái lấy LearningTheme.

Topic/answer/history dùng GridLayoutGroup và ContentSizeFitter: chỉnh cell size,
spacing trong prefab màn hình. LevelNodeRow/UnitHeaderRow dùng chiều cao prefab
và LearningUiCatalog.nodeLeft/nodeRight để xếp danh sách ziczac.

Scene LearningPath chứa LearningCanvas và AuthScreen preview để xem ở Edit Mode.
Khi Play, controller gắn dữ liệu và tạo màn hình từ catalog. Không thêm UI thủ
công vào controller hoặc gọi lại công cụ chuyển đổi để cập nhật style.

Menu Convert Existing Screens To Prefabs chỉ dùng một lần, từ chối ghi đè catalog.
Prepare Scene được chặn khi catalog tồn tại để giữ UI đã thiết kế. Bản sao trước
chuyển đổi: production/recovery/ui-prefab-migration/. Build Windows/WebGL cũ cần
build lại nếu muốn phân phối UI prefab mới; chúng không tự cập nhật theo source.

True/False: chỉnh TrueFalseScreen.prefab trong cùng thư mục Screens; đây là asset
riêng được gắn ở LearningUiCatalog.trueFalse. Hai nút đáp án tạo từ AnswerButton
và GridLayoutGroup của prefab. Menu Prepare TrueFalse Prefab chỉ tạo khi chưa có,
không ghi đè prefab đã chỉnh. Classic và TF dùng chung Feedback/Result/Retry.

Matching: chỉnh MatchingScreen.prefab, MatchingCard.prefab và
MatchingFeedbackScreen.prefab trong Screens. LearningUiCatalog.matching và
matchingFeedback giữ liên kết. MatchingBoardView bind hai cột, nút nộp, tóm tắt,
vùng đọc chi tiết và MatchingLines. Mỗi cột dùng VerticalLayoutGroup, tối đa6thẻ;
giữ đủ chiều cao cho hàng thứ6. Thẻ dài có ellipsis; chạm thẻ đọc nội dung đầy đủ
trong scroll phía trên. Đường nối và tóm tắt số cặp bổ sung thông tin ngoài màu.
Prepare Matching Prefabs chỉ tạo asset thiếu, không ghi đè bản đã chỉnh.

Âm báo giáo trình: chọn `Lesson Audio` dưới LearningPathView trong Hierarchy,
hoặc mở `Assets/_Game/Prefabs/UI/LessonAudio.prefab`. Component LessonAudio giữ
năm clip Correct, Incorrect, Streak, Halfway, Complete và Volume (mặc định0.5).
Clip nằm trong `Assets/_Game/Audio/Lessons/`; có thể thay từng clip ở Inspector.
AudioSource là2D, không loop và không phát khi mở màn hình. Giữ đúng một
AudioListener trong scene. Nút Cài đặt mở các thanh âm lượng chung/nhạc/âm hiệu ứng; chuyển động được chỉnh riêng.
Âm thanh chỉ áp dụng giáo trình, không thay đổi luật điểm hoặc mở khóa. Sau khi
đổi clip/âm lượng cần build lại cả Windows và WebGL để bản phân phối cập nhật.
Năm WAV hiện tại được tổng hợp riêng bằng `Backend/scripts/generate-lesson-audio.mjs`,
không dùng mẫu âm thanh của bên thứ ba.

Knowledge Defense: trong LearningPath hoặc KnowledgeDefensePrototype, mở root
KnowledgeDefense → UI → Defense Audio and Warning (nằm cạnh Battlefield). Component
DefenseFeedback giữ Selection Music, danh sách Maps (ID → BGM), Owls (ID → Shot,
Impact), Health Loss, Music Volume và Sfx Volume. Có thể thay từng clip WAV/MP3 ở
Inspector. Asset mặc định nằm trong Assets/_Game/Audio/Defense; bốn BGM dài16giây
được lặp. Không đổi ID meadow/desert/crystal hoặc ID loại cú khi chỉ thay âm thanh.

Prefab riêng: Assets/_Game/Prefabs/UI/Arcade/DefenseFeedback.prefab. Map BGM và
8SFX voices là AudioSource2D, không Play On Awake. Health border có bốn cạnh và
CanvasGroup không chặn click. Cài đặt trong HUD dùng cùng âm lượng với giáo trình; chuyển động được chỉnh riêng. Viền nháy nhẹ ở1máu khi
còn sống; tạm dừng giữ tĩnh; kết thúc/chơi lại/thoát xóa cảnh báo. Giá trị mặc định
Music Volume0.18, Sfx Volume0.38, Pulse Period1.8giây. Sau khi sửa cần build lại.
Âm mẫu được tổng hợp riêng bằng Backend/scripts/generate-defense-audio.mjs.

Viền hover/focus: mỗi nút/ô nhập có component InteractionHighlight và một con
`Interaction highlight` chứa InteractionFrame. Chọn child này trong Hierarchy
hoặc Prefab Mode để chỉnh Color, Rim, Thickness, Radius; Ellipse dùng cho nút
tròn/ô đặt cú. Frame nằm trong mép nút nên không bị scroll/map mask cắt; không
chặn raycast và không tham gia layout. Khi Play, viền hiện khi rê chuột/chọn bằng
bàn phím, tắt khi rời chuột, ẩn hoặc vô hiệu hóa. Click bằng chuột không giữ viền
focus giả. Trường nhập giữ viền khi đang soạn. Đây là phản hồi tĩnh, vẫn hiện khi
tắt hiệu ứng. Muốn preview trong Edit Mode có thể bật component InteractionFrame;
khi chạy, InteractionHighlight sẽ tự quản lý hiển thị. Menu Install Interaction
Highlights chỉ bổ sung cho control chưa có, không dựng lại UI hay đổi BGM.

Cài đặt âm lượng: root **Game Settings** trong cả3scene, prefab
`Assets/_Game/Prefabs/UI/GameSettings.prefab`. Canvas riêng sorting1000 giữ bảng
hiện trên giáo trình và minigame. Settings dialog chứa3slider Master/Music/SFX,
nút Tắt/Bật tiếng, Chuyển động và Xong. Đóng bằng Escape hoặc Xong; minigame tạm
dừng trong lúc mở, còn đồng hồ giáo trình vẫn tiếp tục. Không xây UI ở runtime.
Các nút Hiệu ứng cũ trên header nay mở Cài đặt; Monster Brawl có shortcut riêng.

Master áp dụng qua AudioListener.volume; Music/SFX nhân với âm lượng gốc trong
Inspector nên không thay clip hay base volume bạn chọn. Preferences lưu trên
thiết bị/browser đang dùng, không đồng bộ tài khoản. Lần đầu: nếu Hiệu ứng cũ đang
tắt thì Master khởi đầu0 để giữ trạng thái yên lặng; sau đó âm lượng và chuyển động
hoàn toàn độc lập. Nút Bật tiếng trả về âm lượng trước khi tắt, không đặt lại100%.
