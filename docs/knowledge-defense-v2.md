# Chỉnh Knowledge Defense v2

Scene: `Assets/_Game/Scenes/KnowledgeDefensePrototype.unity`.
Prefab: `Assets/_Game/Prefabs/UI/Arcade/KnowledgeDefenseUI.prefab`.
Mở scene rồi mở `Knowledge Defense → Knowledge Defense UI → Game` để xem:
Map groups, build pads, Enemy pool, Range indicator, effect pool và các screen
Welcome/Quiz/Feedback/Build/Wave/Won/Lost/Loading/Error. Bật từng screen để xem;
không cần Play. Không lưu thay đổi trong Play Mode.

Welcome có ba thẻ map và ba nút độ khó. Build có sáu thẻ trụ, chân dung, vai trò,
giá và bảng nâng/bán/ưu tiên mục tiêu. Mỗi trụ là một nhân vật cú theo linh vật
chủ đạo, phân biệt bằng trang bị, màu và hiệu ứng; cấp nâng hiển thị bằng nhãn Lv.
Sprite map/portrait được gắn trên component
KnowledgeDefenseScreen; hình nguồn ở `Assets/_Game/Art/DefenseV2`.

`KnowledgeDefenseV2.json` là tuning cục bộ, không phải bộ câu hỏi học sinh.
Khi vào từ lớp, chín lượt hỏi và phản hồi lấy từ API. Mẫu trong asset chỉ dùng
khi mở scene/standalone preview không có run của lớp.

| Độ khó | Xu đầu | Xu/câu đúng | Máu thư viện | Hệ số máu quái |
|---|---:|---:|---:|---:|
| Thư thả |120|40|8|0.80|
| Tiêu chuẩn |100|30|6|1.00|
| Thử thách |110|25|5|1.08|

Máu cơ sở tăng48→80→124 theo đợt; map nhân thêm1.00/1.03/1.08. Mức Thử thách
có đệm xu ban đầu để còn chiến thuật xây trụ đầu, nhưng kiếm ít xu hơn mỗi câu.
Map/độ khó chỉ chọn trước khi trả lời. Có thể chọn lại ở lượt mới sau kết quả.

| Trụ | Giá | Vai trò |
|---|---:|---|
| Cú xạ thủ |50|Cung/lông vũ sáng; bắn nhanh một mục tiêu|
| Cú băng |50|Cánh băng/bông tuyết; làm chậm, hỗ trợ sát thương|
| Cú bom |80|Kính phi công/quả bom; sát thương mọi quái trong vùng nổ|
| Cú sấm |90|Lông tím/tia điện; nối mục tiêu khác nhau, giảm lực mỗi bước|
| Cú viễn vọng |85|Áo xanh/ống nhòm; tầm xa, đòn mạnh, nạp chậm|
| Cú lửa |75|Lông cam đỏ/ngọn lửa; lửa lan và đốt có thời hạn|

Nâng đến cấp3; bán hoàn65% vốn đã chi, không sinh lãi. Đổi ưu tiên đầu hàng,
máu cao hoặc gần trụ. Xây/nâng/bán giữa đợt; trong đợt có pause và tốc độ1x/2x.
Điểm/sao/mở khóa giáo trình không liên quan các xu/trụ này. Win/Loss của arcade
vẫn là thông tin client chưa xác minh trong báo cáo theo ADR0015.

Muốn sửa đường/quỹ đạo hoặc điểm đặt: sửa `maps.route/pads` trong asset JSON,
rồi chạy authoring chủ động khi Editor không có thay đổi chưa lưu. Authoring sẽ
áp lại riêng UI của scene này; không chạy để lưu các sửa Inspector nhỏ. Công cụ
`DefenseUpgradeBatch.AuthorAndCheck` có bản sao scene/prefab cũ trong evidence.
Không chạy hai Editor cùng project. Build ra thư mục staged, kiểm thử trước khi
thay bản live; giữ bản trước để rollback. Bằng chứng Story018 ở
production/qa/evidence/defense-v2; Story019 ở production/qa/evidence/defense-terrain-vfx.

