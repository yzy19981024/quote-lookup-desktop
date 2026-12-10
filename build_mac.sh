#!/bin/bash
set -euo pipefail

cd "$(dirname "$0")"

PYTHON_BIN="${PYTHON_BIN:-python3}"

echo "===== 设置最低 macOS 版本 ====="
export MACOSX_DEPLOYMENT_TARGET=12.0
echo "MACOSX_DEPLOYMENT_TARGET=$MACOSX_DEPLOYMENT_TARGET"

echo "===== 检查 Python 版本 ====="
"$PYTHON_BIN" -c '
import sys
print("Python:", sys.version)
if sys.version_info < (3, 11):
    raise SystemExit("错误：Mac 构建要求 Python 3.11 或更高版本")
'

echo "===== 安装 Mac 专用依赖 ====="
"$PYTHON_BIN" -m pip install -r requirements-macos.txt

echo "===== 检查 PySide6 版本 ====="
"$PYTHON_BIN" -c '
import PySide6
print("PySide6:", PySide6.__version__)
assert PySide6.__version__ == "6.8.3"
'

echo "===== 开始构建 Mac 软件 ====="
"$PYTHON_BIN" -m PyInstaller --noconfirm --clean --windowed \
  --name "QuoteLookup" \
  --osx-bundle-identifier "com.quotelookup.desktop" \
  --add-data "templates:templates" \
  --add-data "static:static" \
  --add-data "data:data" \
  --collect-all PySide6 \
  --collect-all shiboken6 \
  --collect-all uvicorn \
  --hidden-import PySide6.QtWebEngineWidgets \
  --hidden-import PySide6.QtWebEngineCore \
  --hidden-import jinja2 \
  --hidden-import multipart \
  desktop.py

echo "===== 检查软件最低 macOS 版本 ====="
"$PYTHON_BIN" scripts/check_macos_minimum.py "dist/QuoteLookup.app"

echo "===== 生成 Mac 安装镜像 ====="
mkdir -p dist
hdiutil create -volname "本地报价查询系统" \
  -srcfolder "dist/QuoteLookup.app" \
  -ov -format UDZO "dist/本地报价查询系统_Mac.dmg"

echo "===== 构建成功 ====="
echo "软件目录：dist/QuoteLookup.app"
echo "安装镜像：dist/本地报价查询系统_Mac.dmg"
