# GameGiaoDuc

GameGiaoDuc là game hỏi đáp cho học sinh trên Windows và trình duyệt. Giáo viên dùng CMS để soạn câu hỏi, chia sẻ bộ câu hỏi cho lớp và xem kết quả. Quản trị viên dùng CMS để quản lý tài khoản và xuất bản giáo trình.

## Sử dụng khi trường đã có máy chủ

| Bạn muốn | Cách mở |
| --- | --- |
| Học sinh chơi trên trình duyệt | Mở đường dẫn game do trường cung cấp (có đuôi `/game/`). Chọn **Đăng nhập** hoặc **Tạo tài khoản**. |
| Học sinh chơi trên Windows | Giải nén toàn bộ gói Windows vào một thư mục, mở `GameGiaoDuc.exe`. Ở màn đăng nhập, chọn **Cấu hình kết nối**, nhập địa chỉ API của trường (ví dụ `https://quiz.example.edu/api/v1`), rồi đăng nhập. |
| Giáo viên soạn bài | Mở CMS của trường (đuôi `/cms/#login/teacher`). Giáo viên có thể tự tạo tài khoản tại đây. |
| Quản trị viên quản lý hệ thống | Mở CMS quản trị (đuôi `/cms/#login/admin`) và đăng nhập bằng tài khoản quản trị được cấp. |

Để chơi, bạn chỉ cần trình duyệt hoặc gói Windows và kết nối đến máy chủ. Hãy giữ tệp `.exe` cùng các thư mục và thư viện đã giải nén. Khi dùng cùng tài khoản trên Windows và trình duyệt, bạn có thể xem lại tiến độ đã lưu trên cùng máy chủ.

## Cài đặt trên một máy Windows

Dùng cách này để chạy game, CMS và cơ sở dữ liệu trên cùng một máy. Cài **Node.js 22 trở lên** kèm npm, rồi chuẩn bị **mã nguồn** và **gói WebGL**. Chuẩn bị thêm gói Windows nếu muốn chơi bằng `.exe`. PostgreSQL được cài cùng các thư viện của dự án. Nếu bạn chỉ có mã nguồn và muốn chơi trên trình duyệt, hãy làm thêm bước **Tạo bản game từ mã nguồn** trước khi khởi động hệ thống.

### 1. Mở thư mục dự án

- **Nếu nhận mã nguồn dạng ZIP**, giải nén và mở thư mục có tệp `README.md` này cùng các thư mục `Assets`, `Backend`, `CMS` và `ProjectSettings`. Trong File Explorer, nhập `powershell` vào thanh địa chỉ rồi nhấn Enter.
- **Nếu dùng Git**, mở PowerShell tại nơi bạn muốn lưu dự án và chạy hai lệnh sau.

```powershell
git clone https://github.com/lqmanh1612/GameGiaoDuc.git
Set-Location .\GameGiaoDuc
```

Nếu bạn đang ở thư mục chứa `GameGiaoDuc.exe` và thấy thư mục con `GameGiaoDuc-main` vừa giải nén từ GitHub, chạy `Set-Location .\GameGiaoDuc-main`. Nếu bạn chỉ nhận gói Windows, hãy dùng địa chỉ API do đơn vị vận hành cung cấp theo mục **Sử dụng khi trường đã có máy chủ**. Để tự chạy máy chủ, bạn cần thêm gói mã nguồn.

Các lệnh PowerShell bên dưới đều bắt đầu tại thư mục chứa README. Chạy lệnh sau và kiểm tra kết quả là `True` trước khi cài đặt.

```powershell
Test-Path -LiteralPath .\Backend\scripts\start-local.ps1
```

Kiểm tra Node.js và npm trong cùng cửa sổ.

```powershell
node --version
npm.cmd --version
```

### 2. Đặt các bản game vào dự án

Tạo thư mục `Builds` bên cạnh `Backend` và `CMS`. Giải nén gói WebGL rồi đặt **cả thư mục** `ReleaseWebGL` vào `Builds`. Nếu có gói Windows, đặt `ReleaseWindows` cạnh `ReleaseWebGL`. Sau khi giải nén, bạn sẽ thấy các tệp ở những vị trí sau.

