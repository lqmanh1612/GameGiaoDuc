# GameGiaoDuc — Hướng dẫn cài đặt và vận hành

Game học tập dành cho học sinh, với ứng dụng **Windows/WebGL** và **Web CMS**
dành cho giáo viên, quản trị viên. Game tải câu hỏi từ REST API; tài khoản,
nội dung, kết quả và tiến độ được lưu trong PostgreSQL.

## 1. Thành phần bàn giao

| Thành phần | Nội dung |
| --- | --- |
| Source code Git | Unity project, Backend, CMS, schema và migration |
| Bản Windows | Toàn bộ thư mục `ReleaseWindows`, gồm `.exe` và các tệp đi kèm |
| Bản WebGL | Toàn bộ thư mục `ReleaseWebGL`, gồm `index.html`, `Build`, `TemplateData` |
| Tài liệu kỹ thuật | [Kiến trúc](docs/architecture/architecture.md), [ERD](docs/architecture/learning-path-data.md), [REST API](docs/architecture/openapi-learning-path.yaml) |

Bản build được bàn giao riêng với source Git. Không tách riêng `GameGiaoDuc.exe`
khỏi `GameGiaoDuc_Data`, `UnityPlayer.dll`, `MonoBleedingEdge` và các tệp đi kèm.
Source Git không bao gồm database đang sử dụng, cấu hình bí mật, `node_modules`,
cache Unity hoặc thư mục build. Dữ liệu nội dung đã soạn cần chuyển bằng backup
và restore database riêng; clone Git không tự chuyển dữ liệu đó.

## 2. Chọn cách sử dụng

### Chạy game với hệ thống đã triển khai

- **Windows:** giải nén toàn bộ gói Windows và mở `GameGiaoDuc.exe`.
  Tại màn đăng nhập, mở **Cấu hình kết nối** và nhập địa chỉ API do đơn vị vận hành
  cung cấp, dạng `https://ten-mien-cua-ban/api/v1`, rồi đăng nhập.
- **WebGL:** mở địa chỉ `/game/` trên website của hệ thống bằng trình duyệt.
- **Giáo viên/Admin:** mở `/cms/` trên cùng website và chọn đúng khu đăng nhập.

Người dùng chỉ chạy bản build với server đã có **không cần cài Unity, Node.js
hay PostgreSQL**. Cần kết nối mạng tới server trong quá trình sử dụng.
Windows và WebGL dùng cùng tài khoản, cùng API/database để đọc kết quả, tiến độ
đã lưu. Mỗi ứng dụng/trình duyệt đăng nhập riêng.

### Tự chạy toàn bộ hệ thống trên một máy

Thực hiện các mục 3–5 bên dưới. Backend và database phải chạy trước khi mở game.
`localhost` luôn là máy đang chạy ứng dụng; nó không trỏ tới máy của bên bàn giao.
Bản Windows mặc định kết nối `http://localhost:3100/api/v1`.
WebGL tự dùng API cùng địa chỉ website đang phục vụ game.

## 3. Chuẩn bị môi trường

Hướng dẫn cục bộ sử dụng **Windows và PowerShell**.

| Phần mềm | Khi nào cần |
| --- | --- |
| Node.js **22 trở lên**, kèm npm | Chạy/build Backend và CMS |
| Git | Clone và quản lý source; không cần nếu nhận source ZIP |
| Unity Hub + Unity **6000.3.12f1** | Chỉnh sửa hoặc build game từ source |
| WebGL Build Support của đúng bản Unity | Build WebGL |
| Windows Build Support (IL2CPP), Visual Studio C++ và Windows SDK | Khi chọn backend IL2CPP cho Windows |
| Trình duyệt hỗ trợ WebGL | Chơi bản WebGL và sử dụng CMS |

Luồng chạy cục bộ sử dụng PostgreSQL từ dependency `embedded-postgres`, không
cần cài thêm PostgreSQL service. Khi vận hành trên server, dùng PostgreSQL 17
với database và tài khoản kết nối riêng. Cài dependency lần đầu cần Internet.

Sau khi cài Node.js, mở lại PowerShell và kiểm tra:

```powershell
node --version
npm.cmd --version
git --version
```

Chỉ cần Git nếu sử dụng lệnh clone. Build Unity cần đủ RAM và dung lượng đĩa
cho cả output lẫn thư mục import/cache của Editor.

## 4. Cài đặt từ source và gói build

```powershell
git clone https://github.com/lqmanh1612/GameGiaoDuc.git
Set-Location .\GameGiaoDuc
$projectRoot = (Get-Location).Path

# Cả hai kết quả phải là True.
Test-Path .\Backend\package.json
Test-Path .\CMS\package.json

Set-Location "$projectRoot\Backend"
npm.cmd ci
npm.cmd run dev:setup
npm.cmd run generate

Set-Location "$projectRoot\CMS"
npm.cmd ci
npm.cmd run build
```

