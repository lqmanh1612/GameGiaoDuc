# Giáo trình mẫu 5 bài — kiểm chứng LV1 → LV2

Ngày kiểm chứng: 23/11/2026. Phạm vi: bổ sung nội dung vào hệ thống cục bộ,
chơi qua WebGL hiện đang phục vụ tại http://localhost:3100/game/.

## Nội dung đã xuất bản

Giáo trình Admin **Toán cơ bản – Hành trình 5 bài**, chương **Nền tảng Toán học**:

| Level | Bộ câu hỏi | Số câu |
| --- | --- | --- |
| LV1 | Cộng trừ trong phạm vi 20 | 10 |
| LV2 | Nhân chia cơ bản | 10 |
| LV3 | Làm quen với phân số | 10 |
| LV4 | Hình học và đo lường | 10 |
| LV5 | Thử thách tổng hợp | 10 |

Tổng cộng 50 câu Classic Quiz, mỗi câu 4 lựa chọn và có giải thích. Đây là
nội dung mẫu để trải nghiệm giao diện, chưa gán lớp học hay chứng nhận phù hợp
một giáo trình chính thức. Mỗi level dùng cấu hình hiện hành: 10 câu,
15 giây/câu, đạt ít nhất 60% để mở bài tiếp theo.

Nguồn biên soạn: `design/content/curriculum-five-lessons.mjs`. Client vẫn lấy
nội dung qua API; không nhúng các câu mẫu vào Unity. Các UUID và revision đã tạo
nằm trong `content-manifest.json` cùng thư mục này.

## Kết quả kiểm chứng

- Thêm và xuất bản qua API CMS với quyền Admin hiện có, không sửa schema,
  migration, xác thực, scoring hay luật mở khóa.
- Đối chiếu từng bản ghi nội dung có trước bằng hash: topics, questions,
  quizSets giữ nguyên. Trước/sau thao tác thêm nội dung: GameSession 36,
  UserLevelProgress 14, PracticeRun 2; hash của các bảng này không đổi.
  Bằng chứng: `addition-result.json`.
- Sau đó dùng tài khoản QA dành riêng để thao tác canvas WebGL thực tế:
  mở giáo trình → LV1 → trả lời đúng 10/10 → hoàn thành 3 sao, 1780 điểm.
- Trước khi chơi chỉ LV1 mở; sau LV1, LV2 mở và LV3–LV5 vẫn khóa.
  LV1 màu vàng, LV2 màu xanh và có nhãn “Sẵn sàng học”.
- Nút **Tiếp tục** trên kết quả mở bảng giới thiệu LV2. Nút **Bắt đầu học**
  tạo đúng phiên LV2 và tải câu hỏi nhân/chia. Không tự động bắt đầu phiên mới
  khi vừa hoàn thành LV1. Bằng chứng: `transition-result.json` và ảnh 01–08.
- Kiểm thử có tạo lịch sử/tiến độ mới cho tài khoản QA đó; không reset tiến độ
  người dùng. Các phiên QA dở dang đã gọi abandon; LV1 hoàn thành được giữ lại.
  Ảnh `transition-failure.png`/steps là chẩn đoán các lần thử trước khi sửa
  bộ kiểm thử; kết quả cuối cùng là `transition-result.json` với `passed: true`.
- Đã xem ảnh thực tế các màn kết quả, lộ trình sau mở khóa, giới thiệu LV2 và
  chơi LV2. Trên bản UI hiện tại, ba chỉ báo sao ở màn kết quả đang hiện thành
  ô vàng, chưa có hình ngôi sao; dòng chữ vẫn ghi đúng 3/3 sao. Việc thêm nội
  dung này không thay đổi giao diện hoặc sửa chi tiết hình sao đó.

## Xem thử

Mở game → đăng nhập học sinh → **Giáo trình** → **Toán cơ bản – Hành trình 5 bài**.
Nếu đang đứng trong danh sách cũ, trở về rồi mở lại Giáo trình để tải dữ liệu mới.
Ảnh theo thứ tự được trình bày trong `preview.html` (mở bằng trình duyệt).
Admin cũng thấy các bộ mới trong giáo trình tương ứng trên CMS.

Lệnh đã chạy từ `Backend/`:

```powershell
node scripts/publish-curriculum-preview.mjs --apply
node scripts/verify-curriculum-level-transition.mjs
```

Script đầu có kiểm tra UUID/nội dung để tránh ghi đè bản khác. Script kiểm thử
thứ hai yêu cầu tài khoản QA chưa hoàn thành các bài mới; sau lần thành công
không chạy lại mù quáng hoặc reset tiến độ để ép kiểm thử qua.

Chưa chơi hết LV2–LV5 hoặc kiểm thử lại bản Windows trong đợt này. Không cần
build lại vì chỉ bổ sung dữ liệu API. GDD gốc và framework ngoài dự án giữ nguyên.