| Bản game | Tệp cần tìm |
| --- | --- |
| WebGL | `Builds/ReleaseWebGL/index.html`, cùng thư mục `Build` của bản WebGL |
| Windows | `Builds/ReleaseWindows/GameGiaoDuc.exe`, cùng `GameGiaoDuc_Data` và các thư viện đi kèm |

### 3. Cài thư viện và chuẩn bị CMS

Chạy lần lượt các lệnh sau. Lần cài đầu cần kết nối Internet để tải thư viện.

```powershell
npm.cmd --prefix .\Backend ci
npm.cmd --prefix .\Backend run dev:setup
npm.cmd --prefix .\Backend run generate
npm.cmd --prefix .\CMS ci
npm.cmd --prefix .\CMS run build
```

Bước này tạo cấu hình riêng cho lần cài đặt tại `Backend/.runtime/config.json` và tạo giao diện CMS tại `CMS/dist`.

### 4. Khởi động và kiểm tra

Nếu chỉ có gói Windows và mã nguồn, làm theo mục **Nếu bạn chỉ muốn chạy CMS hoặc dùng gói Windows mà chưa tải gói WebGL** bên dưới. Nếu đã đặt gói WebGL ở bước 2, chạy lệnh sau.

```powershell
powershell -ExecutionPolicy Bypass -File .\Backend\scripts\start-local.ps1
```

