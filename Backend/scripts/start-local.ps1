$ErrorActionPreference = 'Stop'
$backendDirectory = Split-Path $PSScriptRoot -Parent
$nodeExecutable = (Get-Command node -ErrorAction Stop).Source
if (-not (Test-Path (Join-Path $backendDirectory 'node_modules/tsx'))) {
    throw 'Run npm ci in Backend first.'
}
Set-Location -LiteralPath $backendDirectory
& $nodeExecutable --import tsx scripts/dev-setup.ts
if ($LASTEXITCODE -ne 0) { throw 'Development configuration failed.' }
$webRoot = & $nodeExecutable --import tsx --input-type=module -e "import {config} from './src/config.ts'; console.log(config.webRoot);"
if ($LASTEXITCODE -ne 0) { throw 'Cannot resolve GAME_WEB_ROOT.' }
$webIndex = Join-Path $webRoot 'index.html'
if (-not (Test-Path -LiteralPath $webIndex -PathType Leaf)) {
    throw "Missing WebGL player: $webIndex. Extract the players archive beside Backend/CMS, or build ProductionBuild.Batch in Unity. GAME_WEB_ROOT overrides must point to an existing player."
}

function Test-LocalPort([int] $Port) {
    $client = [Net.Sockets.TcpClient]::new()
    try {
        $pending = $client.ConnectAsync('127.0.0.1', $Port)
        return ($pending.Wait(500) -and $client.Connected)
    } catch { return $false } finally { $client.Dispose() }
}
function Start-LocalService([string] $Script, [string] $Name, [int] $Port) {
    if (Test-LocalPort $Port) { Write-Output "$Name already listening on $Port"; return }
    $process = Start-Process -FilePath $nodeExecutable -ArgumentList @('--import', 'tsx', $Script) `
        -WorkingDirectory $backendDirectory -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput (Join-Path $backendDirectory ".runtime/$Name.stdout.log") `
        -RedirectStandardError (Join-Path $backendDirectory ".runtime/$Name.stderr.log")
    $process.Id | Set-Content (Join-Path $backendDirectory ".runtime/$Name.pid")
    for ($attempt = 0; $attempt -lt 40; $attempt++) {
        if (Test-LocalPort $Port) { Write-Output "$Name ready on $Port (PID $($process.Id))"; return }
        if ($process.HasExited) { throw "$Name exited. Check Backend/.runtime/$Name.stderr.log" }
        Start-Sleep -Milliseconds 500
    }
    throw "$Name did not start in time. Inspect its .runtime logs."
}
Start-LocalService 'scripts/dev-database.ts' 'database' 55432
& $nodeExecutable --import tsx scripts/migrate-local.ts
if ($LASTEXITCODE -ne 0) { throw 'Database migration failed.' }
& $nodeExecutable --import tsx prisma/seed-learning-path.ts
if ($LASTEXITCODE -ne 0) { throw 'Database seed failed.' }
Start-LocalService 'src/server.ts' 'api' 3100
$response = Invoke-WebRequest -Uri 'http://localhost:3100/api/v1/auth/csrf' -UseBasicParsing -TimeoutSec 10
if ($response.StatusCode -ne 200) { throw 'API health check failed.' }
$gameResponse = Invoke-WebRequest -Uri 'http://localhost:3100/game/' -UseBasicParsing -TimeoutSec 10
if ($gameResponse.StatusCode -ne 200) { throw 'WebGL player is not available at /game/.' }
$gameResponse.RawContentStream.Position = 0
$servedHash = (Get-FileHash -InputStream $gameResponse.RawContentStream -Algorithm SHA256).Hash
if ($servedHash -ne (Get-FileHash -LiteralPath $webIndex -Algorithm SHA256).Hash) {
    throw 'The API on port 3100 serves a different WebGL player. Stop that API process and rerun this script with the intended GAME_WEB_ROOT.'
}
Write-Output "WebGL ready: http://localhost:3100/game/ (source: $webRoot)."
Write-Output 'Windows handoff: Builds/ReleaseWindows/GameGiaoDuc.exe; credentials are in Backend/.runtime/config.json.'
