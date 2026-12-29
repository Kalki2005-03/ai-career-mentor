@echo off
rem Windows: sets everything up the first time, then starts the app.
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe py -3 -m venv .venv || goto fail
.venv\Scripts\python.exe -m pip install --quiet --disable-pip-version-check -r requirements.txt || goto fail
.venv\Scripts\python.exe app.py
pause
exit /b
:fail
echo Setup failed. Install Python 3.9 or newer from https://www.python.org/downloads/ and run this again.
pause
