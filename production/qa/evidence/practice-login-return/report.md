# Quay lại luyện tập sau đăng nhập — 23/11/2026

Đã sửa CMS để dùng `next` cho học sinh khi đường dẫn đích là `/practice/`
nội bộ. Giữ query xác định lớp/bộ/lượt/trang kết quả; không chuyển sang URL
ngoài hệ thống hoặc các route CMS/API. Không đổi cookie, CSRF, quyền, TTL,
scoring, schema hay dữ liệu nội dung/tiến độ trên database dự án.

## Kiểm chứng thực tế

Trước sửa, cùng kiểm thử trình duyệt thất bại: đích mong đợi là bộ câu hỏi
nhưng trình duyệt chuyển sang `/game/`; xem `before-fix.txt`.

Sau sửa, lệnh từ Backend:

```powershell
node --import tsx scripts/verify-completion.mjs --practice-login-return
```

Exit0, `PRACTICE_LOGIN_RETURN_PASS checks=6`, `QA_DATABASE_REMOVED`.
Fixture chỉ tạo trong database QA ngẫu nhiên; database này đã được dọn.

| Kiểm tra | Kết quả |
| --- | --- |
| Mở bộ khi chưa đăng nhập, nhập sai rồi đăng nhập đúng | Trở lại đúng lớp/bộ và danh sách trò |
| Thu hồi phiên khi đang ở câu2, bấm đáp án rồi đăng nhập lại | Trở lại đúng run/câu2; vẫn chỉ1 run và1 answer đã lưu trước đó |
| Phiên còn hợp lệ, đích là trang kết quả/ôn lại | Giữ run và view=results |
| Settings tường minh, logout và đăng nhập thông thường | Settings vẫn mở riêng; logout bỏ next; login về Giáo trình |
| URL ngoài, CMS/API, traversal, backslash và ký tự điều khiển | Về Giáo trình, không theo đích bị từ chối |
| Giáo viên và Admin với query next | Vẫn ở CMS theo vai trò |

Chi tiết cuối: `result.json`; ảnh thực tế đã xem: `returned-set.png` và
`resumed-run.png`. `last-failure.txt` là lỗi locator của harness ở lần thử trước
(hai nút Đăng xuất); đã chỉ rõ nút trong main và kiểm thử lại đạt.

CMS build và strict TypeScript exit0; hai script JavaScript qua node --check;
git diff --check đạt. Đây là kiểm thử điều hướng trên trình duyệt, không thay
thế nghiệm thu lại toàn bộ gameplay Windows/WebGL.

## Bản đang phục vụ

Bundle CMS đã build vào CMS/dist, được API3100 phục vụ ngay. Đối chiếu HTTP
app.js với file build bằng SHA256 đạt. Đăng nhập UI trên3100 quay lại /practice/
đạt; tài khoản QA hiện không có bộ được chia sẻ nên thử bộ/lượt cụ thể được
chứng minh trên database cô lập3101. Xem `live-result.json` cho source hashes.
Không tạo lượt chơi, nhập mã lớp, sửa nội dung hoặc tiến độ trên3100; các phiên
đăng nhập dùng kiểm tra đã logout. Không restart API, rebuild Unity hay đóng ZIP.
