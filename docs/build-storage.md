# Build storage on drive D

User authorized relocation2026-11-01. Physical build directory:
`D:\GameTTS\GameGiaoDuc\Builds`. Project-local `C:\GameTTS\GameGiaoDuc\Builds`
is a Windows directory junction to that location. All9existing build directories,
including older Windows/WebGL verification builds, were retained.

Copied1959files/1,604,079,352bytes; every SHA256 was verified against the original
manifest at destination and through the junction. Only after verification was
the renamed original directory on C removed. No existing D content was overwritten.
Evidence: production/qa/evidence/build-storage/{migration,verification,file-sha256}.json.

Backend config and Unity menu/build scripts retain project-relative Builds paths;
filesystem access now reaches D. No backend restart, authentication, database,
scoring, source, Unity version or menu change was needed. Verified write-through
to D with a removed temporary probe, loader HTTP200 with matching SHA256, WASM
HEAD200 and Windows executable accessibility through the old path. This verifies
storage, not a newly generated/played game build. C free space increased from
about2.67GiB to4.16GiB; D had66.67GiB remaining at verification.

Use existing build menus/outputs under Builds for future builds. Selecting another
output folder bypasses this arrangement. Inspect the junction target before cleanup;
do not delete/replace Builds assuming it is an ordinary C folder. Keep D available.

Library/Bee,Library/Artifacts,PackageCache,Temp and system paging remain on C.
Unity compilation can still consume C space. Cache relocation is separate work
requiring a safely closed Editor. Source, database/private runtime, documents,
GDD and external CCGS framework were not moved.

The junction is local configuration; Builds is gitignored. Teammates can keep
a regular Builds directory without D because application paths remain relative.
