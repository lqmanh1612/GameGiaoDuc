param([string]$Name = ('GameGiaoDuc-players-' + (Get-Date -Format 'yyyyMMdd-HHmmss')))
$ErrorActionPreference='Stop'
if($Name -notmatch '^[A-Za-z0-9_-]+$'){throw 'Invalid package name.'}
$projectRoot=[IO.Path]::GetFullPath((Split-Path $PSScriptRoot -Parent))
$buildRoot=Join-Path $projectRoot 'Builds'
$buildLink=Get-Item -LiteralPath $buildRoot
if($buildLink.LinkType -ne 'Junction' -or $buildLink.Target -ne 'D:\GameTTS\GameGiaoDuc\Builds'){throw 'Verify the authorized build junction before packaging.'}
$releaseRoot=Join-Path $projectRoot 'production/releases'
New-Item -ItemType Directory -Path $releaseRoot -Force | Out-Null
$zipPath=Join-Path $releaseRoot ($Name+'.zip')
if(Test-Path -LiteralPath $zipPath){throw 'Refusing to overwrite an existing package.'}
$entries=@(foreach($directory in @('ReleaseWebGL','ReleaseWindows','KnowledgeDefenseWebGL','MonsterBrawlWebGL')){
 $root=Join-Path $buildRoot $directory
 $required=if($directory -eq 'ReleaseWindows'){'GameGiaoDuc.exe'}else{'index.html'}
 if(-not(Test-Path -LiteralPath (Join-Path $root $required))){throw "Missing player: $directory"}
 foreach($file in Get-ChildItem -LiteralPath $root -Recurse -File){
  if($file.FullName -match 'BackUpThisFolder_ButDontShipItWithYourGame|BurstDebugInformation_DoNotShip|\.pdb$|\.log$'){continue}
  $relative=$file.FullName.Substring($buildRoot.Length+1).Replace([char]92,[char]47)
  [pscustomobject]@{path='Builds/'+$relative;fullPath=$file.FullName;bytes=$file.Length;sha256=(Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()}
 }
})
$html=[IO.File]::ReadAllText((Join-Path $buildRoot 'ReleaseWebGL/index.html'))
if($html -match 'qa-user|qa-run'){throw 'Development QA form cannot ship as the main player.'}
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$stream=[IO.File]::Open($zipPath,[IO.FileMode]::CreateNew)
$archive=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
try{foreach($file in $entries){
 $entry=$archive.CreateEntry('GameGiaoDuc/'+$file.path,[IO.Compression.CompressionLevel]::Optimal)
 $output=$entry.Open();$input=[IO.File]::OpenRead($file.fullPath)
 try{$input.CopyTo($output)}finally{$input.Dispose();$output.Dispose()}
}}finally{$archive.Dispose();$stream.Dispose()}
$check=[IO.Compression.ZipFile]::OpenRead($zipPath)
try{if($check.Entries.Count -ne $entries.Count){throw 'ZIP entry count mismatch.'}}finally{$check.Dispose()}
$manifest=[ordered]@{createdAt=[DateTime]::UtcNow.ToString('o');archive=(Split-Path $zipPath -Leaf);archiveSha256=(Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLowerInvariant();files=@($entries|Select-Object path,sha256,bytes);buildOptions='None';actualInternetDeploymentVerified=$false}
[IO.File]::WriteAllText((Join-Path $releaseRoot ($Name+'.manifest.json')),($manifest|ConvertTo-Json -Depth 5),[Text.UTF8Encoding]::new($false))
Write-Output "PLAYER_PACKAGE_READY files=$($entries.Count) archive=$zipPath"
