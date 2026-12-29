# AURELO launcher — starts backend (:5000) + frontend (:5173) as detached processes.
# Run manually:  powershell -ExecutionPolicy Bypass -File .\start.ps1
# Or in VS Code: Ctrl+Shift+B  (default build task, see .vscode/tasks.json)
# Detached processes survive the VS Code task terminal closing.
# Stop anytime:  Get-NetTCPConnection -LocalPort 5000,5173 -State Listen | % { Stop-Process -Id $_.OwningProcess -Force }
$root = $PSScriptRoot
if (-not $root) { $root = Split-Path -Parent $MyInvocation.MyCommand.Path }

$logDir = Join-Path $env:TEMP "aurelo-logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

Write-Host "Starting AURELO backend  (http://localhost:5000)..." -ForegroundColor Cyan
Start-Process -FilePath "npm.cmd" -ArgumentList "run", "dev" `
  -WorkingDirectory (Join-Path $root "backend") `
  -RedirectStandardOutput (Join-Path $logDir "backend.log") `
  -RedirectStandardError (Join-Path $logDir "backend.err.log") `
  -WindowStyle Hidden

Write-Host "Starting AURELO frontend (http://localhost:5173)..." -ForegroundColor Cyan
Start-Process -FilePath "npm.cmd" -ArgumentList "run", "dev" `
  -WorkingDirectory (Join-Path $root "frontend") `
  -RedirectStandardOutput (Join-Path $logDir "frontend.log") `
  -RedirectStandardError (Join-Path $logDir "frontend.err.log") `
  -WindowStyle Hidden

Write-Host ""
Write-Host "Both starting. Open http://localhost:5173 in your browser in ~10-15 seconds." -ForegroundColor Yellow
Write-Host "Logs: $logDir"
Write-Host "To stop: close by running ->  Get-NetTCPConnection -LocalPort 5000,5173 -State Listen | % { Stop-Process -Id `$_.OwningProcess -Force }"