Lệnh khởi động PostgreSQL, tạo cấu trúc dữ liệu, nạp bài mẫu và chạy API ở chế độ nền. Khi thấy **WebGL ready**, mở [game học sinh](http://localhost:3100/game/), [CMS giáo viên](http://localhost:3100/cms/#login/teacher) hoặc [CMS quản trị](http://localhost:3100/cms/#login/admin). Với bản Windows, mở `Builds/ReleaseWindows/GameGiaoDuc.exe` và dùng địa chỉ API `http://localhost:3100/api/v1`.

Để xác nhận API kết nối được cơ sở dữ liệu, chạy lệnh sau. Kết quả mong đợi là `ok`.

```powershell
(Invoke-RestMethod 'http://localhost:3100/api/v1/health').status
```

Sau khi khởi động lại máy, chạy lại lệnh ở đầu bước 4. Tài khoản, bài học và tiến độ được lưu trong `Backend/.runtime/postgres`. Giữ thư mục dữ liệu và tệp cấu hình cho các lần sử dụng sau.

<details>
<summary>Nếu bạn chỉ muốn chạy CMS hoặc dùng gói Windows mà chưa tải gói WebGL</summary>

Thực hiện bước 1 và 3, rồi mở hai cửa sổ PowerShell tại thư mục chứa README. Trong cửa sổ thứ nhất, khởi động PostgreSQL.

```powershell
npm.cmd --prefix .\Backend run dev:database
```

Khi thấy `Development PostgreSQL ready`, chạy các lệnh sau trong cửa sổ thứ hai.

```powershell
npm.cmd --prefix .\Backend run migrate
npm.cmd --prefix .\Backend run seed
npm.cmd --prefix .\Backend run start
```

Giữ cả hai cửa sổ mở khi sử dụng. Kiểm tra API bằng lệnh ở bước 4 trong một cửa sổ khác. Khi thấy `ok`, mở `GameGiaoDuc.exe` trong gói Windows, chọn **Cấu hình kết nối** ở màn đăng nhập, nhập `http://localhost:3100/api/v1` rồi đăng nhập. Để dùng CMS, mở địa chỉ CMS tương ứng ở trên. Khi muốn dừng hệ thống, nhấn Ctrl+C ở cửa sổ API trước, rồi ở cửa sổ PostgreSQL.

</details>

### 5. Đăng nhập lần đầu

- **Học sinh** có thể tạo tài khoản trong game. Để thử ngay bài mẫu, dùng tên và mật khẩu tại hai mục `DEMO_USERNAME`, `DEMO_PASSWORD` trong `Backend/.runtime/config.json`.
- **Giáo viên** chọn **Tạo tài khoản** trong CMS giáo viên. Vào **My Sets** để tạo bộ câu hỏi, chia sẻ cho lớp rồi gửi mã lớp cho học sinh. Sau khi học sinh chơi, mở **History** để xem kết quả.
- **Quản trị viên** chạy khối lệnh dưới đây một lần sau bước 4. Sau đó, mở `Backend/.runtime/config.json`, lấy hai giá trị `ADMIN_USERNAME`, `ADMIN_PASSWORD` để đăng nhập CMS quản trị. Tệp cấu hình chứa thông tin đăng nhập riêng của lần cài đặt này.

```powershell
Push-Location .\Backend
try {
    node --import tsx scripts/seed-admin.ts
} finally {
    Pop-Location
}
```

## Vận hành trên máy chủ của trường

Để nhiều thiết bị dùng chung lớp học và tiến độ, triển khai API, CMS và WebGL trên một tên miền HTTPS, kết nối API với PostgreSQL. Sau khi triển khai, gửi đường dẫn game, đường dẫn CMS và địa chỉ API cho người dùng Windows. Hướng dẫn cài đặt dịch vụ, tạo quản trị viên đầu tiên và sao lưu nằm trong [hướng dẫn triển khai HTTPS trên Linux](deployment/https/README.md).

| Thiết lập | Giá trị cần chuẩn bị |
| --- | --- |
| `DATABASE_URL` | Chuỗi kết nối tới cơ sở dữ liệu PostgreSQL của đơn vị. |
| `SESSION_SECRET` | Chuỗi bí mật ngẫu nhiên ít nhất 32 ký tự. Lưu cố định để duy trì phiên giữa các lần khởi động. |
| `APP_ORIGIN` | Địa chỉ HTTPS công khai, ví dụ `https://quiz.example.edu`, viết đến hết tên miền. |
| `GAME_WEB_ROOT` | Thư mục chứa `index.html` của game. Giá trị mặc định là `../Builds/ReleaseWebGL`, tính từ `Backend`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Thông tin nhà cung cấp email và địa chỉ gửi, dùng khi bật xác minh email và khôi phục mật khẩu. |

Dịch vụ API nhận các giá trị này qua biến môi trường. Mẫu cấu hình bao gồm cả chế độ production, cổng API và thiết lập proxy HTTPS. [Mẫu cấu hình máy chủ](deployment/https/api.env.example)

Để chuyển tài khoản, bộ câu hỏi và lịch sử có sẵn sang hệ thống mới, sao lưu và khôi phục cơ sở dữ liệu PostgreSQL. Mã nguồn và gói game chỉ chứa ứng dụng.

## Tạo bản game từ mã nguồn

Bước này dành cho người muốn tự tạo gói Windows và WebGL. Trong **Unity Hub**, cài **Unity 6000.3.12f1** cùng **WebGL Build Support**. Nếu chọn IL2CPP cho Windows, cài thêm **Windows Build Support (IL2CPP)**, công cụ C++ của Visual Studio và Windows SDK.

Trong Unity Hub, chọn **Add** rồi mở thư mục chứa `Assets` và `ProjectSettings`. Để thử trong Editor, mở `Assets/_Game/Scenes/LearningPath.unity` rồi nhấn **Play**. Xem thêm [hướng dẫn chỉnh UI trong Unity](docs/ui-prefab-editing.md).

**Chạy thử bản Windows trong Unity:** mở **File → Build Profiles**, chọn **Windows** làm nền tảng đang hoạt động. Trong **Scene List** của cấu hình đang dùng, kiểm tra `LearningPath` là scene được bật ở vị trí đầu tiên. Nếu bản mã nguồn đang liệt kê `SampleScene`, bỏ chọn scene đó, mở `LearningPath.unity` rồi nhấn **Add Open Scenes** và bật `LearningPath`. Chọn **Build And Run** và một thư mục đầu ra. Để đăng nhập và tải bài học, khởi động API và PostgreSQL theo bước 4 hoặc kết nối đến API của trường.

**Tạo cả hai gói để phân phối**

1. Lưu thay đổi và đóng Editor. Nếu muốn giữ bản trước, sao chép hai thư mục release sang nơi lưu trữ trước khi build.
2. Trong Unity Hub, tìm vị trí cài của phiên bản Editor trên. Chạy khối lệnh sau từ thư mục chứa README. Khi PowerShell hỏi, nhập đường dẫn đầy đủ đến tệp `Unity.exe` trong thư mục `Editor` của phiên bản đó.

```powershell
$unityEditor = (Read-Host 'Đường dẫn đến Unity.exe').Trim('"')
$projectRoot = (Get-Location).Path
$logDir = New-Item -ItemType Directory -Path .\Logs -Force
$buildLog = Join-Path $logDir.FullName 'production-build.log'
$buildArgs = @(
    '-batchmode', '-nographics', '-quit',
    '-projectPath', ('"' + $projectRoot + '"'),
    '-buildTarget', 'WebGL',
    '-executeMethod', 'ProductionBuild.Batch',
    '-logFile', ('"' + $buildLog + '"')
)
$build = Start-Process -FilePath $unityEditor -ArgumentList $buildArgs -WindowStyle Hidden -Wait -PassThru
if ($build.ExitCode -ne 0) { throw "Build thất bại. Xem $buildLog" }
```

Khi hoàn tất, bản trình duyệt nằm trong `Builds/ReleaseWebGL` và bản Windows trong `Builds/ReleaseWindows`. Để chạy hai bản này trên máy hiện tại, thực hiện bước **Khởi động và kiểm tra** ở trên.

## Cập nhật nội dung và ứng dụng

| Bạn đã thay đổi | Cách áp dụng |
| --- | --- |
| Câu hỏi hoặc giáo trình | Xuất bản bài hoặc chia sẻ bộ câu hỏi trong CMS. Mở lượt chơi mới để nhận nội dung đã cập nhật. |
| Giao diện CMS | Chạy `npm.cmd --prefix .\CMS run build`, triển khai thư mục `CMS/dist` rồi tải lại trang. |
| Mã API | Chạy `npm.cmd --prefix .\Backend run build` để kiểm tra TypeScript rồi khởi động lại dịch vụ API với mã mới. |
| Giao diện hoặc gameplay Unity | Tạo lại hai bản game. Cập nhật thư mục WebGL trên máy chủ và phân phối gói Windows mới cho học sinh. |

## Xử lý sự cố khi cài đặt

| Hiện tượng | Cách kiểm tra |
| --- | --- |
| PowerShell báo thiếu `Backend/package.json` | Mở thư mục chứa cả `Backend` và `CMS`. Với tệp ZIP, thư mục này có thể nằm thêm một cấp bên trong thư mục vừa giải nén. |
| PowerShell không nhận `npm.cmd` | Cài Node.js kèm npm, mở lại PowerShell và chạy `npm.cmd --version`. |
| Script báo `Missing WebGL player` | Kiểm tra vị trí `Builds/ReleaseWebGL/index.html`. Nếu gói ZIP đã chứa `Builds`, giải nén sao cho chỉ có một cấp `Builds`. |
| Trang game không tải hoặc Windows không đăng nhập được | Mở `/api/v1/health` trên máy chủ đang dùng. Với cài đặt cục bộ, chạy lại bước 4. Với máy chủ của trường, kiểm tra tên miền trong **Cấu hình kết nối**. |
| Script báo lỗi cổng hoặc dịch vụ | Cấu hình cục bộ dùng cổng `3100` cho API và `55432` cho PostgreSQL. Xem `api.stderr.log` hoặc `database.stderr.log` trong `Backend/.runtime`. |

## Công nghệ và tài liệu kỹ thuật

| Thành phần | Công nghệ | Thư mục |
| --- | --- | --- |
| Game học sinh | Unity, C#, uGUI, TextMeshPro, UnityWebRequest | `Assets/_Game` |
| CMS giáo viên và quản trị viên | React, TypeScript, esbuild | `CMS` |
| REST API | Node.js, Express, TypeScript, Zod | `Backend/src` |
| Dữ liệu | PostgreSQL, Prisma | `Backend/prisma` |

Tài liệu cho đội kỹ thuật gồm [kiến trúc hệ thống](docs/architecture/architecture.md), [sơ đồ cơ sở dữ liệu](docs/architecture/learning-path-data.md), [schema Prisma](Backend/prisma/schema.prisma) và [đặc tả REST API](docs/architecture/openapi-learning-path.yaml).
