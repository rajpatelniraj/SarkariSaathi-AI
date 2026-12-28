@echo off
setlocal
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" goto deps
py -3.12 -m venv .venv || python -m venv .venv || goto fail
:deps
".venv\Scripts\python.exe" -c "import uvicorn; from backend.main import app" 2>nul
if errorlevel 1 (
 ".venv\Scripts\python.exe" -m pip install -r requirements.txt || goto fail
)
".venv\Scripts\python.exe" start.py || goto fail
exit /b 0
:fail
echo Check Python 3.12, Internet on first install, and port 8786.
pause
exit /b 1
