@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Installeer eerst Node.js 22 of nieuwer via https://nodejs.org/
  echo Open daarna dit bestand opnieuw. Er zijn geen npm-pakketten nodig.
  pause
  exit /b 1
)
node server.mjs --open
pause
