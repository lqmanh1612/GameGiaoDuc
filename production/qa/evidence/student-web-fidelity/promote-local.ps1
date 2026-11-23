$ErrorActionPreference='Stop'
$projectRoot='C:\GameTTS\GameGiaoDuc'
$buildRoot='D:\GameTTS\GameGiaoDuc\Builds'
$link=Get-Item -LiteralPath (Join-Path $projectRoot 'Builds')
if($link.LinkType -ne 'Junction' -or $link.Target -ne $buildRoot){throw 'Unexpected build storage link.'}
$qa=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'player/result.json') -Raw | ConvertFrom-Json
if(-not $qa.passed){throw 'Production player QA must pass before promotion.'}
$stage=Join-Path $buildRoot 'StudentWebFidelity20261123/WebGL'
$live=Join-Path $buildRoot 'ReleaseWebGL'
$incoming=Join-Path $buildRoot 'ReleaseWebGL-fidelity-incoming'
$backup=Join-Path $buildRoot 'BeforeStudentWebFidelity20261123'
foreach($target in @($stage,$live,$incoming,$backup)){
    $full=[IO.Path]::GetFullPath($target)
    if(-not $full.StartsWith($buildRoot+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Target outside approved build storage.'}
    if((Test-Path -LiteralPath $full) -and ((Get-Item -LiteralPath $full).Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Nested reparse point.'}
}
if((Test-Path -LiteralPath $incoming) -or (Test-Path -LiteralPath $backup)){throw 'Inspect existing incoming/backup before rerunning.'}
if(-not(Test-Path -LiteralPath (Join-Path $stage 'index.html'))){throw 'Missing staged player.'}
Copy-Item -LiteralPath $stage -Destination $incoming -Recurse
# Same-volume directory swaps preserve the old player and avoid restarting the API.
Move-Item -LiteralPath $live -Destination $backup
try{Move-Item -LiteralPath $incoming -Destination $live}
catch{Move-Item -LiteralPath $backup -Destination $live;throw}
Write-Output 'PROMOTED LearningPath WebGL; previous player retained intact; API unchanged.'
