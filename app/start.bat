@echo off
setlocal
cd /d "%~dp0.."
where py >nul 2>nul
if errorlevel 1 goto use_python
py -3 "%~dp0serve.py" %*
goto finished
:use_python
python "%~dp0serve.py" %*
:finished
if errorlevel 1 pause
