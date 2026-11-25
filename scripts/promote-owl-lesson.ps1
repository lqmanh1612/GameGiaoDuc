$ErrorActionPreference='Stop'
$owlRoot=[IO.Path]::GetFullPath((Split-Path $PSScriptRoot -Parent))
$owlBuild=Join-Path $owlRoot 'Builds'
$owlLink=Get-Item -LiteralPath $owlBuild
if($owlLink.LinkType -ne 'Junction' -or $owlLink.Target -ne 'D:\GameTTS\GameGiaoDuc\Builds'){throw 'Unexpected build-storage junction'}
$owlEvidence=Join-Path $owlRoot 'production/qa/evidence/owl-lesson-ui'
$owlProof=Get-Content -LiteralPath (Join-Path $owlEvidence 'player-proof.json') -Raw | ConvertFrom-Json
if(!$owlProof.passed){throw 'Two-player proof is required'}
foreach($entry in $owlProof.buildHashes){
 if($entry.file -notlike 'Builds/OwlLesson20261124/*'){throw 'Unexpected proof path'}
 $full=[IO.Path]::GetFullPath((Join-Path $owlRoot $entry.file))
 if(!$full.StartsWith($owlBuild+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Proof path escapes Builds'}
 if((Get-FileHash -LiteralPath $full -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry.sha256){throw 'Player changed since QA: '+$entry.file}
}
$owlTag=Get-Date -Format 'yyyyMMdd-HHmmss'
$owlSource=Join-Path $owlBuild 'OwlLesson20261124/WebGL'
$owlLive=Join-Path $owlBuild 'ReleaseWebGL'
$owlStage=Join-Path $owlBuild ('ReleaseWebGL-stage-owl-'+$owlTag)
$owlBackup=Join-Path $owlBuild ('ReleaseWebGL-before-owl-'+$owlTag)
foreach($target in @($owlSource,$owlLive,$owlStage,$owlBackup)){
 $fullTarget=[IO.Path]::GetFullPath($target)
 if(!$fullTarget.StartsWith($owlBuild+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Logical target escapes Builds'}
 $relative=$fullTarget.Substring($owlBuild.Length+1)
 $physical=[IO.Path]::GetFullPath((Join-Path $owlLink.Target $relative))
 if(!$physical.StartsWith('D:\GameTTS\GameGiaoDuc\Builds\',[StringComparison]::OrdinalIgnoreCase)){throw 'Physical target escapes authorized build storage'}
 if((Test-Path -LiteralPath $target) -and (Get-Item -LiteralPath $target).LinkType){throw 'Nested links are not allowed'}
 Write-Output ('Verified build target: '+$physical)
}
if((Test-Path -LiteralPath $owlStage) -or (Test-Path -LiteralPath $owlBackup)){throw 'Refusing to replace existing archive/stage'}
$oldIndex=(Get-FileHash -LiteralPath (Join-Path $owlLive 'index.html') -Algorithm SHA256).Hash.ToLowerInvariant()
Copy-Item -LiteralPath $owlSource -Destination $owlStage -Recurse
$webHashes=@($owlProof.buildHashes | Where-Object {$_.file -like 'Builds/OwlLesson20261124/WebGL/*'})
foreach($entry in $webHashes){
 $relative=$entry.file.Substring('Builds/OwlLesson20261124/WebGL/'.Length)
 if((Get-FileHash -LiteralPath (Join-Path $owlStage $relative) -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry.sha256){throw 'Staged player hash mismatch'}
}
Move-Item -LiteralPath $owlLive -Destination $owlBackup
try{Move-Item -LiteralPath $owlStage -Destination $owlLive}
catch{if(!(Test-Path -LiteralPath $owlLive)){Move-Item -LiteralPath $owlBackup -Destination $owlLive};throw}
if((Get-FileHash -LiteralPath (Join-Path $owlBackup 'index.html') -Algorithm SHA256).Hash.ToLowerInvariant() -ne $oldIndex){throw 'Archived player hash mismatch'}
$newIndex=(Get-FileHash -LiteralPath (Join-Path $owlLive 'index.html') -Algorithm SHA256).Hash.ToLowerInvariant()
$reply=Invoke-WebRequest -Uri 'http://localhost:3100/game/' -UseBasicParsing -TimeoutSec 15
$reply.RawContentStream.Position=0
$served=(Get-FileHash -InputStream $reply.RawContentStream -Algorithm SHA256).Hash.ToLowerInvariant()
$result=[ordered]@{source=$owlSource;live=$owlLive;backup=$owlBackup;oldIndexSha256=$oldIndex;newIndexSha256=$newIndex;servedIndexSha256=$served;servedMatches=($served -eq $newIndex);verifiedCoreFiles=$webHashes.Count}
[IO.File]::WriteAllText((Join-Path $owlEvidence 'promotion.json'),($result | ConvertTo-Json),[Text.UTF8Encoding]::new($false))
if(!$result.servedMatches){throw 'Release files updated, but API3100 serves a different player root; inspect configuration'}
Write-Output 'OWL_WEBGL_LIVE_HASH_VERIFIED'
