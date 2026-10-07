@echo off
cd /d "%~dp0"
title AI Study Planner

echo =============================================
echo        STARTING AI STUDY PLANNER
echo =============================================
echo.

if not exist .env (
  echo The .env file is missing.
  echo Run 1_SETUP_PROJECT.bat first.
  pause
  exit /b 1
)

call npm run dev
pause
