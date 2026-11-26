param([switch]$ValidateOnly)
$ErrorActionPreference='Stop'
$studentRoot=[IO.Path]::GetFullPath((Split-Path $PSScriptRoot -Parent))
$studentBuilds=Join-Path $studentRoot 'Builds'
$studentLink=Get-Item -LiteralPath $studentBuilds
if($studentLink.LinkType -ne 'Junction' -or $studentLink.Target -ne 'D:\GameTTS\GameGiaoDuc\Builds'){throw 'Verify authorized build junction first'}
$studentEvidence=Join-Path $studentRoot 'production/qa/evidence/unified-student-unity'
$studentProof=Get-Content -LiteralPath (Join-Path $studentEvidence 'final-player-proof.json') -Raw | ConvertFrom-Json
if(-not $studentProof.passed){throw 'Final Windows/WebGL player proof required'}
function Assert-StudentBuildPath([string]$Path){
 $full=[IO.Path]::GetFullPath($Path)
 if(-not $full.StartsWith($studentBuilds+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Path escapes Builds'}
 $physical=[IO.Path]::GetFullPath((Join-Path $studentLink.Target $full.Substring($studentBuilds.Length+1)))
 if(-not $physical.StartsWith('D:\GameTTS\GameGiaoDuc\Builds\',[StringComparison]::OrdinalIgnoreCase)){throw 'Path escapes authorized drive D storage'}
 if((Test-Path -LiteralPath $full) -and (Get-Item -LiteralPath $full).LinkType){throw 'Nested build links are not allowed'}
}
foreach($file in $studentProof.buildHashes){
 if($file.file -notlike 'Builds/UnifiedStudent20261126/*'){throw 'Unexpected proof source'}
 $full=Join-Path $studentRoot $file.file;Assert-StudentBuildPath $full
 if((Get-FileHash -LiteralPath $full -Algorithm SHA256).Hash.ToLowerInvariant() -ne $file.sha256){throw ('Build changed after QA: '+$file.file)}
}
$studentStamp=Get-Date -Format 'yyyyMMdd-HHmmss'
$studentPlans=@(foreach($platform in @('WebGL','Windows')){
 $live=Join-Path $studentBuilds ('Release'+$platform)
 [pscustomobject]@{platform=$platform;source=(Join-Path $studentBuilds ('UnifiedStudent20261126/'+$platform));live=$live;incoming=($live+'-incoming-unified-'+$studentStamp);backup=($live+'-before-unified-'+$studentStamp);promoted=$false;archived=$false}
})
foreach($plan in $studentPlans){
 foreach($path in @($plan.source,$plan.live,$plan.incoming,$plan.backup)){Assert-StudentBuildPath $path}
 if((Test-Path -LiteralPath $plan.incoming) -or (Test-Path -LiteralPath $plan.backup)){throw 'Preserve existing stage/archive'}
}
if($ValidateOnly){Write-Output 'UNIFIED_PROMOTION_VALIDATED exact verified players; no files moved';return}
try{
 foreach($plan in $studentPlans){
  Copy-Item -LiteralPath $plan.source -Destination $plan.incoming -Recurse
  $prefix='Builds/UnifiedStudent20261126/'+$plan.platform+'/'
  foreach($file in $studentProof.buildHashes | Where-Object {$_.file.StartsWith($prefix,[StringComparison]::Ordinal)}){
   $target=Join-Path $plan.incoming $file.file.Substring($prefix.Length);Assert-StudentBuildPath $target
   if((Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLowerInvariant() -ne $file.sha256){throw 'Copied player hash mismatch'}
  }
 }
 foreach($plan in $studentPlans){
  if(Test-Path -LiteralPath $plan.live){Move-Item -LiteralPath $plan.live -Destination $plan.backup;$plan.archived=$true}
  Move-Item -LiteralPath $plan.incoming -Destination $plan.live;$plan.promoted=$true
 }
}catch{
 for($i=$studentPlans.Count-1;$i -ge 0;$i--){$plan=$studentPlans[$i]
  if($plan.promoted){$failed=$plan.live+'-failed-unified-'+$studentStamp;Assert-StudentBuildPath $failed;Move-Item -LiteralPath $plan.live -Destination $failed}
  if($plan.archived){Move-Item -LiteralPath $plan.backup -Destination $plan.live}
 }
 throw
}
$promotion=[ordered]@{passed=$true;observedAt=[DateTime]::UtcNow.ToString('o');platforms=$studentPlans;verifiedFiles=$studentProof.buildHashes.Count;oldPlayersPreserved=$true}
[IO.File]::WriteAllText((Join-Path $studentEvidence 'promotion.json'),($promotion|ConvertTo-Json -Depth 5),[Text.UTF8Encoding]::new($false))
Write-Output 'UNIFIED_WINDOWS_WEBGL_PROMOTED old delivery players preserved'
