@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
    python server.py --beta --open
) else (
    py -3 server.py --beta --open
)
if errorlevel 1 pause
