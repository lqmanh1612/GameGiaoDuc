# GameGiaoDuc — tri thức.

Game học tập single-player với **Unity Windows/WebGL**, REST API và Web CMS.

Kết nối Neon thử nghiệm: xem [hướng dẫn](deployment/neon/README.md) và
[bằng chứng kiểm thử](production/qa/evidence/neon-setup/report.md).
Tại thư mục gốc, `npm run build` kiểm tra Backend/CMS; `npm start` chạy profile
Neon riêng ở cổng3102. Đây chưa phải bản ứng dụng đã công bố trên Internet.

Bản học sinh Unity thống nhất đã được build và kiểm thử trên Windows/WebGL
ngày 26/11/2026, đang phục vụ tại `/game/`. Xem
[báo cáo kiểm chứng](production/qa/evidence/unified-student-unity/report.md)
để biết phạm vi, bằng chứng và giới hạn còn lại.
Giáo viên/Admin xuất bản nội dung trên CMS; game tải câu hỏi từ API, lưu kết quả
và tiến độ trong PostgreSQL. Thay câu hỏi không cần build lại Unity.

**Toàn bộ luồng học sinh dùng chung source Unity trên Windows và WebGL:**
trang vào, đăng ký/đăng nhập, giáo trình, lớp/bộ, năm chế độ luyện tập, kết quả,
ôn câu sai, tiếp tục lượt, lịch sử và tài khoản. CMS giáo viên/Admin giữ trên web.
UI dùng bản mới nhất: tri thức., cú đồng hành, thẻ trò có ảnh và các map/cú phòng thủ.
Quyết định và bằng chứng: [ADR0021](docs/architecture/adr-0021-unified-student-unity.md),
[Story020](production/epics/learning-path-v2/story-020-unified-student-unity.md).

## Chức năng hiện có

- **Giáo trình:** Chủ đề → Chương → Bài học; Classic Quiz, Đúng/Sai, Ghép cặp;
  mở khóa tuần tự, điểm/sao và lịch sử do server xác nhận.
- **Lớp học:** giáo viên tạo lớp, chia sẻ mã và bộ câu hỏi; học sinh gia nhập một
  lần, chọn bộ và tự chọn minigame để luyện tập.
- **Chơi tự chọn:** ba nhóm có ảnh đại diện: Classic (Trắc nghiệm, Đúng/Sai,
  Ghép cặp), Knowledge Defense và Monster Brawl. Hai trò hành động có thể xáo
  và lặp câu khi bộ có ít câu trắc nghiệm.
- **Knowledge Defense:** ba map, ba độ khó, sáu cú phòng thủ, nâng cấp, bán,
  ưu tiên mục tiêu và hiệu ứng đạn.
- **CMS giáo viên:** My Sets để soạn/chỉnh sửa/chia sẻ bộ, History để xem kết quả
  và câu cần ôn, Settings để quản lý tài khoản; có quản lý lớp.
- **CMS Admin:** tài khoản/quyền/trạng thái, giáo trình, nội dung và dashboard;
  editor giáo trình dùng chung cách soạn đơn giản với giáo viên.
- **Tài khoản và UI:** học sinh/giáo viên tự đăng ký, đăng nhập đúng khu vai trò,
  đổi mật khẩu, email khôi phục tùy chọn; cú đồng hành và màn động viên khi học.

Luyện tập lưu **riêng** với điểm, sao và mở khóa giáo trình. Thắng/thua arcade
là thông tin client chưa xác minh, không dùng làm điểm học tập. Trạng thái trận
arcade chưa phục hồi sau reload. Multiplayer chưa có.

## Công nghệ sử dụng

