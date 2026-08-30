@echo off
chcp 65001 >nul
setlocal

cd /d D:\work\world_game

echo Looking for Vite dev server on port 5173...

REM Find PIDs listening on 5173
set "pids="
for /f "tokens=5" %%p in ('netstat -ano ^| findstr :5173 ^| findstr LISTENING') do (
    if defined pids (
        set "pids=!pids!,%%p"
    ) else (
        set "pids=%%p"
    )
)

if not defined pids (
    echo No Vite process found on port 5173.
    echo.
    echo Trying to kill any lingering node processes...
    taskkill /f /im node.exe /fi "WINDOWTITLE eq world_game-dev*" >nul 2>&1
    if %errorlevel%==0 (
        echo Killed node process(es).
    ) else (
        echo Nothing to kill.
    )
    exit /b 0
)

echo Found process(es): %pids%
echo Killing...

for %%p in (%pids%) do (
    taskkill /f /pid %%p >nul 2>&1
    if !errorlevel!==0 (
        echo   killed PID %%p
    ) else (
        echo   PID %%p already gone or access denied
    )
)

echo.
echo Done.
exit /b 0