Vào chơi từ Chơi tự chọn: chọn bộ của lớp → Knowledge Defense → Chơi Knowledge
Defense → chọn map/độ khó → Vào trận. Mỗi đợt trả lời ba câu rồi dùng xu xây trụ;
trụ tự đánh trong đợt. Khi chọn trụ đã xây, bảng hiển thị sát thương/tầm/nhịp,
giá nâng, tiền bán và ưu tiên mục tiêu. Điện cấp1 nối tối đa3 quái, cấp2–3 tăng
thêm một mục tiêu/cấp; không nối lại cùng quái, mỗi nhảy giảm lực. Băng/lửa có
thời hạn và không cộng dồn vô hạn. Thắng/thua đều có chơi lại/đổi map và về bộ.

Thông số hiện tại đã được kiểm tra bằng mô phỏng C# cho cả9 tổ hợp: có phương án
xây trong ngân sách để thắng khi trả lời đúng. Đây không thay thế đánh giá độ khó
với học sinh thật; đặc biệt Thử thách cần xem lại qua nhóm chơi thử. Chưa lưu
map/độ khó/vị trí trụ để tiếp tục trận sau reload. Lượt mới bắt đầu trận mới.

Để kiểm thử lại, chạy từ thư mục Backend:
`node --import tsx scripts/verify-pilot-acceptance.mjs --defense-terrain`.
Lệnh dùng database tạm riêng, cần backend dependencies/PostgreSQL và browser QA
đã được cài theo dự án. Nó phục vụ player staged, không áp migration lên dữ liệu
đang dùng. Chỉ promote sau khi report WebGL passed và source/player hash khớp.

Story019 mở rộng canvas thành1600×900 và map1090×570. Trên cùng khung hình16:9,
diện tích map hiển thị tăng khoảng36%; mỗi map có18 điểm đặt và20 điểm tuyến.
Các đoạn đường quay lại gần nhau tạo vị trí đánh nhiều lượt. Điểm ghi CAO cộng20
tầm bắn cho cú trên điểm đó; sát thương/giá không đổi. Hồ, cây, đá và phế tích là
địa hình không xây được; chỉ đặt tại các ô +. Chúng không bí mật chặn tầm nhìn
hay làm chậm quái. Sửa maps.terrain/vantagePads trong JSON rồi chủ động author lại.
Tọa độ x/y tính từ góc trên trái map, x sang phải/y xuống dưới; vantagePads dùng
chỉ số điểm đặt bắt đầu từ0. Không chạy authoring để lưu các sửa layout nhỏ.

Terrain.png là atlas3×2: hồ/cụm cây/đá, phế tích/pha lê/ốc đảo. Sáu sprite Terrain_0…5
được gắn trên KnowledgeDefenseScreen. Giữ meta/GUID khi thay hình. Bộ địa hình gốc
và prompt ở design/references/defense-terrain-art.json và defense-terrain-atlas-prompt.txt.

Pool Projectile / impact template dùng DefenseVfxGraphic. Có nhóm VFX Preview
Examples — not gameplay: bật nhóm trong Edit Mode, chọn từng ví dụ và chỉnh
previewProgress để xem đường đạn/va chạm. Ví dụ tự tắt trong Play. Tham số family0…5
lần lượt là xạ thủ/băng/bom/sấm/viễn vọng/lửa; Graphic Color chỉnh sắc/độ trong.
Giữ đúng map parent/RectTransform; hiệu ứng không tạo GameObject cố định lúc chạy.
Đạn bay/va chạm là hình ảnh; thời điểm sát thương, áp băng/lửa của combat không đổi.
Tạm dừng đóng băng cả hiệu ứng;2x tăng tốc đồng bộ. Điện nối giảm sáng theo lực mỗi
bước. Không có rung màn hình hay chớp sáng toàn màn hình.