| Thành phần | Công nghệ | Trách nhiệm |
| --- | --- | --- |
| Game client | Unity **6000.3.12f1**, C#, uGUI, TextMeshPro | Windows x64/WebGL, gameplay, UI và UnityWebRequest |
| Web CMS | React 19, TypeScript, esbuild | Nội dung, lớp, báo cáo và quản trị; build ra `CMS/dist` |
| Backend | Node.js **>=22**, Express 5, TypeScript, tsx, Zod | REST `/api/v1`, validation, phân quyền và chấm điểm |
| Database | PostgreSQL **17**, Prisma **6.19.3**, pg | Nội dung/revision, tài khoản, kết quả, tiến độ và migration |
| Xác thực | express-session, connect-pg-simple, bcryptjs | Cookie server session, PostgreSQL session store, mật khẩu băm và CSRF |
| Email tùy chọn | Nodemailer và SMTP | Xác minh email và liên kết đặt lại mật khẩu |
| Triển khai dự kiến | Linux, systemd, Caddy HTTPS | Cùng public origin, API/DB chỉ nghe nội bộ |

Phiên bản chi tiết ở lockfile của Backend/CMS, `Packages/packages-lock.json` và
`ProjectSettings/ProjectVersion.txt`. Dùng **npm ci**, giữ lockfile. Backend
`npm run build` là **typecheck**, không tạo bundle JS; API chạy TypeScript bằng
tsx. CMS dùng **esbuild**, không phải Vite.

## 1. Chuẩn bị máy

Hướng dẫn phát triển dưới đây dùng **Windows và PowerShell**.

1. Cài Node.js **>=22** cùng npm. Môi trường kiểm chứng hiện tại dùng Node
   24.15.0; không bắt buộc đúng Node 22 nếu bản khác đáp ứng yêu cầu. Mở lại
   PowerShell sau khi cài rồi kiểm tra:

   ```powershell
   node --version
   npm.cmd --version
   ```

2. Cài Git nếu clone; tải ZIP source thì không bắt buộc Git.
3. Để **build/chỉnh sửa game**, cài Unity Hub và **6000.3.12f1**, kèm WebGL Build
   Support và Windows Build Support (IL2CPP) cho target sử dụng. IL2CPP Windows
   cần bộ công cụ C++ và Windows SDK tương ứng theo yêu cầu Unity.
4. Chạy bản build có sẵn không cần Unity Editor. WebGL cần trình duyệt hỗ trợ.
   Dành đủ RAM/dung lượng tạm cho build; chuyển output sang D không chuyển toàn
   bộ cache `Library` và `Temp` khỏi ổ chứa source.

PostgreSQL dev được dependency `embedded-postgres` khởi chạy cục bộ; không cần
cài database service riêng cho luồng mặc định. Cài dependency lần đầu cần
Internet. Không chạy hai database cùng cổng 55432.

## 2. Lấy source và cài dependency

```powershell
git clone https://github.com/lqmanh1612/GameGiaoDuc.git
Set-Location .\GameGiaoDuc

# Phải đứng tại thư mục chứa Assets, Backend, CMS, ProjectSettings.
Test-Path .\Backend\package.json
Test-Path .\CMS\package.json
$projectRoot = (Get-Location).Path

Set-Location "$projectRoot\Backend"
npm.cmd ci
npm.cmd run dev:setup
npm.cmd run generate

Set-Location "$projectRoot\CMS"
npm.cmd ci
npm.cmd run build
```

Nếu tải ZIP GitHub, giải nén rồi vào thư mục có `Backend` và `CMS` (thường tên
`GameGiaoDuc-main`), bỏ hai dòng clone/chuyển thư mục đầu. `Test-Path` phải trả
`True`. Không chạy npm ở thư mục cha hoặc `Assets`. Lỗi không nhận `npm.cmd`
nghĩa là Node/npm chưa cài đúng hoặc PowerShell chưa nhận PATH mới.

`dev:setup` tạo `Backend/.runtime/config.json` riêng cho máy, gồm database URL,
session secret và mật khẩu demo ngẫu nhiên; không ghi đè file đã tồn tại.
Không commit hoặc gửi file này cho thành viên khác.

## 3. Chạy backend và CMS từ source

Cách này dùng được **khi chưa có build Unity**, phù hợp thử tài khoản, soạn câu
và API. Mỗi terminal chạy từ thư mục `Backend` của source.

**Terminal 1 — PostgreSQL**

```powershell
Set-Location '<thu-muc-source>\Backend'
npm.cmd run dev:database
```

