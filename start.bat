@echo off
setlocal
cd /d "%~dp0"
set "PORT=8080"
if not "%~1"=="" set "PORT=%~1"

where python >nul 2>nul
if errorlevel 1 (
  echo Python 3 is required to run Blockwave.
  echo Install it from https://www.python.org/downloads/ and try again.
  pause
  exit /b 1
)

echo.
echo   Blockwave is starting at http://localhost:%PORT%/
echo   Press Ctrl+C in this window to stop the server.
echo.
start "" "http://localhost:%PORT%/"
python -m http.server %PORT%
if errorlevel 1 pause
endlocal
