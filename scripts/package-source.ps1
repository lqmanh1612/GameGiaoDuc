param([string]$Name = ('GameGiaoDuc-source-' + (Get-Date -Format 'yyyyMMdd-HHmmss')))
$ErrorActionPreference='Stop'
if($Name -notmatch '^[A-Za-z0-9_-]+$'){throw 'Invalid package name.'}
$packageRoot=[IO.Path]::GetFullPath((Split-Path $PSScriptRoot -Parent))
$releaseRoot=[IO.Path]::GetFullPath((Join-Path $packageRoot 'production/releases'))
if(-not $releaseRoot.StartsWith($packageRoot+[IO.Path]::DirectorySeparatorChar)){throw 'Release output must stay inside project.'}
New-Item -ItemType Directory -Path $releaseRoot -Force | Out-Null
$zipPath=Join-Path $releaseRoot ($Name+'.zip')
if(Test-Path -LiteralPath $zipPath){throw 'Refusing to overwrite an existing package.'}
$skipDirs=@('node_modules','.runtime','.git','.agents','.codex','Library','Temp','Logs','obj','dist','Builds','__pycache__','_Recovery','Screenshots')
$files=[Collections.Generic.List[IO.FileInfo]]::new()
function Add-SourceTree([string]$Directory){
 foreach($entry in Get-ChildItem -LiteralPath $Directory -Force){
  if(($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){continue}
  if($entry.PSIsContainer){if($skipDirs -notcontains $entry.Name){Add-SourceTree $entry.FullName}}
  elseif($entry.Name -notmatch '^\.env($|\.)' -or $entry.Name -eq '.env.example'){
   if($entry.Name -in @('_Recovery.meta','Screenshots.meta')){continue}
   if($entry.Name -notmatch '\.(log|pid|user|suo)$' -and $entry.Name -notmatch '^api\.env$|^backup\.env$|^pgpass$'){$files.Add($entry)}
  }
 }
}
foreach($directory in @('Assets','Packages','ProjectSettings','Backend','CMS','design','docs','deployment','scripts','production/epics')){
 $source=Join-Path $packageRoot $directory
 if(Test-Path -LiteralPath $source){Add-SourceTree $source}
}
foreach($file in @('README.md','AGENTS.md','project.yaml','.gitignore','package.json','package-lock.json','neon.ts','production/stage.txt','production/qa/evidence/practice-history/report.md','production/qa/evidence/student-flow/report.md','production/qa/evidence/account-recovery/report.md','production/qa/evidence/unified-student-unity/report.md','production/qa/evidence/neon-setup/report.md')){
 $source=Join-Path $packageRoot $file
 if(Test-Path -LiteralPath $source){$files.Add((Get-Item -LiteralPath $source))}
}
$entries=@($files | Sort-Object FullName -Unique | ForEach-Object {
 $relative=$_.FullName.Substring($packageRoot.Length+1).Replace([char]92,[char]47)
 if($relative -match '(^|/)(\.runtime|node_modules|Library|Builds|\.git)(/|$)'){throw 'Private/generated path in package.'}
 [pscustomobject]@{path=$relative;sha256=(Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant();bytes=$_.Length;fullPath=$_.FullName}
})
foreach($required in @('Backend/src/account.ts','Backend/src/practice.ts','Backend/src/student-entry.ts','CMS/TeacherWorkspace.tsx','CMS/PracticeHistory.tsx','Assets/_Game/Scripts/LearningPath/LearningPathStudentFlow.cs','Assets/_Game/Scripts/LearningPath/StudentWorkspaceView.cs','Assets/_Game/Scripts/Practice/StudentContracts.cs','Assets/_Game/Prefabs/UI/Student/StudentGameChooser.prefab','Backend/prisma/migrations/202611220006_practice_history/migration.sql')){
 if($entries.path -notcontains $required){throw "Missing current source file: $required"}
}
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$stream=[IO.File]::Open($zipPath,[IO.FileMode]::CreateNew)
$archive=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
try{
 foreach($file in $entries){
  $entry=$archive.CreateEntry('GameGiaoDuc/'+$file.path,[IO.Compression.CompressionLevel]::Optimal)
  $output=$entry.Open();$input=[IO.File]::OpenRead($file.fullPath)
  try{$input.CopyTo($output)}finally{$input.Dispose();$output.Dispose()}
 }
}finally{$archive.Dispose();$stream.Dispose()}
$check=[IO.Compression.ZipFile]::OpenRead($zipPath)
try{if($check.Entries.Count -ne $entries.Count){throw 'ZIP entry count mismatch.'}}finally{$check.Dispose()}
$manifest=[ordered]@{createdAt=[DateTime]::UtcNow.ToString('o');sourceIncludesUntrackedFiles=$true;gitCommitOrPushPerformed=$false;archive=(Split-Path $zipPath -Leaf);archiveSha256=(Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLowerInvariant();files=@($entries|Select-Object path,sha256,bytes);excluded='Builds, node_modules, .runtime, Library, credentials and original external GDD';otherPhysicalMachineVerified=$false}
[IO.File]::WriteAllText((Join-Path $releaseRoot ($Name+'.manifest.json')),($manifest|ConvertTo-Json -Depth 5),[Text.UTF8Encoding]::new($false))
Write-Output "SOURCE_PACKAGE_READY files=$($entries.Count) archive=$zipPath"
