# Chỉnh sửa UI bằng prefab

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
