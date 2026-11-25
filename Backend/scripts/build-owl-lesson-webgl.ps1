$ErrorActionPreference='Stop'
$owlRoot=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$owlEvidence=Join-Path $owlRoot 'production/qa/evidence/owl-lesson-ui'
$owlDeadline=(Get-Date).AddMinutes(10)
do {
 $owlEditors=@(Get-CimInstance Win32_Process -Filter "name='Unity.exe'" | Where-Object {$_.CommandLine -match [regex]::Escape($owlRoot) -and $_.CommandLine -notmatch 'AssetImportWorker'})
 if($owlEditors.Count -eq 0){break}
 if((Get-Date) -gt $owlDeadline){throw 'Editor stayed open; batch build not started. Preserve unsaved work.'}
 Start-Sleep -Seconds 2
} while($true)
if(!(Test-Path -LiteralPath (Join-Path $owlEvidence 'batch-exit.txt'))){throw 'Clean-scene handoff marker missing'}
$env:DOTNET_PROCESSOR_COUNT='1'
$env:EMCC_CORES='1'
$owlLog=Join-Path $owlEvidence 'webgl-batch.log'
$owlArgs=@('-batchmode','-nographics','-quit','-projectPath',$owlRoot,'-buildTarget','WebGL','-job-worker-count','1','-executeMethod','OwlLessonBatch.WebGL','-logFile',$owlLog)
$owlJob=Start-Process -FilePath 'D:\UnityHub\6000.3.12f1\Editor\Unity.exe' -WindowStyle Hidden -ArgumentList $owlArgs -PassThru
Set-Content -LiteralPath (Join-Path $owlEvidence 'batch-pid.txt') -Value $owlJob.Id
Write-Output "Owl WebGL batch started PID=$($owlJob.Id)"
while(!$owlJob.WaitForExit(20000)){Write-Output 'Owl WebGL batch still running'}
if($owlJob.ExitCode -ne 0 -or !(Test-Path -LiteralPath (Join-Path $owlEvidence 'webgl-batch-result.txt'))){throw "WebGL batch failed, exit=$($owlJob.ExitCode); inspect webgl-batch.log"}
Write-Output 'OWL_WEBGL_BATCH_VERIFIED'
