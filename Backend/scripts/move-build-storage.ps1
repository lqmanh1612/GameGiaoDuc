$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$gameRoot = [IO.Path]::GetFullPath('C:\GameTTS\GameGiaoDuc')
$source = Join-Path $gameRoot 'Builds'
$destination = [IO.Path]::GetFullPath('D:\GameTTS\GameGiaoDuc\Builds')
$evidence = Join-Path $gameRoot 'production\qa\evidence\build-storage'
$backup = Join-Path $gameRoot ('.Builds-move-' + [DateTime]::UtcNow.ToString('yyyyMMddHHmmss'))

function Assert-OriginalDirectory([string]$Path) {
    $resolved = [IO.Path]::GetFullPath($Path)
    if (-not $resolved.StartsWith($gameRoot + '\', [StringComparison]::OrdinalIgnoreCase)) {
        throw 'Source/cleanup path is outside the game workspace.'
    }
    $item = Get-Item -LiteralPath $resolved -Force
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Refusing to remove/move a linked directory.' }
    if (@(Get-ChildItem -LiteralPath $resolved -Recurse -Force -Attributes ReparsePoint).Count) {
        throw 'Source contains reparse points; inspect before proceeding.'
    }
}

function Read-Manifest([string]$Directory) {
    @(Get-ChildItem -LiteralPath $Directory -Recurse -File -Force | ForEach-Object {
        [pscustomobject]@{
            Path = $_.FullName.Substring($Directory.Length + 1)
            Bytes = $_.Length
            SHA256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash
        }
    } | Sort-Object Path)
}

function Assert-Manifest([string]$Directory, [object[]]$Expected) {
    $actual = @(Read-Manifest $Directory)
    if ($actual.Count -ne $Expected.Count) { throw "File count changed in $Directory" }
    for ($index = 0; $index -lt $Expected.Count; $index++) {
        if ($actual[$index].Path -cne $Expected[$index].Path -or
            $actual[$index].Bytes -ne $Expected[$index].Bytes -or
            $actual[$index].SHA256 -cne $Expected[$index].SHA256) {
            throw "File verification failed: $($Expected[$index].Path)"
        }
    }
}

if ($destination -ne 'D:\GameTTS\GameGiaoDuc\Builds') { throw 'Unexpected destination.' }
if (Test-Path -LiteralPath $destination) { throw 'Destination exists; refusing overwrite.' }
Assert-OriginalDirectory $source
$running = @(Get-Process -Name GameGiaoDuc -ErrorAction SilentlyContinue | Where-Object {
    $_.Path -and $_.Path.StartsWith($source + '\', [StringComparison]::OrdinalIgnoreCase)
})
if ($running.Count) { throw 'A game from Builds is running; close it before moving.' }
$freeBefore = (Get-PSDrive C).Free
$manifest = @(Read-Manifest $source)
$bytes = ($manifest | Measure-Object -Property Bytes -Sum).Sum
if ((Get-PSDrive D).Free -lt $bytes + 512MB) { throw 'Insufficient destination space.' }
New-Item -ItemType Directory -Path (Split-Path $destination -Parent) -Force | Out-Null
Write-Output "Copying $($manifest.Count) files to D:; C: remains intact until verification."
Copy-Item -LiteralPath $source -Destination $destination -Recurse -Force
Assert-Manifest $destination $manifest
# Detect an intervening build/write before cutting over.
Assert-Manifest $source $manifest
Write-Output 'Both source and destination match the original SHA256 manifest.'

Assert-OriginalDirectory $source
if (Test-Path -LiteralPath $backup) { throw 'Temporary original directory already exists.' }
Move-Item -LiteralPath $source -Destination $backup
try {
    New-Item -ItemType Junction -Path $source -Target $destination | Out-Null
    $link = Get-Item -LiteralPath $source -Force
    if ($link.LinkType -ne 'Junction' -or [IO.Path]::GetFullPath([string]$link.Target) -ne $destination) {
        throw 'Junction verification failed.'
    }
    Assert-Manifest $source $manifest
} catch {
    # Preserve the original directory if the compatibility link cannot be made.
    if (-not (Test-Path -LiteralPath $source)) { Move-Item -LiteralPath $backup -Destination $source }
    throw
}

New-Item -ItemType Directory -Path $evidence -Force | Out-Null
$manifest | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath (Join-Path $evidence 'file-sha256.json') -Encoding utf8
# Delete only the verified original directory on C:, never Builds (now a junction).
Assert-OriginalDirectory $backup
if (-not ([IO.Path]::GetFileName($backup).StartsWith('.Builds-move-'))) { throw 'Unexpected cleanup directory.' }
Remove-Item -LiteralPath $backup -Recurse -Force
[pscustomobject]@{
    CompletedAt = [DateTime]::UtcNow.ToString('o')
    SourcePath = $source
    PhysicalDestination = $destination
    LinkType = 'Junction'
    VerifiedFiles = $manifest.Count
    Bytes = $bytes
    SHA256VerifiedBeforeCutover = $true
    SHA256VerifiedThroughJunction = $true
    OriginalRemovedAfterVerification = $true
    CFreeBeforeBytes = $freeBefore
    CFreeAfterBytes = (Get-PSDrive C).Free
} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $evidence 'migration.json') -Encoding utf8
Write-Output 'BUILD_STORAGE_MOVE_PASS: all builds on D:, original paths preserved by junction.'
