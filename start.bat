@echo off
chcp 65001 >nul
setlocal

cd /d D:\work\world_game

REM Check if already running
netstat -ano | findstr :5173 | findstr LISTENING >nul
if %errorlevel%==0 (
    echo Vite dev server already running on http://127.0.0.1:5173/
    echo.
    echo Opening browser...
    start "" http://127.0.0.1:5173/
    exit /b 0
)

echo Starting Vite dev server...
echo.

REM Start vite in a new window
start "world_game-dev" /min cmd /c "npx vite --host 127.0.0.1 --port 5173"

REM Wait for server to come up
echo Waiting for server to be ready...
:wait
timeout /t 1 /nobreak >nul
netstat -ano | findstr :5173 | findstr LISTENING >nul
if %errorlevel%==0 goto ready
goto wait

:ready
echo.
echo Vite ready at http://127.0.0.1:5173/
echo.
echo Opening browser...
start "" http://127.0.0.1:5173/
exit /b 0
