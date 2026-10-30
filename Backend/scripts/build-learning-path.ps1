param([ValidateSet('WebGL','Windows')][string]$Target='WebGL')
$ErrorActionPreference='Stop'
$gameRoot=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$editor='D:\UnityHub\6000.3.12f1\Editor\Unity.exe'
$running=Get-CimInstance Win32_Process -Filter "name='Unity.exe'" | Where-Object {
  $_.CommandLine -match [regex]::Escape($gameRoot) -and $_.CommandLine -notmatch 'AssetImportWorker'
}
if($running){throw 'Save and close GameGiaoDuc Editor before running a batch build.'}
$evidence=Join-Path $gameRoot 'production/qa/evidence/learning-path-v2'
New-Item -ItemType Directory -Force -Path $evidence | Out-Null
$log=Join-Path $evidence ($Target.ToLower()+'-build.log')
$method=if($Target -eq 'WebGL'){'LearningPathBuild.BatchWebGL'}else{'LearningPathBuild.BatchWindows'}
$platform=if($Target -eq 'WebGL'){'WebGL'}else{'Win64'}
$arguments=@('-batchmode','-quit','-projectPath',$gameRoot,'-buildTarget',$platform,'-executeMethod',$method,'-logFile',$log)
$job=Start-Process -FilePath $editor -WindowStyle Hidden -ArgumentList $arguments -PassThru
Write-Output "Unity $Target build started. PID=$($job.Id); log=$log"
while(!$job.WaitForExit(30000)){Write-Output "Unity $Target build in progress; inspect $log"}
$output=if($Target -eq 'WebGL'){Join-Path $gameRoot 'Builds/WebGL/index.html'}else{Join-Path $gameRoot 'Builds/LearningPathWindows/GameGiaoDuc.exe'}
if($job.ExitCode -ne 0 -or !(Test-Path -LiteralPath $output)){throw "Build failed or output missing. Exit=$($job.ExitCode). See $log"}
if(!(Select-String -LiteralPath $log -SimpleMatch "LP_BUILD" -Quiet)){throw 'Build marker missing; output could be stale.'}
Write-Output "Verified $Target build output: $output"
