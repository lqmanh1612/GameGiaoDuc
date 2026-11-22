$ErrorActionPreference = 'Stop'
# Explicit local promotion. Never seeds or migrates the real database.
$projectRoot = 'C:\GameTTS\GameGiaoDuc'
$buildRoot = 'D:\GameTTS\GameGiaoDuc\Builds'
$link = Get-Item -LiteralPath (Join-Path $projectRoot 'Builds')
if ($link.LinkType -ne 'Junction' -or $link.Target -ne $buildRoot) { throw 'Unexpected Builds junction.' }
$backup = Join-Path $buildRoot 'BeforeStudentUi20261123'
if (Test-Path -LiteralPath $backup) { throw 'Backup already exists; inspect before rerunning.' }
$mapping = @{
    ReleaseWebGL = 'WebGL'
    KnowledgeDefenseWebGL = 'KnowledgeDefense'
    MonsterBrawlWebGL = 'MonsterBrawl'
}
foreach ($name in $mapping.Keys) {
    foreach ($target in @((Join-Path $buildRoot $name), (Join-Path $buildRoot "StudentUi20261123/$($mapping[$name])"), (Join-Path $backup $name))) {
        $full = [IO.Path]::GetFullPath($target)
        if (-not $full.StartsWith($buildRoot + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Path outside build storage.' }
        if ((Test-Path -LiteralPath $full) -and ((Get-Item -LiteralPath $full).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Nested reparse point is not permitted.' }
    }
    if (-not (Test-Path -LiteralPath (Join-Path $buildRoot "StudentUi20261123/$($mapping[$name])/index.html"))) { throw 'Staged build missing.' }
}
$listener = @(Get-NetTCPConnection -LocalPort 3100 -State Listen)
if ($listener.Count -ne 1) { throw 'Expected exactly one local API listener.' }
$apiProcess = Get-Process -Id $listener[0].OwningProcess
$nodeExecutable = (Get-Command node).Source
if ($apiProcess.Path -ne $nodeExecutable) { throw 'Unexpected API executable.' }
New-Item -ItemType Directory -Path $backup | Out-Null
$moved = [Collections.Generic.List[string]]::new()
$installed = [Collections.Generic.List[string]]::new()
Stop-Process -Id $apiProcess.Id
try {
    foreach ($name in $mapping.Keys) {
        $live = Join-Path $buildRoot $name
        Move-Item -LiteralPath $live -Destination (Join-Path $backup $name)
        $moved.Add($name)
        Copy-Item -LiteralPath (Join-Path $buildRoot "StudentUi20261123/$($mapping[$name])") -Destination $live -Recurse
        $installed.Add($name)
    }
} catch {
    # Keep incomplete output for inspection; restore the old directories without deletion.
    foreach ($name in $moved) {
        $live = Join-Path $buildRoot $name
        if (Test-Path -LiteralPath $live) { Move-Item -LiteralPath $live -Destination (Join-Path $backup "$name-incomplete") }
        Move-Item -LiteralPath (Join-Path $backup $name) -Destination $live
    }
    throw
} finally {
    $env:GAME_WEB_ROOT = '../Builds/ReleaseWebGL'
    $api = Start-Process -FilePath $nodeExecutable -ArgumentList @('--import', 'tsx', 'src/server.ts') -WorkingDirectory (Join-Path $projectRoot 'Backend') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $projectRoot 'Backend/.runtime/api.student-ui.stdout.log') -RedirectStandardError (Join-Path $projectRoot 'Backend/.runtime/api.student-ui.stderr.log')
    $api.Id | Set-Content -LiteralPath (Join-Path $projectRoot 'Backend/.runtime/api.pid')
}
for ($attempt = 0; $attempt -lt 60; $attempt++) {
    try { $response = Invoke-WebRequest -Uri 'http://127.0.0.1:3100/api/v1/auth/csrf' -TimeoutSec 2; if ($response.StatusCode -eq 200) { break } } catch { Start-Sleep -Milliseconds 500 }
}
if (-not $response -or $response.StatusCode -ne 200) { throw 'API restart failed; inspect local logs.' }
$manifest = foreach ($name in $mapping.Keys) {
    $live = Join-Path $buildRoot $name
    $staged = Join-Path $buildRoot "StudentUi20261123/$($mapping[$name])"
    foreach ($file in Get-ChildItem -LiteralPath $staged -File -Recurse) {
        $relative = [IO.Path]::GetRelativePath($staged, $file.FullName)
        $expected = (Get-FileHash -LiteralPath $file.FullName).Hash
        $actual = (Get-FileHash -LiteralPath (Join-Path $live $relative)).Hash
        if ($expected -ne $actual) { throw "Build hash mismatch: $name/$relative" }
        [pscustomobject]@{ build = $name; file = $relative; sha256 = $actual }
    }
}
$manifest | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $PSScriptRoot 'promoted-build-hashes.json')
Write-Output 'PROMOTED three WebGL clients; old builds preserved; API ready.'
