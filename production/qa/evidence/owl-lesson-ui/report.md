# UI cú đồng hành — 24/11/2026

Đã triển khai và kiểm thử màn câu hỏi, phản hồi và kết quả cho Learning Path:
Classic Quiz, Đúng/Sai và Ghép cặp. Câu hỏi có bong bóng, đáp án dạng thẻ;
phản hồi và kết quả có các thẻ số liệu từ API. Cú có ba tư thế: đặt câu hỏi,
vui mừng khi đúng, động viên khi sai. Chuyển động nhẹ gồm nhún, nghiêng và sao
ăn mừng; tùy chọn Hiệu ứng tắt chuyển động và hạt sao.

Mọi hình/nút/khung được author vào prefab và các root có sẵn trong scene,
chỉnh được trước Play trong Hierarchy. Matching giữ bố cục bảng, thêm cú nhỏ
trong header và dùng màn phản hồi/kết quả mới. Cú mới dùng built-in image_gen,
tham chiếu linh vật riêng; tư thế vui dùng StudentPathCompanion hiện có. Prompt
đầy đủ: [prompts](../../../../design/references/owl-lesson-expressions-prompts.json).
Không sử dụng sprite của ứng dụng tham khảo.

## Bản đang dùng

- WebGL: [chơi cục bộ](http://localhost:3100/game/), nguồn Builds/ReleaseWebGL.
- Windows: Builds/OwlLesson20261124/Windows/GameGiaoDuc.exe.
- Nguồn WebGL lưu riêng: Builds/OwlLesson20261124/WebGL.
- Bản WebGL trước giữ tại Builds/ReleaseWebGL-before-owl-20261124-114126.
- scripts/package-players.ps1 mặc định chọn Windows mới; ValidateOnly đạt206 tệp.
  Chưa tạo lại ZIP; các gói ZIP cũ vẫn là phiên bản cũ.

Hash được ghi sau kiểm thử trong [player-proof.json](player-proof.json).
[promotion.json](promotion.json) và [live-smoke.json](live-smoke.json) xác nhận
5 tệp core đang phục vụ qua3100 khớp bản thử, MIME Wasm đúng và browser1280×720
khởi động thành công tới đăng nhập. Các player cũ nguyên vẹn trước promotion:
[prior-build-integrity.json](prior-build-integrity.json).

## Kết quả kiểm thử

Editor:51 kiểm tra tương tác có sẵn và18 kiểm tra mới đạt. Bao gồm root được
tái sử dụng, các nút, Matching6 cặp/ghép lại/khóa nhập/partial timeout, ba sprite,
chuyển động qua nhiều frame, giảm hiệu ứng, progress theo DTO, nội dung câu hỏi
và lời giải dài cuộn được. Xem [checks.log](checks.log), [checks.txt](checks.txt).
Ảnh editor-* là fixture bố cục, không phải bằng chứng kết quả API.

Chơi thật trên hai bản production (BuildOptions.None), cùng tài khoản QA:

| Nền tảng | Chế độ | Điểm | Chính xác | Sao |
| --- | --- | ---: | ---: | ---: |
| WebGL | Classic |1614|90%|3|
| WebGL | Đúng/Sai |1617|90%|3|
| WebGL | Ghép cặp |2466|100%|3|
| Windows | Classic |1494|90%|3|
| Windows | Đúng/Sai |1495|90%|3|
| Windows | Ghép cặp |1501|86,7%|2|

6 lượt hoàn thành/50 submissions. Nội dung25 câu hỏi và3 level được xuất bản
qua CMS REST sau khi build, đọc bởi player qua API. WebGL chạy canvas thật
bằng Playwright; Windows được thao tác và quan sát qua Sky. Điểm của các lượt
Windows đối chiếu với ảnh UI và database; kỷ lục1614/1617/2466 cùng3 sao vẫn giữ.
Lịch sử Windows hiển thị kết quả của cả hai nền tảng. Xem
[webgl-result.json](webgl-result.json), [player-proof.json](player-proof.json).

Windows kiểm tra thực tế cả ba biểu cảm, sao/chuyển động và toggle hiệu ứng.
Matching timeout giữ1 cặp đúng/+100, speed bonus0; trường hợp3 cặp đúng tới
deadline cũng giữ điểm/bonus combo hiện có và speed0. Hai timeout được kiểm tra
từ feedback đã lưu. Nút Học bài2 mở đúng bài Đúng/Sai; Về lộ trình quay đúng
đường học; bài cuối Chơi lại bắt đầu bảng1/5, điểm0 và có thể rời qua xác nhận.
Có một lượt Matching bị ngắt lúc tạm dừng và một lượt replay đã abandon; chúng
không nằm trong6 completions và đã được xóa cùng database dùng thử.

## Ảnh chạy thật

- [Câu hỏi](webgl-question-CLASSIC_QUIZ.png), [đúng](webgl-correct-CLASSIC_QUIZ.png),
  [sai](webgl-incorrect-CLASSIC_QUIZ.png), [kết quả](webgl-result-CLASSIC_QUIZ.png).
- [Windows kết quả Classic](windows-result-CLASSIC_QUIZ.png),
  [Đúng/Sai](windows-result-TRUE_FALSE.png), [Ghép cặp](windows-result-MATCHING_PAIRS.png).
- [Timeout một phần](windows-timeout-MATCHING_PAIRS.png),
  [timeout đủ cặp](windows-perfect-timeout.png), [giảm hiệu ứng](windows-reduced-motion.png).
- [Chơi lại bài cuối](windows-last-level-replay.png),
  [về lộ trình](windows-return-path.png), [lịch sử](windows-shared-history.png),
  [lịch sử phần dưới](windows-shared-history-bottom.png).

## Build và bảo toàn dữ liệu

Windows thành công,0 lỗi,140933293bytes. WebGL lần đầu lỗi thiếu bộ nhớ ở
IL2CPP_CodeGen trên máy khoảng8GB RAM. Lượt batch riêng sau đó thành công,
0 lỗi,66700648bytes. Dùng -batchmode/-nographics/-job-worker-count1; biến môi
trường DOTNET_PROCESSOR_COUNT=1 và EMCC_CORES=1 chỉ áp dụng cho tiến trình build.
Tham khảo [Unity CLI](https://docs.unity.com/en-us/engine/6000.0/manual/unity-editor/command-line-arguments/editor),
[.NET processor count](https://learn.microsoft.com/dotnet/api/system.environment.processorcount).
EMCC_CORES được đối chiếu với tools/shared.py của Emscripten đi kèm Editor.

Source/bản cũ không bị xóa. Scene/prefab trước authoring được giữ trong backups/.
Unity tự xóa cache atlas của hai font dynamic khi build; đã lưu bản cache bị
xóa và khôi phục riêng cache font về baseline, không đổi font/style/GUID.
Editor có thể tự tạo lại cache dynamic khi import/preview.
Không sửa schema, API contracts, authentication, scoring hay progression.
Các thay đổi điều hướng chỉ chọn CTA replay khi không có bài kế tiếp khả dụng.

QA dùng database UUID riêng; cả hai database dùng thử đã được dọn, xác nhận tại
[initial-cleanup.json](initial-cleanup.json) và [cleanup.json](cleanup.json).
Service3100 và dữ liệu nội dung/tiến độ người dùng của ứng dụng được giữ lại.
Framework CCGS và GDD gốc không bị sửa. Không commit/push hay triển khai Internet.
Kiểm thử đợt này tập trung vào UI mới, không thay thế xác nhận trên máy vật lý khác.

Chỉnh tiếp theo [hướng dẫn Hierarchy](../../../../docs/unity-hierarchy-authoring.md).
Không chạy lại các menu authoring cũ chỉ để lưu chỉnh sửa Inspector; chúng chủ
động áp lại bố cục của từng phiên bản. Prefab có thể sửa và Save trực tiếp.
