param([switch]$ValidateOnly)
$ErrorActionPreference='Stop'
$audioRoot=[IO.Path]::GetFullPath((Split-Path $PSScriptRoot -Parent))
$audioBuilds=Join-Path $audioRoot 'Builds'
$audioLink=Get-Item -LiteralPath $audioBuilds
if($audioLink.LinkType -ne 'Junction' -or $audioLink.Target -ne 'D:\GameTTS\GameGiaoDuc\Builds'){throw 'Verify authorized build junction first'}
$audioEvidence=Join-Path $audioRoot 'production/qa/evidence/interaction-highlight'
$audioProof=Get-Content -LiteralPath (Join-Path $audioEvidence 'final-player-proof.json') -Raw | ConvertFrom-Json
if(-not $audioProof.passed){throw 'Scoped audio Windows/WebGL proof required'}
function Assert-AudioBuildPath([string]$Path){
 $full=[IO.Path]::GetFullPath($Path)
 if(-not $full.StartsWith($audioBuilds+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Path escapes Builds'}
 $physical=[IO.Path]::GetFullPath((Join-Path $audioLink.Target $full.Substring($audioBuilds.Length+1)))
 if(-not $physical.StartsWith('D:\GameTTS\GameGiaoDuc\Builds\',[StringComparison]::OrdinalIgnoreCase)){throw 'Path escapes authorized drive D storage'}
 if((Test-Path -LiteralPath $full) -and (Get-Item -LiteralPath $full).LinkType){throw 'Nested build links are not allowed'}
}
foreach($file in $audioProof.buildHashes){
 if($file.file -notlike 'Builds/InteractionHighlight20261127/*'){throw 'Unexpected proof source'}
 $full=Join-Path $audioRoot $file.file;Assert-AudioBuildPath $full
 if((Get-FileHash -LiteralPath $full -Algorithm SHA256).Hash.ToLowerInvariant() -ne $file.sha256){throw ('Build changed after QA: '+$file.file)}
}
$audioStamp=Get-Date -Format 'yyyyMMdd-HHmmss'
$audioPlans=@(foreach($platform in @('WebGL','Windows')){
 $live=Join-Path $audioBuilds ('Release'+$platform)
 [pscustomobject]@{platform=$platform;source=(Join-Path $audioBuilds ('InteractionHighlight20261127/'+$platform));live=$live;incoming=($live+'-incoming-interaction-highlight-'+$audioStamp);backup=($live+'-before-interaction-highlight-'+$audioStamp);promoted=$false;archived=$false}
})
foreach($plan in $audioPlans){
 foreach($path in @($plan.source,$plan.live,$plan.incoming,$plan.backup)){Assert-AudioBuildPath $path}
 if((Test-Path -LiteralPath $plan.incoming) -or (Test-Path -LiteralPath $plan.backup)){throw 'Preserve existing stage/archive'}
}
if($ValidateOnly){Write-Output 'INTERACTION_HIGHLIGHT_PROMOTION_VALIDATED exact verified players; no files moved';return}
try{
 foreach($plan in $audioPlans){
  Copy-Item -LiteralPath $plan.source -Destination $plan.incoming -Recurse
  $prefix='Builds/InteractionHighlight20261127/'+$plan.platform+'/'
  foreach($file in $audioProof.buildHashes | Where-Object {$_.file.StartsWith($prefix,[StringComparison]::Ordinal)}){
   $target=Join-Path $plan.incoming $file.file.Substring($prefix.Length);Assert-AudioBuildPath $target
   if((Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLowerInvariant() -ne $file.sha256){throw 'Copied player hash mismatch'}
  }
 }
 foreach($plan in $audioPlans){
  if(Test-Path -LiteralPath $plan.live){Move-Item -LiteralPath $plan.live -Destination $plan.backup;$plan.archived=$true}
  Move-Item -LiteralPath $plan.incoming -Destination $plan.live;$plan.promoted=$true
 }
}catch{
 for($i=$audioPlans.Count-1;$i -ge 0;$i--){$plan=$audioPlans[$i]
  if($plan.promoted){$failed=$plan.live+'-failed-interaction-highlight-'+$audioStamp;Assert-AudioBuildPath $failed;Move-Item -LiteralPath $plan.live -Destination $failed}
  if($plan.archived){Move-Item -LiteralPath $plan.backup -Destination $plan.live}
 }
 throw
}
$promotion=[ordered]@{passed=$true;observedAt=[DateTime]::UtcNow.ToString('o');platforms=$audioPlans;verifiedFiles=$audioProof.buildHashes.Count;oldPlayersPreserved=$true}
[IO.File]::WriteAllText((Join-Path $audioEvidence 'promotion.json'),($promotion|ConvertTo-Json -Depth 5),[Text.UTF8Encoding]::new($false))
Write-Output 'INTERACTION_HIGHLIGHT_WINDOWS_WEBGL_PROMOTED old delivery players preserved'
