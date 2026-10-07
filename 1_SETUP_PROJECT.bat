@echo off
cd /d "%~dp0"
title AI Study Planner - First Time Setup

echo =============================================
echo        AI STUDY PLANNER - SETUP
echo =============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed or not available in PATH.
  echo Install Node.js first, then run this file again.
  pause
  exit /b 1
)

if not exist .env (
  copy /Y .env.example .env >nul
  echo Created the .env file.
) else (
  echo The .env file already exists.
)

echo.
echo Installing project packages...
call npm install
if errorlevel 1 (
  echo.
  echo npm install failed. Check your internet connection and try again.
  pause
  exit /b 1
)

echo.
echo Setup completed.
echo Notepad will now open the .env file.
echo Paste your Gemini API key after GEMINI_API_KEY= and save the file.
echo.
start "" notepad .env
pause
