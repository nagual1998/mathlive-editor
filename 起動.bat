@echo off
cd /d "%~dp0"

if not exist "node_modules\.bin\vite.cmd" (
  echo Required packages are missing. Run npm install in this folder first.
  pause
  exit /b 1
)

set "BROWSER=%~dp0open-small-window.js"
call "node_modules\.bin\vite.cmd" --host 127.0.0.1 --open
if errorlevel 1 pause
