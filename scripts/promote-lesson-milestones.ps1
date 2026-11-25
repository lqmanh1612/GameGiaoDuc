$ErrorActionPreference='Stop'
$milestoneRoot=[IO.Path]::GetFullPath((Split-Path $PSScriptRoot -Parent))
$buildRoot=Join-Path $milestoneRoot 'Builds'
$buildLink=Get-Item -LiteralPath $buildRoot
if($buildLink.LinkType -ne 'Junction' -or $buildLink.Target -ne 'D:\GameTTS\GameGiaoDuc\Builds'){throw 'Unexpected build-storage junction'}
$evidence=Join-Path $milestoneRoot 'production/qa/evidence/lesson-milestones'
$proof=Get-Content -LiteralPath (Join-Path $evidence 'player-proof.json') -Raw | ConvertFrom-Json
if(!$proof.passed){throw 'Tested player/database proof required'}
foreach($entry in $proof.buildHashes){
 if($entry.file -notlike 'Builds/LessonMilestones20261124/*'){throw 'Unexpected proof path'}
 $full=[IO.Path]::GetFullPath((Join-Path $milestoneRoot $entry.file))
 if(!$full.StartsWith($buildRoot+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Proof escapes Builds'}
 if((Get-FileHash -LiteralPath $full -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry.sha256){throw 'Player changed after QA'}
}
$stamp=Get-Date -Format 'yyyyMMdd-HHmmss'
$source=Join-Path $buildRoot 'LessonMilestones20261124/WebGL'
$live=Join-Path $buildRoot 'ReleaseWebGL'
$stage=Join-Path $buildRoot ('ReleaseWebGL-stage-milestones-'+$stamp)
$backup=Join-Path $buildRoot ('ReleaseWebGL-before-milestones-'+$stamp)
foreach($target in @($source,$live,$stage,$backup)){
 $logical=[IO.Path]::GetFullPath($target)
 if(!$logical.StartsWith($buildRoot+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Logical target escapes Builds'}
 $physical=[IO.Path]::GetFullPath((Join-Path $buildLink.Target $logical.Substring($buildRoot.Length+1)))
 if(!$physical.StartsWith('D:\GameTTS\GameGiaoDuc\Builds\',[StringComparison]::OrdinalIgnoreCase)){throw 'Physical target escapes authorized storage'}
 if((Test-Path -LiteralPath $target) -and (Get-Item -LiteralPath $target).LinkType){throw 'Nested links are not allowed'}
 Write-Output ('Verified target: '+$physical)
}
if((Test-Path -LiteralPath $stage) -or (Test-Path -LiteralPath $backup)){throw 'Preserve existing stage/archive'}
$oldHash=(Get-FileHash -LiteralPath (Join-Path $live 'index.html') -Algorithm SHA256).Hash.ToLowerInvariant()
Copy-Item -LiteralPath $source -Destination $stage -Recurse
$webHashes=@($proof.buildHashes | Where-Object {$_.file -like 'Builds/LessonMilestones20261124/WebGL/*'})
foreach($entry in $webHashes){
 $relative=$entry.file.Substring('Builds/LessonMilestones20261124/WebGL/'.Length)
 if((Get-FileHash -LiteralPath (Join-Path $stage $relative) -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry.sha256){throw 'Staged player mismatch'}
}
Move-Item -LiteralPath $live -Destination $backup
try{Move-Item -LiteralPath $stage -Destination $live}
catch{if(!(Test-Path -LiteralPath $live)){Move-Item -LiteralPath $backup -Destination $live};throw}
if((Get-FileHash -LiteralPath (Join-Path $backup 'index.html') -Algorithm SHA256).Hash.ToLowerInvariant() -ne $oldHash){throw 'Archive changed'}
$newHash=(Get-FileHash -LiteralPath (Join-Path $live 'index.html') -Algorithm SHA256).Hash.ToLowerInvariant()
$response=Invoke-WebRequest -Uri 'http://localhost:3100/game/' -UseBasicParsing -TimeoutSec 15
$response.RawContentStream.Position=0
$served=(Get-FileHash -InputStream $response.RawContentStream -Algorithm SHA256).Hash.ToLowerInvariant()
$result=[ordered]@{source=$source;live=$live;backup=$backup;oldIndexSha256=$oldHash;newIndexSha256=$newHash;servedIndexSha256=$served;servedMatches=($served -eq $newHash);verifiedCoreFiles=$webHashes.Count}
[IO.File]::WriteAllText((Join-Path $evidence 'promotion.json'),($result | ConvertTo-Json),[Text.UTF8Encoding]::new($false))
if(!$result.servedMatches){throw 'API3100 serves a different player root; inspect configuration'}
Write-Output 'MILESTONE_LIVE_WEBGL_HASH_VERIFIED'