Nếu nhận source ZIP: giải nén, vào thư mục chứa `Assets`, `Backend`, `CMS` và
`ProjectSettings`, rồi bắt đầu từ dòng `$projectRoot = (Get-Location).Path`.
Dùng `npm ci` để cài đúng phiên bản trong lockfile.

Giải nén gói build vào thư mục source để có cấu trúc:

```text
GameGiaoDuc/
  Assets/
  Packages/
  ProjectSettings/
  Backend/
  CMS/
  Builds/
    ReleaseWindows/
      GameGiaoDuc.exe
      GameGiaoDuc_Data/
      ...
    ReleaseWebGL/
      index.html
      Build/
      TemplateData/
```

`Builds` có thể là thư mục thông thường ở vị trí source của khách hàng;
không yêu cầu ổ D hay đường dẫn máy của bên bàn giao. Nếu tự tạo player từ
source, thực hiện mục 8 để có hai thư mục release tương ứng.

`dev:setup` tạo cấu hình riêng tại `Backend/.runtime/config.json`, gồm URL
PostgreSQL, mật khẩu database, session secret và tài khoản demo. File đã có
không bị ghi đè. Giữ file này riêng tư và không đưa lên Git.

## 5. Khởi động hệ thống cục bộ

Sau khi hoàn tất mục 4, chạy từ thư mục `Backend`:

```powershell
Set-Location '<thu-muc-source>\Backend'
powershell -ExecutionPolicy Bypass -File .\scripts\start-local.ps1
```

Script khởi động hoặc dùng lại database ở `127.0.0.1:55432`, áp dụng migration,
nạp dữ liệu mẫu và khởi động API ở `127.0.0.1:3100`. Script yêu cầu có
`Builds/ReleaseWebGL/index.html` và CMS đã được build.

Kiểm tra và mở ứng dụng:

```powershell
Invoke-RestMethod http://localhost:3100/api/v1/health
Start-Process 'http://localhost:3100/game/'
```

| Địa chỉ/file | Công dụng |
| --- | --- |
| `http://localhost:3100/game/` | Game học sinh trên trình duyệt |
| `Builds/ReleaseWindows/GameGiaoDuc.exe` | Game học sinh trên Windows |
| `http://localhost:3100/cms/#login/teacher` | CMS giáo viên |
| `http://localhost:3100/cms/#login/admin` | CMS quản trị viên |
| `http://localhost:3100/api/v1/health` | Kiểm tra API/database |

Không mở WebGL bằng cách double-click `index.html`; cần phục vụ qua HTTP/HTTPS.
Không chạy thêm một database khác trên cổng 55432.

### Chạy từng dịch vụ bằng terminal

Có thể dùng cách này thay cho `start-local.ps1`, kể cả khi chỉ làm việc với CMS/API.

**Terminal 1:**

```powershell
Set-Location '<thu-muc-source>\Backend'
npm.cmd run dev:database
```

**Terminal 2**, sau khi database sẵn sàng:

```powershell
Set-Location '<thu-muc-source>\Backend'
npm.cmd run migrate
npm.cmd run seed
npm.cmd run start
```

Giữ hai terminal mở; nhấn `Ctrl+C` để dừng đúng dịch vụ đã khởi động.
Migration/seed ở đây dùng cho môi trường cục bộ. Dữ liệu mẫu không thay thế
việc restore database nội dung được bàn giao. Không chạy seed demo trên server
vận hành. Khi dùng script chạy nền, PID và log từng dịch vụ nằm trong
`Backend/.runtime`; chỉ dừng tiến trình đúng dự án, không dừng toàn bộ Node/PostgreSQL.

## 6. Tài khoản và sử dụng CMS

- **Học sinh/Giáo viên:** chọn đúng vai trò và tự đăng ký trên trang vào.
- **Demo học sinh cục bộ:** xem `DEMO_USERNAME` và `DEMO_PASSWORD` trong
  `Backend/.runtime/config.json` sau khi nạp dữ liệu mẫu.
- **Admin cục bộ:** khi database và migration đã sẵn sàng, chạy từ `Backend`:

  ```powershell
  node --import tsx scripts/seed-admin.ts
  ```

  Xem `ADMIN_USERNAME` và `ADMIN_PASSWORD` trong cấu hình riêng nói trên.
  Không có đăng ký Admin công khai. Script cấp Admin này chỉ dành cho cục bộ;
  hướng dẫn bootstrap Admin trên server nằm ở mục 9.