Giữ terminal mở, chờ database sẵn sàng ở `127.0.0.1:55432`. Nếu database đã chạy
qua `start-local.ps1`, không mở thêm một bản.

**Terminal 2 — migration, dữ liệu mẫu và API**

```powershell
Set-Location '<thu-muc-source>\Backend'
npm.cmd run migrate
npm.cmd run seed
npm.cmd run start
```

Giữ terminal API mở. Từ PowerShell khác, kiểm tra:

```powershell
Invoke-RestMethod http://localhost:3100/api/v1/health
```

Mở [CMS và trang vào](http://localhost:3100/cms/#home). Chưa có player Unity thì
`/game/` và hai arcade chưa chạy; CMS/API vẫn dùng được. Nhấn `Ctrl+C` ở đúng
terminal để dừng API/database do mình vừa chạy.

## 4. Chạy đầy đủ hệ thống với các bản build

Git **không chứa** `Builds`, database thật, `node_modules` hoặc cache Unity.
Cần build theo mục 7 hoặc nhận gói players riêng. Nếu nhận source ZIP và players
ZIP, giải nén cả hai vào cùng đích để có cấu trúc:

```text
GameGiaoDuc/
  Assets/
  Backend/
  CMS/
  Builds/
    ReleaseWebGL/index.html
    ReleaseWindows/GameGiaoDuc.exe
```

Sau khi cài dependency và build CMS ở mục 2, có thể dùng script thay hai
terminal mục 3:

```powershell
Set-Location '<thu-muc-source>\Backend'
powershell -ExecutionPolicy Bypass -File .\scripts\start-local.ps1
```

Script kiểm tra player, tạo cấu hình nếu thiếu, khởi chạy/dùng lại database và
API, chạy migration và seed. Nó **yêu cầu có `ReleaseWebGL/index.html`**; thử
CMS-only thì dùng mục 3. Log/PID nằm trong `Backend/.runtime`; chỉ dừng đúng
tiến trình của dự án, không kill toàn bộ Node/PostgreSQL trên máy.

| Địa chỉ hoặc file | Công dụng |
| --- | --- |
| [Trang vào](http://localhost:3100/game/?student=entry) | Trang vào trong Unity, liên kết CMS cho giáo viên/Admin |
| [Unity WebGL](http://localhost:3100/game/) | Toàn bộ ứng dụng học sinh |
| [Lớp của tôi](http://localhost:3100/game/?student=classes) | Bộ của lớp và minigame trong cùng Unity |
| [CMS giáo viên](http://localhost:3100/cms/#login/teacher) | My Sets, lớp, History, Settings |
| [CMS Admin](http://localhost:3100/cms/#login/admin) | Quản trị tài khoản, nội dung và báo cáo |
| `Builds/ReleaseWindows/GameGiaoDuc.exe` | Game Windows sau build/giải nén gói players |
| `http://localhost:3100/api/v1` | REST API, không phải giao diện người dùng |

Không double-click WebGL `index.html`: phải phục vụ qua HTTP. WebGL dùng API
cùng origin. Windows/Editor mặc định dùng `http://localhost:3100/api/v1`, đổi ở
**Cấu hình kết nối** nếu cần. `localhost` luôn chỉ máy đang chạy client.

`GAME_WEB_ROOT` mặc định `../Builds/ReleaseWebGL`, tính từ `Backend`. Nếu trước
đó đặt override QA, bỏ trước khi khởi chạy lại API bàn giao:

```powershell
Remove-Item Env:GAME_WEB_ROOT -ErrorAction SilentlyContinue
```

API đang chạy giữ cấu hình cũ; dừng đúng API đó rồi chạy lại khi đổi biến môi
trường/nguồn WebGL. Script phát hiện cổng 3100 đang phục vụ `index.html` khác.

## 5. Tài khoản và thử chức năng

- **Học sinh/Giáo viên:** tự đăng ký ở đúng khu trên trang vào. Giáo viên dùng CMS
  ngay; Admin không có đăng ký công khai. Sai vai trò phải báo lỗi tại form.
- **Demo học sinh:** seed tạo username `demo`; mật khẩu riêng ở `DEMO_*` trong
  `Backend/.runtime/config.json`, không có mật khẩu chung trong README.
- **Admin cục bộ:** khi DB và migration sẵn sàng, chạy tường minh từ `Backend`:

  ```powershell
  node --import tsx scripts/seed-admin.ts
  ```

  Xem `ADMIN_USERNAME` và `ADMIN_PASSWORD` trong config riêng. Script không ghi
  đè/nâng quyền tài khoản sẵn có và không dùng trên production.
  `seed-teacher.ts` là tùy chọn cấp giáo viên demo, không bắt buộc.

**Thử nội dung động:**

1. Giáo viên: My Sets → Tạo bộ → thêm câu → Lưu câu → Chia sẻ cho lớp.
2. Học sinh: nhập mã lớp một lần → chọn bộ → chọn trò → chơi → kết quả → ôn câu
   sai/chơi lại/trở về đúng bộ.
3. Giáo viên: History → Chơi tự chọn để xem kết quả trong phạm vi lớp/bộ của mình.
4. Admin: Giáo trình → chương → Thêm bài → soạn bằng editor chung → Xem trước
   và xuất bản → Xuất bản bài. Học sinh tải lại lộ trình để nhận nội dung mới.

Nháp chưa publish không hiện cho học sinh. Revision mới không sửa lượt đang
chơi/lịch sử cũ. **Xóa bộ** là archive, chặn lượt mới và giữ revision/kết quả.
Cùng tài khoản, cùng server thì Windows/WebGL đọc cùng dữ liệu đã lưu.
Windows/Editor và trình duyệt giữ cookie riêng nên đăng nhập một lần trên từng
nền tảng. Luồng học sinh trong Windows không mở trình duyệt để chơi/lịch sử/
tài khoản; chỉ nút dành cho giáo viên/Admin mở CMS. Không truyền token qua URL.
Email khôi phục vẫn cần SMTP thật; trong Unity có thể dán liên kết từ thư vào
màn xác minh/đặt lại. Kết quả đã lưu đồng bộ; trạng thái chiến đấu arcade chưa lưu.

## 6. Mở và chỉnh sửa trong Unity

Unity Hub → Add project từ thư mục source → mở bằng **6000.3.12f1** → chờ import
và compile → mở `Assets/_Game/Scenes/LearningPath.unity`. Chạy backend trước Play.
Trong Hierarchy của scene chính, chỉnh các root `Student Knowledge Defense`,
`Student Monster Brawl` và các màn `student-*` dưới Canvas/Body. Prefab các màn
mới ở `Assets/_Game/Prefabs/UI/Student`; giao diện bài học/cú vẫn ở UI/Screens.
Hai scene `KnowledgeDefensePrototype.unity`/`MonsterBrawlPrototype.unity` giữ
để thử độc lập với nội dung mẫu; sửa chúng không tự cập nhật bản game chính.

UI author trong scene/prefab, chỉnh ở Hierarchy/Inspector trước Play; không lưu
layout đang chỉnh trong Play. Xem [sửa prefab](docs/ui-prefab-editing.md),
[Hierarchy](docs/unity-hierarchy-authoring.md), [Defense](docs/knowledge-defense-v2.md).
Giữ `.meta`, GUID và binding khi thay asset.

MCP phát triển embedded trong `Packages/com.coplaydev.unity-mcp` cùng license;
giữ khi chia sẻ source. Người chơi chạy build không cần MCP. Backend/CMS/game
không cần checkout framework CCGS để chạy.

## 7. Build từ source

### CMS và backend

```powershell
Set-Location '<thu-muc-source>\CMS'
npm.cmd exec tsc -- --noEmit
npm.cmd run build

Set-Location '..\Backend'
npm.cmd run generate
npm.cmd run build
```

Express phục vụ `CMS/dist`; sửa UI web cần build CMS rồi tải lại trang. Backend
typecheck không tạo `Backend/dist`; chạy bằng `npm.cmd run start`. Sửa nội dung
database hoặc CMS không yêu cầu build lại Unity.

### Unity Windows và WebGL

Lưu scene và **đóng Unity Editor của dự án** trước khi batch để tránh khóa.
Sửa hai đường dẫn cho máy của bạn; project phải có `Assets`/`ProjectSettings`.

```powershell
$projectRoot = 'C:\duong-dan\GameGiaoDuc'
$unityEditor = 'C:\Program Files\Unity\Hub\Editor\6000.3.12f1\Editor\Unity.exe'
New-Item -ItemType Directory -Path "$projectRoot\Logs" -Force | Out-Null

# Giảm song song cho máy ít RAM; build có thể lâu hơn.
$env:DOTNET_PROCESSOR_COUNT = '1'
$env:EMCC_CORES = '1'

function Invoke-ProjectUnityBuild([string]$BuildMethod, [string]$LogName) {
  $buildLog = Join-Path $projectRoot "Logs\$LogName"
  $buildArguments = @(
    '-batchmode', '-nographics', '-quit',
    '-projectPath', ('"' + $projectRoot + '"'),
    '-buildTarget', 'WebGL', '-job-worker-count', '1',
    '-executeMethod', $BuildMethod, '-logFile', ('"' + $buildLog + '"')
  )
  $buildProcess = Start-Process -FilePath $unityEditor -WindowStyle Hidden `
    -ArgumentList $buildArguments -Wait -PassThru
  if ($buildProcess.ExitCode -ne 0) { throw "Build lỗi. Xem $buildLog" }
}

# Chờ từng build hoàn tất, không mở hai Editor cùng project.
Invoke-ProjectUnityBuild 'ProductionBuild.Batch' 'production-build.log'
```

Output là hai thư mục `Builds/ReleaseWindows` và `Builds/ReleaseWebGL`. Cả hai
dùng cùng scene `Assets/_Game/Scenes/LearningPath.unity`, bao gồm các arcade.
Các entrypoint dùng `BuildOptions.None`,
không phải Development Build có QA hooks. Lệnh thay output release đã có;
giữ bản cũ riêng nếu cần rollback. Không chạy authoring lại prefab chỉ để build.

Máy phát triển gốc có `Builds` junction sang `D:\GameTTS\GameGiaoDuc\Builds`;
**máy khác dùng Builds bình thường**, không phải tạo liên kết ổ D như máy gốc.
Xem [lưu build](docs/build-storage.md).

### Đóng gói trên máy phát triển gốc

```powershell
Set-Location '<thu-muc-source>'
powershell -File scripts/package-source.ps1

# Sau khi build và kiểm chứng ReleaseWindows mới, chọn nguồn tường minh.
powershell -File scripts/package-players.ps1 -WindowsBuild ReleaseWindows -ValidateOnly
powershell -File scripts/package-players.ps1 -WindowsBuild ReleaseWindows
```

ZIP và manifest SHA256 ở `production/releases`, không commit Git.
`package-players.ps1` hiện kiểm tra junction ổ D của **máy gốc**, chưa portable
cho mọi máy. Mặc định ghim `UnifiedStudent20261126/Windows`, không chọn theo ngày sửa
thư mục. Vừa build bằng lệnh trên thì truyền `-WindowsBuild ReleaseWindows`.

## 8. Kiểm thử

Typecheck bằng mục 7. Khi PostgreSQL dev đang chạy, kiểm thử backend trên
**database QA dùng một lần**, không database có dữ liệu người dùng:

```powershell
Set-Location '<thu-muc-source>\Backend'
node --import tsx scripts/verify-completion.mjs
```

Helper tạo/dọn DB riêng; cần cổng 3101 trống và quyền tạo database của môi trường
dev. Không chạy trên production. Browser QA còn cần Playwright/Chromium cấu hình
riêng và các player tương ứng, không tự có qua `npm ci` của backend.

Báo cáo ở `production/qa/evidence` gồm ba mode, đồng bộ Windows/WebGL, phục hồi
mạng, UI cú/mốc động viên, My Sets và Defense. Kết quả chỉ áp dụng phiên bản và
phạm vi từng báo cáo. Xem [checklist máy khác](docs/verify-on-another-machine.md).

## 9. Dữ liệu và lỗi thường gặp

| Vấn đề | Cách kiểm tra |
| --- | --- |
| Không có Backend | Sai cấp thư mục hoặc nhận thiếu source; kiểm tra `Backend/package.json` |
| Không nhận npm.cmd | Cài Node/npm, mở lại PowerShell và kiểm tra PATH |
| Editor/Windows không kết nối | API đang chạy, health thành công, endpoint đúng; localhost chỉ máy hiện tại |
| Port 3100/55432 đã dùng | Kiểm tra đúng dịch vụ, không mở thêm API/DB hoặc kill toàn bộ Node |
| Thiếu ReleaseWebGL/index.html | Nhận players hoặc build mục 7; CMS-only dùng mục 3 |
| CMS chưa cập nhật UI | Build CMS, tải lại trang; server phục vụ dist, không TSX trực tiếp |
| Game chưa có câu mới | Lưu/publish/chia sẻ đúng bộ; curriculum cần xuất bản bài; mở lượt mới |
| Máy khác thiếu bộ đã soạn | Source/seed không mang dữ liệu CMS máy gốc; cần backup/restore riêng |
| Không nhận email reset | Cần email đã xác minh và SMTP thật; SMTP thật hiện chưa cấu hình |

- Schema/migration ở `Backend/prisma`; DB local ở `Backend/.runtime/postgres`.
  Không xóa `.runtime` để sửa kết nối khi còn dữ liệu cần giữ.
- `Backend/.env.example` mô tả biến môi trường; app **không tự load .env**.
  Dev đọc config riêng; server triển khai dùng biến môi trường.
- Thay schema cần migration/backup; không thay migration đã áp dụng bằng
  `prisma db push`, không restore backup cũ đè kết quả mới.
- Không đưa private config, database dump, token hay log thô lên Git hoặc gói
  khách hàng. Log Unity có thể chứa thông tin xác thực của công cụ.

## 10. Triển khai Internet và giới hạn

[Hướng dẫn HTTPS](deployment/https/README.md) có mẫu Linux/systemd/Caddy,
bootstrap Admin đầu tiên, SMTP và backup theo ADR-0016. **Chưa xác nhận triển
khai máy chủ/tên miền thật**. Không mở cổng DB hoặc dùng cấu hình local cho Internet.

SMTP thật đang tạm hoãn; hộp thư QA không chứng minh gửi thư thật. Dựng source trên
máy vật lý khác và cân bằng với nhóm học sinh vẫn cần xác nhận. MVP đã từng được
chấp nhận phạm vi cục bộ có ngoại lệ này; không suy ra mọi cập nhật sau đó đã
được nghiệm thu khách hàng.

## Cấu trúc và tài liệu

| Thư mục | Nội dung |
| --- | --- |
| `Assets/_Game` | Unity scripts, scenes, prefabs, UI/art; giữ .meta |
| `Packages`, `ProjectSettings` | Dependency và thiết lập Unity |
| `Backend` | REST API, DB, migration, seed và tests |
| `CMS` | Source React/TypeScript và build web |
| `docs/architecture` | Kiến trúc, ERD, OpenAPI, ADR 0001–0020 |
| `design` | Đặc tả, hình tham chiếu và thiết kế |
| `deployment/https` | Mẫu và hướng dẫn triển khai |
| `production/epics`, `production/qa/evidence` | Story và báo cáo kiểm thử |

- [Kiến trúc](docs/architecture/architecture.md)
- [Schema và ERD](docs/architecture/learning-path-data.md)
- [OpenAPI](docs/architecture/openapi-learning-path.yaml)
- [ADR](docs/architecture/adr-index.md)
- [CMS](CMS/README.md)
- [Lịch sử luyện tập](docs/practice-history.md)
- [Khôi phục tài khoản](docs/account-recovery.md)
- [Thiết kế sản phẩm](production/reports/product-design-20261126/Thiết%20kế%20sản%20phẩm.docx)

GDD gốc v2.0 và framework CCGS được giữ ngoài repository ứng dụng. Các quyết
định cookie session, scoring, revision và phân quyền nằm trong ADR; không tự
đổi khi dựng trên máy mới.
