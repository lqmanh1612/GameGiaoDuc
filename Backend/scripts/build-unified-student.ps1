param([string]$UnityEditor='D:\UnityHub\6000.3.12f1\Editor\Unity.exe')
$ErrorActionPreference='Stop'
$studentProject=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$studentEvidence=Join-Path $studentProject 'production/qa/evidence/unified-student-unity'
$studentDeadline=[DateTime]::UtcNow.AddMinutes(8)
while($true){
 $studentEditors=@(Get-CimInstance Win32_Process -Filter "name='Unity.exe'" | Where-Object {$_.CommandLine -match [regex]::Escape($studentProject) -and $_.CommandLine -notmatch 'AssetImportWorker'})
 if($studentEditors.Count -eq 0){break}
 if([DateTime]::UtcNow -gt $studentDeadline){throw 'Editor is still open; preserve its work and close it before a batch build.'}
 Start-Sleep -Seconds 2
}
if(-not(Test-Path -LiteralPath $UnityEditor -PathType Leaf)){throw 'Pinned Unity Editor executable missing'}
$env:DOTNET_PROCESSOR_COUNT='1'
$env:EMCC_CORES='1'
$studentArguments=@('-batchmode','-nographics','-quit','-projectPath',('"'+$studentProject+'"'),'-job-worker-count','1','-executeMethod','UnifiedStudentBuild.Batch','-logFile',('"'+(Join-Path $studentEvidence 'batch-build-fixed.log')+'"'))
$studentBatch=Start-Process -FilePath $UnityEditor -ArgumentList $studentArguments -WindowStyle Hidden -PassThru
$studentBatch.Id | Set-Content -LiteralPath (Join-Path $studentEvidence 'batch-fixed-pid.txt')
Write-Output "Unified batch started PID=$($studentBatch.Id)"
while(-not $studentBatch.WaitForExit(20000)){Write-Output 'Unified production build is still running'}
if($studentBatch.ExitCode -ne 0){throw "Unity batch failed, exit=$($studentBatch.ExitCode); inspect batch-build-fixed.log"}
foreach($studentTarget in @('StandaloneWindows64','WebGL')){
 $studentProof=Get-Content -LiteralPath (Join-Path $studentEvidence ($studentTarget+'-build.txt')) -Raw
 if($studentProof -notmatch '^Succeeded errors=0 '){throw "Build proof failed: $studentTarget"}
}
Write-Output 'UNIFIED_WINDOWS_WEBGL_BUILD_PASS'