### Luồng sử dụng

1. Giáo viên vào **My Sets**, tạo bộ, thêm/lưu câu hỏi và chia sẻ cho lớp.
2. Giáo viên gửi mã lớp; học sinh nhập mã một lần để gia nhập.
3. Học sinh chọn bộ câu hỏi và minigame để luyện tập; kết quả được lưu qua API.
4. Giáo viên xem thống kê tại **History**.
5. Admin quản lý tài khoản, trạng thái/quyền, giáo trình và dashboard.
   Nội dung giáo trình cần xuất bản bộ và bài để học sinh nhìn thấy.

Nháp chưa xuất bản không hiện trong game. Sau khi cập nhật nội dung, mở lượt
chơi mới để lấy phiên bản mới. Việc soạn/xuất bản câu hỏi không yêu cầu build lại
Unity. Điểm, sao và mở khóa giáo trình tách riêng với lịch sử luyện tập tự chọn.

## 7. Cấu hình kết nối và dữ liệu

| Cấu hình | Ý nghĩa |
| --- | --- |
| `DATABASE_URL` | Kết nối PostgreSQL cho backend; không đưa vào Unity client |
| `SESSION_SECRET` | Secret ngẫu nhiên ít nhất 32 ký tự; giữ ổn định giữa các lần restart |
| `PORT` | Cổng API; mặc định `3100` |
| `APP_ORIGIN` | Địa chỉ truy cập hệ thống, ví dụ `http://localhost:3100` hoặc tên miền HTTPS |
| `GAME_WEB_ROOT` | Đường dẫn WebGL, mặc định `../Builds/ReleaseWebGL`, tính từ Backend |
| `NODE_ENV` | `development` cho cục bộ, `production` cho server |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Kết nối dịch vụ email xác minh/khôi phục tài khoản |

Xem mẫu tại [Backend/.env.example](Backend/.env.example). Ứng dụng không tự nạp
`.env`; thiết lập biến môi trường cho tiến trình hoặc dùng cơ chế nạp env của
Node/service manager. Luồng cục bộ đọc các giá trị riêng từ `.runtime/config.json`.

Để sử dụng thư xác minh/khôi phục, cấu hình SMTP của nhà cung cấp và địa chỉ gửi
hợp lệ trước khi khởi động API. Ví dụ trong terminal chạy API:

```powershell
$env:SMTP_HOST = 'smtp.example.com'
$env:SMTP_PORT = '587'
$env:SMTP_USER = '<tai-khoan-smtp>'
$env:SMTP_PASSWORD = '<mat-khau-hoac-khoa-smtp>'
$env:SMTP_FROM = 'Tri thuc <noreply@ten-mien-cua-ban>'
npm.cmd run start
```

Không ghi mật khẩu thật vào source hoặc gửi chung trong gói công khai.
Sao lưu database trước khi nâng cấp; giữ cả lịch sử migration.
Database cục bộ nằm trong `Backend/.runtime/postgres`: không xóa `.runtime`
để xử lý lỗi kết nối khi còn dữ liệu cần giữ. Hướng dẫn backup/restore server
được cung cấp trong tài liệu triển khai ở mục 9.

## 8. Chỉnh sửa và build từ source

### Backend và CMS

```powershell
Set-Location '<thu-muc-source>\Backend'
npm.cmd run generate
npm.cmd run build

Set-Location '..\CMS'
npm.cmd exec tsc -- --noEmit
npm.cmd run build
```

Backend `build` kiểm tra TypeScript, không tạo bundle; chạy API bằng
`npm run start` trong Backend. CMS build ra `CMS/dist` và được Express phục vụ.
Sau khi sửa CMS, build lại CMS và tải lại trang. Sau khi sửa backend/config,
khởi động lại API.

### Unity Windows và WebGL

Unity Hub → Add project từ thư mục source → mở bằng **6000.3.12f1**.
Scene chính: `Assets/_Game/Scenes/LearningPath.unity`. Khởi động backend trước Play.
UI chỉnh được trong Hierarchy/Inspector và prefab; xem
[hướng dẫn chỉnh UI](docs/ui-prefab-editing.md). Giữ các file `.meta` khi thay asset.

Lưu và đóng Editor của dự án trước khi chạy batch. Sửa hai đường dẫn dưới đây
cho máy đang sử dụng. Lệnh build sẽ ghi output vào hai thư mục release;
sao lưu bản release trước nếu cần giữ lại.

