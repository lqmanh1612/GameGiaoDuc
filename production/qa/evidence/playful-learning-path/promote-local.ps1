$ErrorActionPreference='Stop'
$projectRoot='C:\GameTTS\GameGiaoDuc'
$buildRoot='D:\GameTTS\GameGiaoDuc\Builds'
$link=Get-Item -LiteralPath (Join-Path $projectRoot 'Builds')
if($link.LinkType -ne 'Junction' -or $link.Target -ne $buildRoot){throw 'Unexpected build storage link.'}
$result=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'player/transition-result.json') -Raw | ConvertFrom-Json
if(-not $result.passed -or $result.origin -ne 'http://localhost:3101'){throw 'Staging player QA must pass first.'}
$stage=Join-Path $buildRoot 'PlayfulLearningPath20261123\WebGL'
$live=Join-Path $buildRoot 'ReleaseWebGL'
$incoming=Join-Path $buildRoot 'ReleaseWebGL-playful-incoming'
$backup=Join-Path $buildRoot 'BeforePlayfulLearningPath20261123'
foreach($target in @($stage,$live,$incoming,$backup)){
    $full=[IO.Path]::GetFullPath($target)
    if(-not $full.StartsWith($buildRoot+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Path outside build storage.'}
    if((Test-Path -LiteralPath $full) -and ((Get-Item -LiteralPath $full).Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Unexpected nested junction.'}
}
if((Test-Path -LiteralPath $incoming) -or (Test-Path -LiteralPath $backup)){throw 'Inspect existing incoming/backup; do not overwrite.'}
if(-not(Test-Path -LiteralPath (Join-Path $stage 'index.html'))){throw 'Staged WebGL output missing.'}
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'player/transition-result.json') -Destination (Join-Path $PSScriptRoot 'player/staging-result.json')
Copy-Item -LiteralPath $stage -Destination $incoming -Recurse
Move-Item -LiteralPath $live -Destination $backup
try{Move-Item -LiteralPath $incoming -Destination $live}
catch{Move-Item -LiteralPath $backup -Destination $live;throw}
Write-Output 'PROMOTED playful LearningPath UI; former core WebGL retained intact; API/CMS/arcade unchanged.'
