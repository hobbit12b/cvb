$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$assets = [ordered]@{}
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.txt'='text/plain; charset=utf-8'; '.png'='image/png' }
Get-ChildItem -LiteralPath (Join-Path $projectRoot 'public') -Recurse -File | Where-Object { $_.Extension -in $types.Keys } | ForEach-Object {
 $relative = [IO.Path]::GetRelativePath((Join-Path $projectRoot 'public'),$_.FullName).Replace('\','/')
 if($_.Extension -eq '.png'){$assets[$relative]=@{type='image/png';base64=$true;content=[Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName))}}else{$assets[$relative]=@{type=$types[$_.Extension];content=[IO.File]::ReadAllText($_.FullName)}}
}
$core = [IO.File]::ReadAllText((Join-Path $projectRoot 'public/core.js')).Replace('export const ','const ').Replace('export function ','function ').Replace('export class ','class ')
$worker = [IO.File]::ReadAllText((Join-Path $projectRoot 'worker/index.js')) -replace "import \{createState,act,pupilView,InputError\} from '../public/core.js';", ''
$auth = [IO.File]::ReadAllText((Join-Path $projectRoot 'worker/auth.js')).Replace("import scrypt from './vendor/scrypt.cjs';",'').Replace('export async function ','async function ')
$scrypt = 'const scrypt=(()=>{const module={exports:{}};const exports=module.exports;'+[IO.File]::ReadAllText((Join-Path $projectRoot 'worker/vendor/scrypt.cjs'))+';return module.exports;})();'
$worker = $worker.Replace("import {getAccount,accountApi} from './auth.js';",'')
$lifecycle = [IO.File]::ReadAllText((Join-Path $projectRoot 'worker/lifecycle.js')).Replace('export const ','const ').Replace('export function ','function ').Replace('export async function ','async function ')
$worker = $worker.Replace("import {LESSON_MS,SQL_NOW,lifecycleEpoch,cleanupReady,cleanupExpired} from './lifecycle.js';",'')
$serverDir = Join-Path $projectRoot 'dist/server'
$metadata = Join-Path $projectRoot 'dist/.openai'
New-Item -ItemType Directory -Force -Path $serverDir,$metadata | Out-Null
[IO.File]::WriteAllText((Join-Path $serverDir 'index.js'),('const ASSETS = '+($assets | ConvertTo-Json -Depth 5 -Compress)+";`n"+$core+"`n"+$scrypt+"`n"+$auth+"`n"+$lifecycle+"`n"+$worker))
Copy-Item -LiteralPath (Join-Path $projectRoot '.openai/hosting.json') -Destination $metadata -Force
Copy-Item -LiteralPath (Join-Path $projectRoot 'drizzle') -Destination $metadata -Recurse -Force
Write-Output 'Online cvb Worker gebouwd met PowerShell; geen lokale Node-runtime gebruikt.'
