@echo off
REM 开发/源码运行入口。正式交付桌面版请运行 dist 中的 EXE。
cd /d "%~dp0"
python -m pip install -r requirements.txt
if errorlevel 1 pause & exit /b 1
python -m uvicorn app.main:app --host 127.0.0.1 --port 8765
pause
