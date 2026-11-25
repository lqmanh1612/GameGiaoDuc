param([switch]$ValidateOnly)
$ErrorActionPreference='Stop'
$projectRoot=[IO.Path]::GetFullPath((Split-Path $PSScriptRoot -Parent))
$buildRoot=Join-Path $projectRoot 'Builds'
$link=Get-Item -LiteralPath $buildRoot
if($link.LinkType -ne 'Junction' -or $link.Target -ne 'D:\GameTTS\GameGiaoDuc\Builds'){throw 'Unexpected build storage junction.'}
$physicalRoot='D:\GameTTS\GameGiaoDuc\Builds'
$evidence=Join-Path $projectRoot 'production/qa/evidence/defense-terrain-vfx'
$result=Get-Content -LiteralPath (Join-Path $evidence 'webgl-result.json') -Raw | ConvertFrom-Json
if(-not $result.passed){throw 'Actual WebGL acceptance has not passed.'}
if((Get-Content -LiteralPath (Join-Path $evidence 'webgl-build.txt') -Raw) -notmatch '^Succeeded errors=0'){throw 'Build did not pass.'}
$proof=Get-Content -LiteralPath (Join-Path $evidence 'player-proof.json') -Raw | ConvertFrom-Json
if(@($proof.players).Count -eq 0 -or @($result.players).Count -ne @($proof.players).Count){throw 'Missing tested player hashes.'}
foreach($entry in $proof.players){
 $tested=@($result.players | Where-Object { $_.file -eq $entry.file -and $_.sha256 -eq $entry.sha256 })
 if($tested.Count -ne 1){throw 'Player proof differs from actual WebGL test.'}
}
foreach($entry in @($proof.sources)+@($proof.players)){
 $file=Join-Path $projectRoot $entry.file
 if((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry.sha256){throw "Changed after verification: $($entry.file)"}
}
$stamp=Get-Date -Format 'yyyyMMdd-HHmmss'
$stage=Join-Path $physicalRoot 'DefenseTerrainVfx_20261125'
$live=Join-Path $physicalRoot 'KnowledgeDefenseWebGL'
$incoming=Join-Path $physicalRoot ('KnowledgeDefenseWebGL-v2-incoming-'+$stamp)
$backup=Join-Path $physicalRoot ('KnowledgeDefenseWebGL-before-terrain-vfx-'+$stamp)
foreach($path in @($stage,$live)){
 $directory=Get-Item -LiteralPath $path
 if(-not $directory.PSIsContainer -or ($directory.Attributes -band [IO.FileAttributes]::ReparsePoint)){throw 'Refusing a nested build link.'}
}
foreach($path in @($stage,$live,$incoming,$backup)){
 $absolute=[IO.Path]::GetFullPath($path)
 if(-not $absolute.StartsWith($physicalRoot+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Target escapes authorized build root.'}
}
if($ValidateOnly){Write-Output 'DEFENSE_TERRAIN_VFX_PROMOTION_INPUTS_VALID';return}
if((Test-Path -LiteralPath $incoming) -or (Test-Path -LiteralPath $backup)){throw 'Refusing to reuse promotion directories.'}
New-Item -ItemType Directory -Path $incoming | Out-Null
Get-ChildItem -LiteralPath $stage -Force | Copy-Item -Destination $incoming -Recurse
foreach($entry in $proof.players){
 $relative=$entry.file.Substring('Builds/DefenseTerrainVfx_20261125/'.Length)
 if((Get-FileHash -LiteralPath (Join-Path $incoming $relative) -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry.sha256){throw 'Incoming copy hash mismatch.'}
}
Move-Item -LiteralPath $live -Destination $backup
try{Move-Item -LiteralPath $incoming -Destination $live}catch{Move-Item -LiteralPath $backup -Destination $live;throw}
[ordered]@{promotedAt=[DateTime]::UtcNow.ToString('o');source=$stage;live=$live;backup=$backup;oldBuildPreserved=$true} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $evidence 'promotion.json')
Write-Output 'DEFENSE_TERRAIN_VFX_PROMOTED_OLD_BUILD_PRESERVED'
