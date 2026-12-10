@echo off
REM 在 Windows 原生机器上执行；生成包含 Python/Qt 的独立目录和安装包。
setlocal
cd /d "%~dp0"

py -3.11 -m pip install --upgrade pip
if errorlevel 1 goto :failed
py -3.11 -m pip install -r requirements-desktop.txt
if errorlevel 1 goto :failed
py -3.11 -m PyInstaller --noconfirm --clean --windowed --name "QuoteLookup" ^
  --add-data "templates;templates" ^
  --add-data "static;static" ^
  --add-data "data;data" ^
  --collect-all PySide6 ^
  --collect-all shiboken6 ^
  --collect-all uvicorn ^
  --hidden-import PySide6.QtWebEngineWidgets ^
  --hidden-import PySide6.QtWebEngineCore ^
  --hidden-import jinja2 ^
  --hidden-import multipart ^
  desktop.py
if errorlevel 1 goto :failed

if exist "%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe" (
  "%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe" setup_windows.iss
  if errorlevel 1 goto :failed
) else if exist "%ProgramFiles%\Inno Setup 6\ISCC.exe" (
  "%ProgramFiles%\Inno Setup 6\ISCC.exe" setup_windows.iss
  if errorlevel 1 goto :failed
) else (
  echo 未安装 Inno Setup，已生成 dist\QuoteLookup\QuoteLookup.exe 目录版。
)
echo 构建完成。
echo EXE: dist\QuoteLookup\QuoteLookup.exe
echo 如安装了 Inno Setup，安装包位于 dist 目录。
pause
exit /b 0

:failed
echo 构建失败，请检查上方错误信息。
pause
exit /b 1
