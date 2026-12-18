@echo off
setlocal
cd /d "%~dp0"
title Starry Christmas Tree

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [ERROR] Node.js was not found on this computer.
  echo Please install Node.js 18 or newer from https://nodejs.org/ and then run this file again.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo.
  echo First run detected. Installing dependencies, please wait...
  call npm install
  if errorlevel 1 (
    echo.
    echo [ERROR] npm install failed. Please check your network connection and try again.
    echo.
    pause
    exit /b 1
  )
)

echo.
echo Starting Starry Christmas Tree...
echo Your browser will open http://localhost:3010 automatically.
echo Keep this window open while using the page. Press Ctrl+C here to stop the server.
echo.
call npm run dev -- --open
echo.
echo Server stopped.
pause
