@echo off
chcp 65001 >nul
title FinFlow 2027 - Offline Mode
cd /d "%~dp0"

if not exist "frontend\dist\index.html" (
  echo [FinFlow] Building frontend for the first time...
  pushd frontend
  call npm.cmd run build
  popd
)

set DB_MODE=sqlite
set SERVE_STATIC=true
set PORT=3000

echo ==================================================
echo   FinFlow 2027 - Offline Mode (SQLite)
echo   Database: %~dp0backend\data\finflow-offline.db
echo   URL: http://localhost:3000
echo   (Close this window to stop the app)
echo ==================================================

start "" cmd /c "ping -n 3 127.0.0.1 >nul && start http://localhost:3000"
node --no-warnings backend\index.js
pause
