$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$packagePath = Join-Path (Split-Path -Parent $projectRoot) 'cvb-school.zip'
$sourcePaths = @('server.mjs', 'package.json', 'Start-cvb.cmd', 'README.md', 'TESTRESULTATEN.md', 'ONDERZOEK-LOKALE-AI.md', 'public', 'runtime') | ForEach-Object { Join-Path $projectRoot $_ }
if (-not (Test-Path -LiteralPath (Join-Path $projectRoot 'runtime/node.exe'))) { throw 'Voer eerst scripts/prepare-runtime.ps1 uit.' }
# Downloads are built by CI. Do not recursively package an existing download.
if (Test-Path -LiteralPath (Join-Path $projectRoot 'public/downloads')) { throw 'Package source contains public/downloads. Use a clean source checkout.' }
Compress-Archive -LiteralPath $sourcePaths -DestinationPath $packagePath -Force
Write-Output $packagePath
