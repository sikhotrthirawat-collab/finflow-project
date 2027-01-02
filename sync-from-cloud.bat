@echo off
chcp 65001 >nul
title FinFlow 2027 - Sync Cloud Database to Offline
cd /d "%~dp0"

echo Syncing all tables from Aiven PostgreSQL to local SQLite...
node --no-warnings backend\sync-from-cloud.js
if %ERRORLEVEL% equ 0 (
  echo.
  echo Sync finished! You can now run start-offline.bat anytime without internet.
) else (
  echo.
  echo Sync failed. Please check your internet connection and backend\.env.cloud.
)
pause
