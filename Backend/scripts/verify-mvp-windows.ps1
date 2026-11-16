$ErrorActionPreference='Stop'
$root='C:\GameTTS\GameGiaoDuc'
$exe=Join-Path $root 'Builds\MatchingWindows\GameGiaoDuc.exe'
for($index=0;$index -lt 3;$index++) {
 $folder=Join-Path $root "production\qa\evidence\mvp-acceptance\windows-$index"
 New-Item -ItemType Directory -Path $folder -Force | Out-Null
 $inputFile=Join-Path $root "Backend\.runtime\mvp-windows-$index.json"
 $log=Join-Path $folder 'player.log'
 $player=Start-Process -FilePath $exe -WorkingDirectory $root -ArgumentList @('-screen-fullscreen','0','-screen-width','1280','-screen-height','720','--path-smoke-credentials',$inputFile,'--path-evidence',$folder,'-logFile',$log) -PassThru
 try {
  & node --import tsx scripts/player-auth-expiry.ts $log $inputFile
  if($LASTEXITCODE -ne 0){throw "Expiry checkpoint failed for mode $index"}
  $until=[DateTime]::UtcNow.AddSeconds(75)
  $authFile=Join-Path $folder 'windows-auth.json'
  while(-not(Test-Path -LiteralPath $authFile)) {if([DateTime]::UtcNow -gt $until){throw 'Native auth result timed out'};Start-Sleep -Milliseconds 500}
  $auth=Get-Content -LiteralPath $authFile -Raw | ConvertFrom-Json
  foreach($flag in @('login','authenticated','expired','relogin','logout')) {if(-not $auth.$flag){throw "Native auth failed: $flag"}}
  & node --import tsx scripts/verify-player-result.ts (Join-Path $folder 'windows-result.json')
  if($LASTEXITCODE -ne 0){throw 'Persisted native result mismatch'}
  Write-Output "WINDOWS_MVP_MODE_${index}_PASS"
 } finally {if(-not $player.HasExited){$player.CloseMainWindow() | Out-Null; $player.WaitForExit(5000) | Out-Null}}
}
