$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$packagePath = Join-Path (Split-Path -Parent $projectRoot) 'KringCheck-school.zip'
$sourcePaths = @('server.mjs', 'package.json', 'Start-KringCheck.cmd', 'README.md', 'public') | ForEach-Object { Join-Path $projectRoot $_ }
# Downloads are built by CI. Do not recursively package an existing download.
if (Test-Path -LiteralPath (Join-Path $projectRoot 'public/downloads')) { throw 'Package source contains public/downloads. Use a clean source checkout.' }
Compress-Archive -LiteralPath $sourcePaths -DestinationPath $packagePath -Force
Write-Output $packagePath
