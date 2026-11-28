@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist "%~dp0runtime\node.exe" (
  echo De meegeleverde runtime ontbreekt.
  echo Download cvb-school.zip en pak de hele zip uit voordat je start.
  pause
  exit /b 1
)
"%~dp0runtime\node.exe" server.mjs --open
pause
