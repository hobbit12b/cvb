$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$runtime = Join-Path $projectRoot 'runtime'
New-Item -ItemType Directory -Force -Path $runtime | Out-Null
$version = 'v24.22.3'
$baseUrl = "https://nodejs.org/dist/$version"
$nodePath = Join-Path $runtime 'node.exe'
Invoke-WebRequest "$baseUrl/win-x64/node.exe" -OutFile $nodePath
$checksums = (Invoke-WebRequest "$baseUrl/SHASUMS256.txt").Content
$line = ($checksums -split "`n" | Where-Object { $_ -match '\swin-x64/node\.exe\s*$' })
if (-not $line) { throw 'Officiële checksum niet gevonden.' }
$expected = ($line.Trim() -split '\s+')[0]
$actual = (Get-FileHash -LiteralPath $nodePath -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actual -ne $expected) { throw 'Checksum van de Node-runtime komt niet overeen. Pakket niet gebruiken.' }
Invoke-WebRequest "https://raw.githubusercontent.com/nodejs/node/$version/LICENSE" -OutFile (Join-Path $runtime 'LICENSE.txt')
"Node.js $version, Windows x64. SHA256: $actual. Source: $baseUrl/win-x64/node.exe" | Set-Content -LiteralPath (Join-Path $runtime 'VERSION.txt')
Write-Output "Officiële runtime gedownload en SHA256 gecontroleerd: $version"