```powershell
$projectRoot = 'C:\duong-dan\GameGiaoDuc'
$unityEditor = 'C:\Program Files\Unity\Hub\Editor\6000.3.12f1\Editor\Unity.exe'
New-Item -ItemType Directory -Path "$projectRoot\Logs" -Force | Out-Null
$env:DOTNET_PROCESSOR_COUNT = '1'
$env:EMCC_CORES = '1'
$buildLog = Join-Path $projectRoot 'Logs\production-build.log'
$buildArguments = @(
  '-batchmode', '-nographics', '-quit',
  '-projectPath', ('"' + $projectRoot + '"'),
  '-buildTarget', 'WebGL', '-job-worker-count', '1',
  '-executeMethod', 'ProductionBuild.Batch',
  '-logFile', ('"' + $buildLog + '"')
)
$buildProcess = Start-Process -FilePath $unityEditor -WindowStyle Hidden `
  -ArgumentList $buildArguments -Wait -PassThru
if ($buildProcess.ExitCode -ne 0) { throw "Build lỗi. Xem $buildLog" }
```

Output:

- `Builds/ReleaseWindows/GameGiaoDuc.exe` và các tệp đi kèm.
- `Builds/ReleaseWebGL/index.html` và các tệp đi kèm.

Hai nền tảng dùng chung source Unity và scene chính, gồm toàn bộ luồng học sinh.
Sau khi sửa UI/gameplay Unity, cần build lại từng nền tảng và thay gói player
trên máy/server. WebGL đã triển khai không tự cập nhật khi chỉ sửa trong Editor.

## 9. Triển khai trên server

Với hệ thống truy cập qua Internet, triển khai API, PostgreSQL, CMS và WebGL
trên server với HTTPS. Người dùng Windows cấu hình URL API của server; người dùng
web mở website tương ứng. Chỉ server cần truy cập database.

[Hướng dẫn triển khai HTTPS](deployment/https/README.md) cung cấp cấu hình
Linux/systemd/Caddy, biến môi trường, migration, cấp Admin ban đầu, SMTP và backup.
Nếu sử dụng PostgreSQL Neon, xem [hướng dẫn kết nối Neon](deployment/neon/README.md).
Không dùng script khởi tạo/seed demo cục bộ để vận hành production.

## 10. Xử lý lỗi thường gặp

| Hiện tượng | Cách xử lý |
| --- | --- |
| Không tìm thấy thư mục Backend | Vào đúng thư mục chứa Assets, Backend và CMS sau khi clone/giải nén |
| Không nhận `npm.cmd` | Cài Node.js kèm npm, mở lại terminal và kiểm tra PATH |
| Windows không đăng nhập/tải câu hỏi | Kiểm tra API health và URL trong Cấu hình kết nối; localhost chỉ máy hiện tại |
| Cổng 3100 hoặc 55432 đã dùng | Kiểm tra dịch vụ đang chạy, không mở thêm bản trùng cổng |
| Script báo không tìm thấy WebGL player | Kiểm tra `Builds/ReleaseWebGL/index.html` hoặc `GAME_WEB_ROOT` |
| CMS không hiện thay đổi | Build lại CMS và tải lại trình duyệt |
| Câu hỏi mới không hiện trong game | Kiểm tra lưu/xuất bản/chia sẻ đúng lớp hoặc xuất bản bài giáo trình, rồi mở lượt mới |
| Không nhận thư xác minh/đặt lại mật khẩu | Kiểm tra cấu hình SMTP, địa chỉ gửi và log API; khôi phục cần email đã xác minh |
| Unity báo dự án đang mở | Lưu và đóng Editor đang dùng cùng thư mục trước khi batch build |

## 11. Công nghệ và cấu trúc source

| Thành phần | Công nghệ |
| --- | --- |
| Game | Unity 6000.3.12f1, C#, uGUI, TextMeshPro, UnityWebRequest |
| CMS | React 19, TypeScript, esbuild |
| API | Node.js, Express 5, TypeScript, tsx, Zod |
| Database | PostgreSQL 17, Prisma 6.19.3 |
| Xác thực | Cookie server session, express-session, PostgreSQL session store, bcryptjs, CSRF |
| Email | Nodemailer, SMTP |

| Thư mục | Nội dung |
| --- | --- |
| `Assets/_Game` | Scripts, scenes, prefabs, UI, hình ảnh và âm thanh Unity |
| `Packages`, `ProjectSettings` | Dependency và cấu hình Unity |
| `Backend/src` | REST API và nghiệp vụ |
| `Backend/prisma` | Schema, migration và dữ liệu mẫu |
| `CMS` | Source Web CMS |
| `deployment` | Cấu hình và hướng dẫn triển khai |
| `docs/architecture` | Kiến trúc, ERD và tài liệu API |

Các phiên bản dependency được quản lý bằng lockfile. Giữ lockfile khi bàn giao
và dùng `npm ci` để cài lại môi trường.
