@echo off
setlocal
title SaveSense
pushd "%~dp0"
if errorlevel 1 goto folder_error
where py.exe >nul 2>&1
if errorlevel 1 goto use_python
py -3 server.py --open
goto done
:use_python
python server.py --open
:done
if errorlevel 1 pause
popd
exit /b
:folder_error
echo SaveSense could not open its project folder.
pause
