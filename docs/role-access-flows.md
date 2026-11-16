# Student, Teacher and Admin entry

## Luồng sử dụng hiện tại

Điểm bắt đầu: http://localhost:3100/ → chọn khu vực theo vai trò.

1. **Học sinh:** nhận tài khoản từ Admin → vào game → đăng nhập → chọn chủ đề →
   chọn bài đã mở khóa → đọc hướng dẫn → làm bài → xem điểm/sao → mở bài tiếp theo
   nếu đạt yêu cầu. Có thể xem lại lịch sử cá nhân và chơi lại bài.
2. **Giáo viên:** nhận tài khoản giáo viên từ Admin → đăng nhập CMS → soạn và
   xuất bản câu hỏi → chuẩn bị chủ đề/chương → tạo và xuất bản Quiz Set → tạo bài
   học dùng Quiz Set → xem trước → xuất bản bài → xem Báo cáo học tập cho nội dung
   mình sở hữu. Học sinh tải lại lộ trình để nhận nội dung mới.
3. **Admin:** đăng nhập CMS → Quản trị → cấp tài khoản học sinh/giáo viên, quản lý
   quyền và trạng thái → quản trị nội dung toàn hệ thống → xem báo cáo tổng hợp.
   Không tự hạ quyền/tự khóa; hệ thống bảo vệ Admin cuối cùng.

**Phân biệt phạm vi:** chưa có tự đăng ký, đăng ký lớp, khôi phục mật khẩu hoặc
bảng tiến độ từng học sinh cho giáo viên. “Học sinh có lượt hoàn thành” là số
người có lượt hoàn thành bài trên nội dung thuộc phạm vi báo cáo, không phải số
học sinh đăng ký lớp. Học sinh hiện tự xem lịch sử của chính mình trong game.

Chọn nút Giáo viên/Admin chỉ dẫn đến đúng lối vào; quyền thật do server kiểm tra
từ tài khoản. Người dùng không tự chọn quyền khi đăng nhập.

Role entry UI2026-11-03, Story010. No registration/classroom/auth/schema change.
Open http://localhost:3100/ for the role guide (routes to /cms/).

| Role | Entry | Existing capabilities |
|---|---|---|
| Student | Vào game học sinh → /game/ | Login with issued account, play path, stars and personal history |
| Teacher | Đăng nhập giáo viên → CMS | Question Bank → Topic/Unit → Quiz Set → Level → Preview/Publish → owned reports |
| Admin | Đăng nhập Admin → CMS | Account issuance/roles/active state, global content and system reports |

Role selection only changes navigation/login guidance. The API's authenticated
database role determines permissions; selecting Admin never grants that role.
Teacher signing in through the Admin choice still gets the Teacher workspace.
A Student in CMS sees a friendly game link, not protected authoring controls.
Current self-registration/password recovery/class enrollment/individual learner
tracking remain unavailable. Admin issues Student/Teacher accounts. Teacher
reports count distinct learners with COMPLETED attempts on owned content, not
registered classroom members. CMS UI now states this distinction.

Unity AuthScreen prefab includes left Student/Teacher/Admin guidance and CMS
buttons. Student fields are initially empty. No credentials are prefilled.
Windows API endpoint is behind Cấu hình kết nối; browser uses same-origin
endpoint and hides desktop controls. CMS URL derives from the current API origin
with a teacher/admin navigation hint; only HTTP(S) allowed. Cookies/CSRF/role
validation, idle/absolute session lifetime and data ownership remain unchanged.

Editable UI: Assets/_Game/Prefabs/UI/Screens/AuthScreen.prefab, serialized
LoginPortalLinks references; LearningPathView initializes the links. Editor menu
GameGiaoDuc/UI/Clarify Role Entry creates missing role UI once, preserving existing
catalog identity/other screens. CMS RoleAccess.tsx contains access/workspace
guides; CMS/src.tsx selects workspace using the authenticated server role.
Existing gameplay data, ADR0010/Story009 backlog and acceptance exception remain.

Verification artifacts: production/qa/evidence/role-entry. CMS roles,51Unity
callbacks, refreshed Windows/WebGL builds and actual platform login/routes passed.
See report.md for scope, diagnostics and evidence. No new usability sign-off claimed.
