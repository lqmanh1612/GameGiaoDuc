# Bỏ màn Home hai thẻ — 23/11/2026

Kết quả: Ready for Review locally; CMS và WebGL mới đang phục vụ tại localhost3100.
Người dùng yêu cầu bỏ màn hai thẻ Giáo trình/Lớp của tôi vì thừa sau UI mới.

## Luồng hiện tại

- Web: trang vào/đăng nhập giữ nguyên khi chưa có phiên. Học sinh đăng nhập thành
  công, hoặc mở lại `#student/home` khi đã có phiên, chuyển sang `/game/`.
- Unity: Boot và LoginFlow tải danh sách Giáo trình trực tiếp; không gọi màn Home
  hai thẻ. Header Giáo trình trở về danh sách, Lớp của tôi/Lịch sử giữ lối vào.
- Header Tài khoản và sidebar Tài khoản mở `/cms/#student/settings` trực tiếp.
  Trang này chỉ hiện hồ sơ/cài đặt hiện có. `/cms/#student/history` hiện riêng lịch
  sử luyện tập. Cả hai đều có lối trở về học tập, không còn welcome/hai thẻ.
- Màn/prefab Unity Home cũ vẫn giữ inactive để bảo toàn tài sản và tham chiếu;
  không xóa hoặc tạo lại scene khác. Nút header mới có serialized reference,
  nhìn/chỉnh được trong Hierarchy/prefab Canvas.

Không thay cookie session, CSRF, quyền, TTL, API/schema, công thức điểm, dữ liệu
câu hỏi hoặc điều kiện mở khóa. Không migration/seed/reset tiến độ. Khôi phục
tài khoản và CMS Teacher/Admin giữ chức năng cũ. GDD/framework ngoài không sửa.

## Kiểm chứng

| Kiểm tra | Bằng chứng |
| --- | --- |
| Editor compile/UI | `checks.txt`09:39:32UTC: 51 kiểm tra callback có trước,16 root ổn định, thêm account visibility/callback và Home inactive |
| CMS | Bundle build và TypeScript strict noEmit exit0 |
| CMS trình duyệt | `cms/result.json`09:47:45UTC: UI login → game; logout/relogin từ trang tài khoản/lịch sử; link Home cũ → game; Settings/History riêng; Teacher/Admin CMS giữ nguyên |
| Windows production | Build0 lỗi,138870941 bytes |
| WebGL production | Build0 lỗi,66220668 bytes, kết thúc09:51:20UTC |
| Staging điều hướng | `player/staging-result.json`09:59:23UTC: phiên sẵn có và UI login vào thẳng Giáo trình; header/class/history/account;1280×720 |
| Staging gameplay | `player-gameplay/transition-result.json`09:59:44UTC: chơi lại LV1 đúng10/10,3 sao,1767 điểm; mở đúng LV2 và bắt đầu câu hỏi |
| Delivery | `delivery.json`: HTML/loader/framework/data/Wasm và CMS app.js/app.css đang phục vụ trùng hash file mới; API/Practice/CMS200 |
| Live điều hướng | `player/result.json`10:02:48UTC: kiểm lại toàn luồng điều hướng trên localhost3100, không lỗi page/managed thuộc mẫu theo dõi |

Đã mở xem ảnh Editor, Settings web và ảnh WebGL thật sau UI login. Hai kích
thước trình duyệt1280×1000/720, DPR1.25. Không giả lập tiến độ: dùng tài khoản QA
đã hoàn thành LV1, chơi lại, giữ best/progress; phiên LV2 dở dang abandon qua API.
Các phiên/kết quả QA được thêm bình thường, không tác động tài khoản học sinh thật.

Ban đầu authoring gặp Home reference null trên Canvas template cũ (scene có
override riêng). Đã sửa và kiểm lại; `earlier-authoring-error.txt` là chẩn đoán
cũ. Đã xử lý hash state khi logout khỏi trang tài khoản, để re-login không quay
lại Settings do state cũ. Không có workaround thay chính sách xác thực.

## Bản chạy và khôi phục

WebGL core mới từ `Builds/DirectCurriculum20261123/WebGL` đã promote vào
`Builds/ReleaseWebGL`; bản trước giữ tại `Builds/BeforeDirectCurriculum20261123`.
Build storage là junction đã kiểm tra tới D:/GameTTS/GameGiaoDuc/Builds. CMS/dist
được rebuild riêng, không khởi động lại hoặc đổi cấu hình API3100. API staging
chỉ nghe localhost3101, dùng DB/config sẵn có, dừng sau kiểm thử. Backup scene,
Canvas prefab và hai nguồn CMS trước sửa nằm ở `backups/`.

Windows executable mới: `Builds/DirectCurriculum20261123/Windows/GameGiaoDuc.exe`.
Không kiểm thử lại đầy đủ gameplay có xác thực trên native Windows trong đợt này;
không suy rộng pass WebGL thành pass native. Không đóng lại source ZIP, commit,
push hoặc công bố lên Internet. Review độc lập/nghiệm thu thẩm mỹ chưa được suy diễn.

Sequential self-review: phạm vi là điều hướng/trình bày; controller tiếp tục sở
hữu luồng, UI chỉ bind callback và visibility, static control được author sẵn.
Giữ GUID và root cũ; actual compile/build, kiểm thử và hash được lưu kèm nguồn.
